# Gate Companion — Technical Architecture

**Status:** Architecture proposal for owner review  
**Baseline:** `feature/student-onboarding`  
**Planning branch:** `v2/product-blueprint`  
**Last updated:** 2026-12-22

> This document is a design proposal, not permission to apply database migrations or alter the connected Supabase project. All schema changes require a separate explicit approval.

## 1. Current technical baseline

- Frontend: React 19, TypeScript, Vite 6.
- Data/auth: `@supabase/supabase-js` v2, Supabase Auth, PostgreSQL, Row Level Security.
- Hosting: Vercel.
- Current app entry point: a large `src/App.tsx` containing authentication, data loading, state, direct Supabase queries, business logic, and UI.
- Current client: `src/lib/supabase.ts`.
- Current database core: exam branches, syllabus versions, subjects, topics, student profiles, topic progress, study plans, study tasks, revision items.
- No automated test runner or test script is currently declared in the inspected package manifest.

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
| Study activity | What actually happened during a learning session | New event record proposed; not yet approved |
| Assessment attempt | Evidence from a defined checkpoint or test | New attempt records proposed; not yet approved |
| Question attempt | Student's response and correctness for one item | New attempt records proposed; not yet approved |
| Revision schedule | Current next review due | Existing `revision_items` |
| Revision history | What happened during each review | New append-only event record proposed; not yet approved |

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

The exact profile/schema migration is deferred until approved.

## 5. Data model evolution — additive proposal

Do not replace or destructively reinterpret the existing tables. Evolve incrementally.

### Existing tables to retain
- `exam_branches`, `syllabus_versions`, `subjects`, `topics`: academic catalogue.
- `student_profiles`: student preferences and target exam year.
- `topic_progress`: student-reported coverage only.
- `study_plans`, `study_tasks`: planned work.
- `revision_items`: current revision schedule.

### Candidate additions for core learning
1. **study_sessions** — user-owned record of an actual study activity; topic/task references optional; start/end timestamps, actual duration, activity type, and completion state. A timer can suggest duration but a student should confirm or edit the record.
2. **assessment_attempts** — user-owned attempt against a versioned checkpoint; started/submitted timestamps and aggregate outcome.
3. **assessment_questions** — curated content item with topic mapping, question type, source/provenance, review state, version, and answer/explanation metadata. Keep draft/unreviewed content out of student-facing published queries.
4. **question_attempts** — user-owned response/outcome for a question within an assessment attempt.
5. **revision_events** — append-only user-owned review history; current due state remains in `revision_items`.

These are conceptual entities only. Final columns, constraints, indexes, and RLS policies must be designed from confirmed workflows before a migration is written.

### Candidate additions for daily recommendations
- Store a stable generation/request identifier so retries cannot duplicate generated tasks.
- Store recommendation reason and source metadata so the student can understand why a task appeared.
- Distinguish generated tasks from manually created tasks.
- Preserve completed and user-edited tasks during regeneration.

Prefer adding minimal nullable metadata to existing task records or a small generation-run table only after the workflow is finalised. Do not introduce a complex event-sourcing architecture.

### Later academic mapping
A future mapping model may connect university courses/units and learning outcomes to GATE topics/concepts with relationship type (direct, partial/depth difference, GATE-only gap), source, review status, and syllabus version. Defer until the pilot course mapping is validated.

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

Do not hard-code one universal priority order until tested against real student scenarios.

## 7. Time and date handling

- Store event timestamps as UTC `timestamptz`.
- Keep scheduled planner dates as calendar `date` values.
- Use the student's saved timezone when determining Today, overdue, and due reviews; do not rely blindly on the device's timezone.
- Default timezone can remain `Asia/Kolkata` for the initial India-focused pilot, while allowing future updates.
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
- Migrations must be additive, reviewed, reversible where practical, and tested against a disposable/local database before hosted application.
- No production SQL, migrations, or Supabase settings changes as part of this proposal.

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

The current repository has no test script in package.json. Choose and pin a test runner when implementing the first pure domain module; include the lockfile and CI command. Do not claim tests passed unless they have actually run.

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

## 11. Explicit approval gates

Owner approval is required before:
- Any hosted database schema or data change.
- Any production deployment or merge into the V1 baseline.
- Any destructive data migration or syllabus replacement.
- Publishing academic questions or explanations as verified content.
- Expanding the V2 scope with major new feature categories.

Routine, isolated code changes on the V2 development branch can proceed under the approved requirements, with reviewable commits and tests.
