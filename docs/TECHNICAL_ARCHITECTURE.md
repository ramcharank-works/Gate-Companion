# Gate Companion — Technical Architecture

**Status:** Approved for V2 implementation by owner direction on 2026-12-22  
**Baseline:** `feature/student-onboarding`  
**Planning branch:** `v2/product-blueprint`  
**Last updated:** 2026-12-22

> The owner authorised uninterrupted V2 implementation within the agreed product scope on 2026-12-22. Implementations are additive and isolated to V2; production release remains a separate step. Academic content still requires human review before publication.

## 1. Current technical baseline

- Frontend: React 19, TypeScript, Vite 6.
- Data/auth: `@supabase/supabase-js` v2, Supabase Auth, PostgreSQL, Row Level Security.
- Hosting: Vercel.
- Current app entry point: a large `src/App.tsx` containing authentication, data loading, state, direct Supabase queries, business logic, and UI.
- Current client: `src/lib/supabase.ts`.
- Current database core: exam branches, versioned syllabi, subjects, topics, student profiles, topic progress, study plans/tasks and revision items.
- V2 additions: study sessions, assessment attempts/questions/attempts, private answer keys, revision events, learning resources, prerequisite relationships, course units and course-topic mappings.
- Native Node domain tests and a V2 GitHub Actions workflow are present. The latest code and documentation commits passed the GitHub Actions domain-test, TypeScript and Vite production-build workflow.

Keep the existing stack. Do not introduce a new backend framework, state-management library, or AI dependency without a demonstrated need.

## 2. Target application boundaries

Move gradually toward four clear layers. Avoid a large rewrite.

### UI layer
React pages and reusable components. Responsible for rendering, accessible interactions, and presenting loading/saving/error states. Components should not contain raw SQL-like query chains or recommendation algorithms.

### Application layer
Use-case functions that coordinate workflows such as loading the student workspace, updating topic coverage, completing a task, recording a checkpoint, scheduling a revision, and generating a daily plan.

### Domain layer
Pure TypeScript types and deterministic rules. It must not import React or Supabase. This is where progress semantics, recommendation ranking, time-budget fitting, and revision decisions live and can be unit-tested.

### Data-access layer
Small typed repositories/adapters around Supabase. Own query construction, mapping database rows to domain types, and returning explicit success/error results. Never expose privileged credentials in the browser.

Suggested gradual structure:

```text
src/
  app/                 # app shell, route/page composition
  components/          # reusable UI
  features/
    auth/
    onboarding/
    syllabus/
    learning/
    planner/
    practice/
    revision/
    today/
  domain/
    learning/
    planning/
    revision/
  lib/
    supabase.ts
  data/
    repositories/
  types/
```

This is a target direction, not a demand to move every file at once. Extract one feature at a time and keep the app buildable after each change.

## 3. Domain concepts and source of truth

Keep the following concepts separate:

| Concept | Meaning | Initial source of truth |
|---|---|---|
| Topic coverage | Student-reported study status | Existing `topic_progress` |
| Planned work | Intended action and schedule | Existing `study_tasks` |
| Study activity | What actually happened during a learning session | `study_sessions` |
| Assessment attempt | Evidence from a defined checkpoint or test | `assessment_attempts` |
| Question attempt | Student's response and correctness for one item | `question_attempts` |
| Revision schedule | Current next review due | Existing `revision_items` |
| Revision history | What happened during each review | Append-only `revision_events` |

Rules:
- Completing a task must not automatically mark a topic covered or mastered.
- A student marking a topic completed is a self-report, not an assessment.
- A focus timer reaching zero is not proof that learning occurred.
- Assessment results must retain the attempt context and question version.
- Revision history must not be destroyed when the next due date changes.

## 4. Critical academic-year distinction

The current UI uses the student's target `exam_year` to select a syllabus version whose label is exactly `GATE {exam_year}`. This couples a student's target attempt year to the latest published syllabus version and can leave a future-year student with no syllabus to load before that year's official syllabus is published.

