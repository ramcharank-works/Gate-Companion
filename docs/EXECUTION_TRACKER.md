# Gate Companion V2 — Execution Tracker

**Master roadmap:** Approved by project owner on 2026-12-21.  
**Latest execution direction:** On 2026-12-22, the owner authorised uninterrupted V2 implementation without routine approval pauses, within the approved product scope.  
**Working rule:** Complete the approved roadmap, preserve V1, avoid unrelated features, and do not publish unreviewed academic content or make a production release.

## Phase status

| Phase | Status | Current deliverable / remaining work |
|---|---|---|
| 0. V1 reality check | Audit complete; end-to-end validation outstanding | Baseline audit carried into V2 |
| 1. Product blueprint | Approved | Product promise, requirements and eight-phase roadmap |
| 2. Technical architecture | Approved for V2 implementation under the owner's 2026-12-22 direction | Additive schema and security model implemented; continue validation |
| 3. Core learning system | Implemented; validation in progress | Study sessions, task lifecycle, coverage/confidence separation, revision events and quality-based review scheduling |
| 4. Daily intelligence | Implemented; validation in progress | Today recommendation, time-aware weekly plan, pinned work, weak-topic and confidence review, source-backed prerequisite guidance |
| 5. Academic preparation | Implemented; content publication intentionally gated | Assessment attempt/evaluation infrastructure, private answer keys, topic resources, prerequisite links and course-mapping UI; no unreviewed questions or unsupported college mappings published |
| 6. Frontend experience | In progress | Today-first workflow, topic support, practice centre, responsive states and code-split secondary panels; owner will supply visual references |
| 7. Testing and validation | Automated build verified; end-to-end validation in progress | Latest GitHub Actions run passed domain tests, TypeScript and Vite production build. Database permission checks and rollback-only RPC smoke tests passed; browser and cross-account tests remain outstanding |
| 8. Release | Pending | Fresh preview build, pilot validation and release checklist; production remains untouched |

## Current working branches and environments

- Baseline branch: `feature/student-onboarding`
- Planning branch: `v2/product-blueprint`
- Development branch: `v2/development`
- V1 baseline branch remains unchanged.
- V2 schema work is additive; no destructive migrations or existing student-data rewrites were performed.
- No production merge or production deployment has been made.
- The Vercel preview alias may lag the current development branch while the deployment API's daily build limit resets. Do not treat an older preview as the latest V2 candidate.

## Implemented V2 capabilities

- Target exam year is separated from the latest published syllabus version.
- Saved timezone is used for task dates, daily recommendations and revision scheduling.
- Today-first guidance prioritises existing work, due revision, recent weak-topic evidence, low self-reported confidence, active learning and source-backed foundations.
- Weekly plan generation accounts for daily time, existing commitments, due revision, cancelled tasks and prerequisite order.
- Tasks support lifecycle changes, pinning, editing, shortening, deferral and cancellation without treating cancellation as completion.
- Study sessions record activity and actual minutes separately from task completion.
- Syllabus coverage and self-reported confidence remain distinct from practice evidence and revision history.
- Practice infrastructure reads only published questions, records attempts, evaluates through an authenticated RPC and keeps answer keys in a non-exposed schema.
- Assessment attempts can only be created by the owner and closed through a guarded RPC; direct client updates are denied so a submitted attempt cannot be reopened to rewrite evidence.
- Study-session records are read-only to student clients; the owner-checked recording RPC is the only student-facing write path.
- Practice reflection state stays synchronized with topic coverage/confidence so saving a confidence reflection cannot overwrite a newer topic status.
- When no reviewed questions exist, Practice Centre offers an explicitly unscored reflection and an official mock-test reference.
- Source-linked learning resources cover all 45 current syllabus topics; prerequisite relationships carry source labels.
- College-course mapping UI is ready, but mappings remain unpublished until an official curriculum source is reviewed.
- Content review and pilot walkthrough rules are documented in `docs/CONTENT_PIPELINE.md` and `docs/PILOT_TEST_PLAN.md`.

## Validation evidence and known limitations

- GitHub Actions run #31 passed the latest application code changes, including domain tests, TypeScript project build and Vite production build. Run #32 also passed after the README update.
- The `TopicSupport` fallback now points to the official GATE syllabus index rather than a stale PDF path.
- Supabase migration history includes additive protections for study-session integrity and assessment-attempt state transitions.
- Database smoke tests for assessment evaluation, revision scheduling and study-session recording ran inside a transaction and were rolled back.
- RLS is enabled on the new public tables. Private answer-key schema access is denied to both anon and authenticated roles; evaluation and close-attempt RPCs are executable only by authenticated users.
- Permission checks confirmed authenticated clients can select study sessions but cannot insert/update/delete them directly; assessment attempts can be selected/inserted but not directly updated or deleted. Their state transition is handled by the owner-checked RPC.
- A rollback-only authenticated-role smoke test successfully submitted a test assessment attempt; no test row was retained.
- Supabase advisor still reports leaked-password protection disabled and intentional SECURITY DEFINER RPCs. Review these before a public release.
- No assessment questions are currently published. This is deliberate until a human verifies question correctness, provenance and rights.
- No college-course mappings are currently published because no official current curriculum source has been reviewed.
- Browser-based end-to-end testing and cross-account isolation testing remain outstanding.

## Decisions log

| Date | Decision | Status |
|---|---|---|
| 2026-12-21 | Use the approved eight-phase V2 roadmap | Approved |
| 2026-12-21 | Preserve V1 and work in separate planning/development branches | Approved |
| 2026-12-21 | Initial product blueprint and requirements | Approved |
| 2026-12-22 | Owner authorised uninterrupted V2 implementation within the agreed scope | Approved |
| 2026-12-22 | Use the latest published syllabus effective on or before the target exam year | Implemented |
| 2026-12-22 | Keep coverage, confidence, study activity, practice evidence and revision distinct | Implemented |
| 2026-12-22 | Never auto-publish AI-drafted or unreviewed academic questions | Enforced in content pipeline |

## Remaining execution order

1. Perform browser-level and cross-account checks on a fresh V2 preview; the previous preview may be stale while the Vercel deployment cap resets.
2. Inspect mobile usability and integrate owner-supplied design references without changing the product scope.
3. Complete the pilot walkthrough and fix blockers before the 2026-12-31 friend review.
4. Keep production release separate until the pilot is acceptable.