Proposed correction:
- Preserve the student's target exam year as a goal/preference.
- Select a separately identified active, officially published syllabus version for the chosen paper/branch.
- Show the syllabus version and source to the student.
- Never label an earlier published syllabus as an officially released future-year syllabus.
- When a new official version is published and reviewed, allow a controlled version switch while preserving historical progress and its original syllabus references.

Implemented on V2: the target exam year remains a student goal; the app selects the latest published syllabus whose effective year is on or before that target and displays the actual syllabus version.

## 5. Data model evolution — additive proposal

Do not replace or destructively reinterpret the existing tables. Evolve incrementally.

### Existing tables to retain
- `exam_branches`, `syllabus_versions`, `subjects`, `topics`: academic catalogue.
- `student_profiles`: student preferences and target exam year.
- `topic_progress`: student-reported coverage only.
- `study_plans`, `study_tasks`: planned work.
- `revision_items`: current revision schedule.

### Implemented additions for core learning
1. **study_sessions** — user-owned record of an actual study activity; topic/task references optional; start/end timestamps, actual duration, activity type, and completion state. A timer can suggest duration but a student should confirm or edit the record.
2. **assessment_attempts** — user-owned attempt against a versioned checkpoint; started/submitted timestamps and aggregate outcome.
3. **assessment_questions** — curated content item with topic mapping, question type, source/provenance, review state, version, and answer/explanation metadata. Keep draft/unreviewed content out of student-facing published queries.
4. **question_attempts** — user-owned response/outcome for a question within an assessment attempt.
5. **revision_events** — append-only user-owned review history; current due state remains in `revision_items`.

These additive entities and their RLS policies are implemented on the connected V2 Supabase project. The answer-key table lives in non-exposed gc_private; student evaluation uses an authenticated, owner-checked RPC. Study-session rows are read-only to student clients and can be created only through the owner-checked recording RPC. Assessment attempts can be created by their owner and can transition from in_progress to submitted/abandoned only through a guarded RPC; direct client updates are revoked. Rollback-only SQL smoke tests cover assessment evaluation, revision recording, study-session recording and assessment-attempt closure.

### Implemented additions for daily recommendations
- Store a stable generation/request identifier so retries cannot duplicate generated tasks.
- Store recommendation reason and source metadata so the student can understand why a task appeared.
- Distinguish generated tasks from manually created tasks.
- Preserve completed and user-edited tasks during regeneration.

Implemented with stable generation keys, recommendation reasons, task origin, pin/edit metadata and a unique user/generation index. No complex event-sourcing architecture was introduced.

### College-course mapping
The `course_units` and `course_topic_mappings` model and student-facing panel are implemented. No mappings are published until an official, current institution curriculum is available and reviewed.

## 6. Recommendation engine

Initial engine should be deterministic pure TypeScript, with no AI dependency.

Inputs:
- Student's available study time and timezone.
- Due revision items.
- In-progress topic coverage.
- Prerequisites only where reviewed and represented.
- Student-pinned commitments and manually edited tasks.
- College commitments only if the student supplies them.
- Recent assessment evidence once implemented.

Output:
- Small set of feasible actions.
- Duration estimate.
- Priority/reason code and student-readable explanation.
- Optional alternative action when the top recommendation does not fit.

Required behaviours:
- Respect pinned/manual work.
- Never create duplicate tasks on retry.
- Never move completed tasks or silently overwrite edits.
- Do not turn missed work into an unlimited backlog.
- If no suitable action fits, explain why and offer a smaller next step.
- Ranking rules must be covered by fixture-based tests before release.

Current deterministic priority: pinned/in-progress/paused/pending work; due revision; recent weak-topic evidence; low self-reported confidence; active topic (or its uncompleted source-backed foundation); next new topic (or its foundation); practice fallback. The student can skip or defer suggestions; prerequisites are guidance, not blockers.

## 7. Time and date handling

- Store event timestamps as UTC `timestamptz`.
- Keep scheduled planner dates as calendar `date` values.
- Use the student's saved timezone when determining Today, overdue, due reviews, snoozes and weekly plan dates.
- The onboarding flow detects the device timezone and saves it; `Asia/Kolkata` remains the fallback.
- Test date boundaries around midnight and daylight-saving transitions for future timezone support.

## 8. Supabase security and migrations

- Enable RLS on every new table in exposed schemas.
- User-owned rows require authenticated role plus an ownership predicate such as `auth.uid() = user_id`; UPDATE policies require both `USING` and `WITH CHECK`.
- Public academic content should expose only published/reviewed rows; student attempts and activity must remain private.
- Never use user-editable Auth metadata for authorization.
- Never put service-role/secret keys in client code or `VITE_*` variables.
- Avoid adding SECURITY DEFINER functions unless there is a reviewed, necessary reason and a restricted execution surface.
- Check views for RLS bypass behaviour; use security-invoker views when appropriate.
- Add indexes for real user-scoped access patterns and foreign-key joins; verify with query plans/advisors rather than blindly indexing every column.
- V2 migrations are additive and avoid destructive rewrites. New RPCs were smoke-tested inside a rollback transaction; continue browser and cross-account testing before release.
- V2 additive migrations have been applied to the connected Supabase project. Student clients cannot directly write study-session rows or update/delete assessment attempts; the supported actions use restricted owner-checked RPCs. No destructive migration or production deployment has been performed. The security advisor still reports leaked-password protection disabled; review this before public release. SECURITY DEFINER RPCs are restricted to authenticated users, validate ownership, and keep answer keys outside the exposed schema.

Supabase's current changelog was checked on 2026-12-22. The recent breaking changes surfaced relate to Storage signed URL token expiry, SDK-specific migrations, and Supabase CLI v3 defaults; none justifies changing the current React + supabase-js v2 architecture. Recheck the changelog and relevant docs before any Supabase implementation or CLI operation.

## 9. Testing strategy

Introduce automated tests incrementally.

### Domain unit tests
- Coverage state is separate from assessment evidence.
- Recommendation ranking and time-budget fitting.
- Idempotent generation behaviour.
- Missed-day recovery.
- Revision due-date decisions.
- Timezone/date-boundary logic.

### Data-access/integration tests
- CRUD ownership with two distinct test users.
- RLS denies cross-user reads and writes.
- Foreign-key and delete behaviour.
- Failed network writes do not update the UI as if saved.
- Repeated requests do not duplicate records.

### Browser end-to-end tests
- Sign up/login/reset/sign out.
- Onboarding and returning student.
- Today recommendation → study → record activity → checkpoint → revision.
- Planner manual edit, partial completion, reschedule, and recovery after absence.
- Refresh/re-login persistence.
- Mobile viewport and keyboard accessibility.

The repository now has native Node tests for pure domain modules and a V2 CI workflow. The last completed CI run caught a stale unused helper; it was removed, and later timezone/prerequisite changes still need a fresh full build. Do not claim the latest branch is release-ready until that build and browser checks pass.

## 10. Incremental implementation sequence

1. Create a stable development branch from the approved V1 feature branch; keep the planning branch documentation-only.
2. Add test infrastructure and extract pure domain types/helpers without changing existing behaviour.
3. Separate topic coverage semantics from planned tasks in application logic and UI copy.
4. Add actual study activity capture only after the user flow and additive schema are approved.
5. Add checkpoint/question attempts with reviewed content and RLS.
6. Add revision history while preserving the current schedule.
7. Implement deterministic recommendation rules with fixtures and idempotent persistence.
8. Improve Today experience using those tested rules.
9. Pilot semester mapping and curated resources.
10. Redesign frontend once comparable user journeys and visual direction are approved.
11. Run regression, RLS, and student pilot validation before release.

## 11. Execution boundaries

The owner has authorised uninterrupted V2 implementation within the approved requirements. Routine code changes and additive V2 schema work can proceed without repeated approval pauses.

Still protected:
- Preserve the V1 baseline; do not merge V2 into it during development.
- Do not make destructive migrations or overwrite historical progress.
- Do not publish AI-drafted or otherwise unreviewed academic questions as verified.
- Do not publish college-course mappings without a current official curriculum source.
- Keep production release separate from the student pilot and preview validation.
