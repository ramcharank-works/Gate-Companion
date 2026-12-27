# Gate Companion V2 — Implementation Audit & Execution Plan

**Audit date:** 2026-12-24  
**Repository:** `ramcharank-works/Gate-Companion`  
**Working branch:** `v2/product-integration`  
**Baseline branch:** `v2/development`  
**Production:** untouched  
**Purpose:** Record the actual implementation state before extending the academic engine or changing student-facing workflows.

## 1. Executive assessment

V2 already contains a substantial working foundation: authentication and onboarding, a versioned GATE syllabus, topic progress, daily recommendations, weekly planning, task lifecycle, study-session recording, practice infrastructure, spaced revision, topic support, and performance insights.

The next job is not to replace V2. It is to reconcile the academic data model, connect the existing features to one academic source of truth, and close the release-validation gaps.

**Release status: not yet student-release ready.** The application builds and deploys, but browser-level end-to-end testing and two-account isolation testing have not been completed. The question bank and RGUKT mapping content are intentionally empty pending human review.

## 2. Repository and branch state

| Item | Verified state |
|---|---|
| Default branch | `main` |
| V1 baseline | `feature/student-onboarding` |
| V2 implementation baseline | `v2/development` at `ef6c28371495768ec19442c20807fc4b77a473b3` |
| Current working branch | `v2/product-integration`; latest verified commit is recorded in Section 15 below |
| Difference from V2 baseline | See the current pull request comparison; do not rely on this historical audit count |
| PR #2 | Open, draft, mergeable; not merged |
| Latest GitHub Actions run at audit time | Run #45 succeeded; see Section 15 for the latest verification |
| Latest Vercel preview at audit time | See Section 15 for the exact current preview |
| Production deployment | Not changed by this work |

PR: https://github.com/ramcharank-works/Gate-Companion/pull/2

The working branch is isolated. Do not merge PR #2 or deploy production as part of the academic-engine work without a separate release decision.

## 3. Actual feature inventory

The source tree was reviewed, including `src/App.tsx`, the Today, Practice and Topic Support components, domain modules, migrations, tests, and the product/technical documents.

| Feature | Existing implementation | Current limitation / verification needed |
|---|---|---|
| Authentication | Supabase sign-up, sign-in, reset request, session restore, sign-out | Browser flows, verification email, recovery and cross-account tests remain |
| Onboarding/settings | Name, GATE paper, target exam year, daily minutes, timezone | Confirm first-run and returning-user paths in browser |
| GATE syllabus | Versioned paper → subject → topic; 11 subjects including GA, 45 topics | Keep topic IDs stable; do not label a future syllabus as official before release |
| Topic progress | Student-reported coverage and confidence | Must remain separate from practice evidence and mastery |
| Today | Deterministic recommendation, explanation, accept/shorten/swap/defer/skip controls | Validate all actions against real saved tasks and due revisions |
| Seven-day plan | Time-budget-aware generation, existing commitments, due reviews, topic continuity | Test regeneration, pinned tasks, edited tasks, missed days and date boundaries |
| Planner | Manual task create/edit/delete, pin, reschedule, lifecycle actions | Test save failures, repeated actions and actual-time reconciliation |
| Study sessions | Owner-checked RPC; actual minutes separate from estimates | Timer/session recovery and full task-to-session reconciliation need browser tests |
| Practice Centre | Published-question loading, guarded answer evaluation, attempt records, unscored reflection | Zero published questions currently; this is an intentional content gate |
| Revision Centre | Quality-based interval updates, snooze, removal, append-only review history | Test concurrent/double submission, timezone boundaries and history preservation |
| Topic Support | Reviewed resources, prerequisites, college mapping panel | Updated to read the canonical `academic_topic_mappings` table; RGUKT catalogue remains empty pending owner details |
| Insights | Coverage, tasks, recent study minutes, revision events and recent checkpoint accuracy | Metrics are intentionally separate; validate labels, limits and empty states |
| Navigation | One authenticated workspace with section anchors | Not a multi-route app; preserve current architecture unless a demonstrated need appears |

### Existing domain tests

The repository has automated tests for:
- Today recommendation ordering and time fit.
- Seven-day plan ordering, capacity, prerequisites and idempotency metadata.
- Task lifecycle transitions and time accounting.
- Revision interval calculation.

The latest V2 CI run passed all configured steps. These are domain/build checks, not proof that browser interactions or RLS isolation work end to end.

## 4. Supabase inventory — live project

Project: `cuvavpqjozblblfzqldt`

| Data area | Current records |
|---|---:|
| GATE subjects | 11 |
| GATE topics | 45 |
| Published learning resources | 45 |
| Published prerequisite relationships | 8 |
| Student topic-progress rows | 4 |
| Study plans | 1 |
| Study tasks | 20 |
| Study sessions | 0 |
| Revision items | 0 |
| Revision events | 0 |
| Assessment questions | 0 |
| Published assessment questions | 0 |
| Assessment attempts | 0 |
| Question attempts | 0 |
| RGUKT course units | 0 |
| RGUKT course topics | 0 |
| Legacy course-topic mappings | 0 |
| New academic-topic mappings | 0 |

These counts are an audit snapshot, not expected permanent values. Student-owned records must not be reset or overwritten during implementation.

RLS is enabled on the checked academic tables. New academic content tables have published-only read policies and no student write policy. Content seeding and publication remain an administrative/review operation, not a student action.

## 5. Academic model issues to resolve before importing RGUKT content

### 5.1 Two mapping tables currently describe overlapping concepts

The database contains:
- `course_topic_mappings`: legacy unit-to-GATE-topic mapping used by the current `TopicSupport` component.
- `academic_topic_mappings`: new course-topic-to-GATE-topic mapping introduced by Academic Foundation V1.

The new table supports direct, partial, GATE-only supplement, and university-only relationships. However, the current UI does not read it. If we populate both, the product will have competing mapping sources.

**Execution decision:** use `academic_topic_mappings` as the canonical detailed mapping source. Keep the legacy table untouched during the transition. Update Topic Support to read the canonical topic-level mapping. Only after the new UI is verified and the legacy table is confirmed empty should a later cleanup migration retire the old table. Do not duplicate mapping content across both tables.

### 5.2 RGUKT curriculum version is incorrectly coupled to GATE syllabus version

The first Academic Foundation migration added `course_units.syllabus_version_id`, which points to `syllabus_versions`. That table represents a GATE paper/version, not an institution's academic-year curriculum.

RGUKT 2026–27 and GATE 2027 are separate academic sources and must remain separately versioned.

**Required correction before import:**
- Add a dedicated `curriculum_versions` entity for institution, programme, academic year, source and review status.
- Link RGUKT `course_units` to that curriculum version.
- Keep `syllabus_versions` exclusively for official exam-paper syllabi.
- Retire the incorrectly added `syllabus_version_id` column through a corrective migration after verifying it contains no data.

This is an additive correction. No existing student progress or GATE topic IDs need to change.

### 5.3 Keep one shared GATE topic identity

The existing 45 `topics` rows remain the canonical GATE topic identities. University course topics are separate curriculum concepts that map to those GATE topic IDs. Never clone GATE topics to make a university view.

A mapping may be many-to-many:
- One RGUKT topic can support multiple GATE topics.
- One GATE topic can be covered by multiple RGUKT topics.
- A GATE-only supplement has no RGUKT course-topic link.
- A university-only topic has no GATE topic link.

Mapping labels should explain the actual relationship, not imply that a completed college unit proves GATE mastery.

## 6. Data model target

The following is the target logical model. Existing tables should be reused where they already represent the concept.

### Academic catalogue
- `syllabus_versions`: official GATE paper versions only.
- `subjects`, `topics`: canonical GATE subject/topic structure.
- `curriculum_versions`: institution/programme/academic-year versions such as RGUKT B.Tech CSE 2026–27.
- `course_units`: semester, course code/name, unit and source, linked to one curriculum version.
- `course_topics`: granular university concepts within a course unit.
- `academic_topic_mappings`: one canonical, reviewed mapping layer between university topics and GATE topics.

### Student-owned evidence
Keep the current source-of-truth model:
- `topic_progress`: student-reported coverage and confidence.
- `study_plans`, `study_tasks`: intended work and schedule.
- `study_sessions`: actual study activity and time.
- `assessment_attempts`, `question_attempts`: checked practice evidence.
- `revision_items`: current next-due state.
- `revision_events`: append-only revision history.

Academic catalogue content is shared. Student progress remains private and owned by the authenticated student.

## 7. Student-facing simplicity rules

- Do not add a new top-level navigation item for RGUKT.
- Keep the current destinations: Today, Plan, Learn, Practice, Revise, Progress, Settings.
- Keep the default syllabus path simple: GATE subject → GATE topic.
- Show RGUKT course/unit context inside the relevant topic support area only when a verified mapping exists.
- Explain direct/partial/supplement/university-only status in plain language; do not expose database terminology.
- Do not show empty mapping panels as if they were broken. Explain that the curriculum connection is not published yet.
- Keep GATE and university progress separate. Do not create one combined preparation percentage.
- No new student preference such as university-first/GATE-first/balanced is to be added until the owner confirms how it should affect the existing planner.

## 8. Release and security findings

### Confirmed
- The latest working-branch preview is READY and returns the app shell successfully.
- Vercel has branch-specific `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` entries for both `v2/product-integration` and `v2/development`.
- The screenshot showing the Supabase setup placeholder is therefore not evidence that the current working-branch environment is missing those variables. It may be an older deployment or a different branch/alias. Verify the exact deployment URL before changing environment configuration.
- No service-role key is required in the browser; do not add one.
- Four SECURITY DEFINER RPCs are reported by Supabase security advisors. Their use is intentional for protected writes/answer-key evaluation, but each must retain explicit `auth.uid()` ownership checks and narrow execution grants.
- Supabase Auth leaked-password protection is currently disabled and should be reviewed before a public release.
- The private answer-key schema intentionally has RLS enabled with no client policies.

### Still required
- Two-account RLS isolation tests for every student-owned table and RPC.
- Browser-level signup, login, logout, recovery, onboarding and returning-student checks.
- Browser-level task, session, revision and practice checks.
- Test mobile layout, keyboard access, loading/error/empty states and refresh persistence.
- Review SECURITY DEFINER RPC ownership and grant surface; do not blindly convert them or remove protections.
- Confirm the correct Vercel URL/branch when investigating any setup placeholder.

## 9. Implementation sequence

### Phase A — Reconcile the academic foundation
1. Add `curriculum_versions` separate from GATE `syllabus_versions`.
2. Link course units to the RGUKT curriculum version; retire the incorrect GATE-version FK.
3. Keep `course_topics` as granular university topics.
4. Keep `academic_topic_mappings` as the canonical detailed mapping layer.
5. Update Topic Support to read the canonical mapping model; keep legacy mapping data untouched until cutover is verified.
6. Add database checks and published-only read policies for the new curriculum version relationship.
7. Verify migration history, RLS, constraints and existing student row counts.

### Phase B — Import and review RGUKT curriculum
1. Import only the verified RGUKT B.Tech CSE 2026–27 course/semester/unit/topic content from the uploaded official curriculum PDF.
2. Preserve exact course codes, names, semester/unit labels and source references.
3. Keep imported records in draft/review state.
4. Compare every course and unit against the PDF before publication.
5. Do not fill missing course codes or unit details by guessing.

### Phase C — Build the topic-level mapping
1. Map each verified RGUKT topic to existing GATE topic IDs.
2. Record direct, partial, supplement-required and university-only relationships with concise explanations.
3. Check the complete mapping for duplicate concepts and false title-only matches.
4. Keep GATE-only supplements separate from university course topics.
5. Publish only after source and mapping review.

### Phase D — Connect the existing student journey
1. Update Topic Support to show verified course/unit connections.
2. Ensure Learn, Practice, Revise, Planner and Progress continue using the same canonical GATE topic IDs.
3. Do not mark GATE topics complete when a university course unit is completed.
4. Keep student-reported coverage, confidence, study sessions and practice evidence separate.
5. Keep Today recommendations explainable and ensure any academic context is optional rather than cluttering the primary action.

### Phase E — Functional reliability and release validation
1. Add tests for curriculum version selection and mapping relationships.
2. Add tests for data reconciliation across Today, tasks, sessions, practice, revision and insights.
3. Perform browser-level mobile and desktop walkthroughs.
4. Perform cross-account RLS and RPC isolation tests.
5. Verify empty content states; no fake practice questions or unsupported mapping.
6. Run GitHub CI and confirm the exact Vercel preview commit.
7. Keep production release separate.

### Phase F — Incremental code maintainability
The current `src/App.tsx` is a large 881-line component containing authentication, queries, state, workflows and page composition. Extract data access and feature workflows incrementally only where it reduces real coupling. Do not rewrite the app or introduce a new state library/router as a cleanup exercise.



### RGUKT source-document discrepancies found during import preparation

The uploaded 2026–27 PDF contains conflicting course codes between the semester-wise structure and the detailed course descriptions:
- Skill Development Course I: semester table lists `26MA3203`; detailed course section lists `26MA2111`.
- Skill Development Course II: semester table lists `26MA2203`; detailed course section lists `26CS2203`, which the semester table already assigns to Web Technologies.
- Computer Networks: semester table lists `26CS3101`; detailed course section lists `26BM3101`.

These are quarantined as source discrepancies. Do not silently select one code, duplicate the course, or publish a guessed correction. The import should retain the page/section evidence and mark these course records for verification until RGUKT's authoritative correction is available.

## 10. Acceptance criteria

The academic engine is ready for student use when:
- RGUKT 2026–27 is a distinct, source-backed curriculum version.
- GATE syllabus versions remain independent and official.
- All imported courses, units and topics are checked against the PDF.
- Each published mapping points to existing GATE topic IDs and has a human-reviewed relationship type and explanation.
- Topic Support shows the correct course connection without a second mapping source.
- GATE topics are not duplicated.
- Student progress is unchanged by catalogue import or mapping publication.
- Existing Today, Plan, Learn, Practice, Revise and Progress flows still work.
- Empty practice content is honestly explained.
- Browser and cross-account tests pass.
- No production deployment occurs as part of this implementation phase.

## 11. Explicitly not decided

The following require owner input if/when they become necessary:
- How a future university-first / GATE-first / balanced preference should alter planning.
- Whether the student should select a current RGUKT semester during onboarding or later in Settings.
- Any visual redesign, navigation change or new top-level feature.
- Any release to production.

Until those questions affect a required workflow, do not add them pre-emptively.


## 12. Work completed after the audit

**2026-12-24 — Phase A foundation correction**
- Added `curriculum_versions`, separate from official GATE `syllabus_versions`.
- Added the required `course_units.curriculum_version_id` relationship.
- Removed the incorrectly coupled `course_units.syllabus_version_id` column after a migration guard confirmed there were no course-unit rows to migrate.
- Updated course-unit and mapping read policies so published university mappings require a published curriculum version, and any linked GATE topic requires a published GATE syllabus version.
- Updated `TopicSupport` to read `academic_topic_mappings` and resolve the linked course topic, course unit and curriculum version. The legacy `course_topic_mappings` table remains untouched and empty during the cutover.
- No RGUKT rows were imported. Existing GATE topic IDs and all 4 topic-progress rows remain unchanged.

**Verification**
- Supabase migration `20261224103231` is present in migration history.
- Database check: 0 course units, 0 curriculum versions, 0 course topics, 0 academic mappings; 4 topic-progress rows preserved.
- Confirmed `course_units.curriculum_version_id` exists and the incorrect `syllabus_version_id` column no longer exists.
- RLS is enabled on the new curriculum and mapping tables; published-only SELECT policies are present.
- GitHub Actions run #49 passed domain tests, TypeScript and Vite production build for commit `a1a5cc0652a8c6e4add238ef8d367bb4db00b86e`.
- Vercel preview for that exact commit reached READY and its app shell returned HTTP 200.
- The compiled preview bundle contains the connected Supabase project reference. The earlier setup-placeholder screenshot should be checked against its exact deployment URL/branch; the current working-branch preview has its branch-specific Supabase variables configured.

**Still pending**
- Import the RGUKT curriculum from the uploaded official PDF, with all rows held in draft until verified.
- Build and review the many-to-many topic mapping content.
- Run authenticated browser workflows and two-account isolation tests; a successful build and HTTP 200 are not substitutes for those tests.
- Do not merge PR #2 or deploy production yet.

## 13. Owner-confirmed RGUKT import scope (2026-12-25)

- Import scope is **academic subjects only**.
- **Exclude laboratory courses** from the RGUKT curriculum import.
- The owner will provide further curriculum details later. Until those details arrive, do not infer additional inclusion rules, classify ambiguous entries, import rows, or publish curriculum content.
- The curriculum schema and separate versioning foundation may remain in place, but the RGUKT catalogue stays empty and unpublished.
- When the owner provides the remaining details, reconcile them against the uploaded official PDF, preserve source references and conflicting-code evidence, and keep all imported rows in draft/review state until checked.

This scope clarification supersedes any broader wording in the earlier Phase B checklist. Phase B is on hold pending the owner's additional details.
## 14. Security review follow-up (2026-12-25)

A read-only review of the live Supabase project was performed after the security advisor reported four authenticated-callable SECURITY DEFINER functions.

### Findings verified

- close_assessment_attempt, evaluate_assessment_question, record_revision_review and record_study_session are owned by postgres, use an empty search_path, and grant EXECUTE to authenticated (not anon or PUBLIC).
- Each of those four functions obtains the caller with auth.uid() and rejects a null identity.
- The close-attempt function updates only an in-progress attempt owned by the caller.
- The answer-evaluation function locks and verifies an in-progress attempt owned by the caller, reads answer keys from the private gc_private schema, and only evaluates published questions. It records the result against that caller's attempt.
- The revision function selects and locks only a revision item owned by the caller before appending a revision event and updating its schedule.
- The study-session function selects and locks only a task owned by the caller before updating its actual minutes and recording the session.
- handle_new_student is a trigger function with no authenticated execute grant.

### Remaining security work

- Supabase Auth leaked-password protection is disabled. Enable it in the Auth password/security settings before public release, subject to the project's plan availability.
- The advisor warnings remain visible because authenticated clients are intentionally allowed to invoke these protected workflows. Do not remove the grants or convert these functions blindly; that would break the student flows or change the security model.
- Function inspection is not a substitute for live negative tests. Still required: test unauthenticated calls, cross-account attempt/task/revision IDs, duplicate answer submissions, and two-account row isolation in a controlled test environment.
- No schema or permission changes were made during this review.

**Review outcome:** no immediate ownership-check failure was identified in the inspected function bodies. The security review is partial, not a release sign-off.


## 15. Delivery follow-up and verification (2026-12-25)

This section supersedes earlier branch-head and latest-run snapshots in this document.

### Current source and preview

- Working branch: `v2/product-integration`.
- Latest verified source commit: `76466346ebc1de25828cdf48ced01668b6e345a3`.
- Pull request #2 remains open/draft and unmerged: https://github.com/ramcharank-works/Gate-Companion/pull/2
- GitHub Actions run #55 completed successfully for this exact commit. The job passed dependency installation, domain tests, TypeScript checks and the Vite production build: https://github.com/ramcharank-works/Gate-Companion/actions/runs/51810247519
- Vercel deployment for this exact commit is READY: https://gate-companion-oxojjxjh6-ramcharank-works.vercel.app/
- The preview app shell returned HTTP 200. This confirms the deployment shell is reachable, not that authenticated browser workflows have passed.
- Production remains untouched.

### Practice evaluation correction

A review of `evaluate_assessment_question` found that multi-select answers were compared as raw JSON arrays. The Practice Centre sorts the student's selected values, but a reviewed answer key could have a different order. That could mark a correct selection wrong.

- Added migration `20261225213000_normalize_multi_select_answer_order.sql` and applied it to the live Supabase project.
- For `multi_select`, both response and answer-key arrays are now canonicalized before comparison. Option order does not affect correctness; duplicate selections are not silently collapsed.
- Other question types retain exact JSONB comparison.
- The RPC still checks the authenticated caller, locks and verifies their in-progress attempt, reads the answer key from `gc_private`, and only evaluates published questions.
- Verified the updated function retains `SECURITY DEFINER`, an empty search path, EXECUTE for `authenticated`, and no EXECUTE for `anon`.
- A SQL check confirmed reordered equivalent arrays compare equal and arrays with a duplicate value do not compare equal.
- There are still zero published questions, so this correction is in place for reviewed content when it is added; it does not create or publish any questions.

### Current security-advisor position

- The advisor still reports the four authenticated-callable SECURITY DEFINER RPCs. Their grants are intentional for the protected student workflows and were not widened by this change.
- The private `gc_private.assessment_question_keys` table has RLS enabled with no client policies; this is intentional because browser clients must not read answer keys.
- Leaked-password protection remains disabled and must be reviewed/enabled in Supabase Auth settings before public release, subject to plan availability.
- The advisor output is not a substitute for the outstanding negative tests.

### Remaining release gates

1. Run authenticated browser tests for signup, login, password recovery, onboarding, settings, and sign-out/return.
2. Walk through Today → plan → topic study → session logging → practice → revision → insights on mobile and desktop.
3. Test unauthenticated RPC calls, cross-account task/revision/attempt IDs, duplicate submissions, and two-account RLS isolation.
4. Check loading, error, empty, and refresh-persistence states with a real student account.
5. Review Auth leaked-password protection before public release.
6. Keep the question bank and RGUKT curriculum unpublished until their human-review/owner-input gates are met.

**Release decision:** CI and preview deployment checks pass, but the product is not yet signed off for public release. Do not merge PR #2 or deploy production until authenticated and cross-account tests are completed and the owner approves.


## 16. Four-day release audit (2026-12-26)

### Product changes made during this pass
- Replaced the long in-page anchor workspace with seven separate page views: Today, Plan, Learn, Practice, Revise, Progress, Settings.
- Mobile bottom navigation shows all seven destinations without sideways dragging. Planner filters wrap instead of requiring horizontal scroll.
- Cross-feature actions now switch to the relevant page.
- Removed the empty university-course mapping panel from the student study space. The database model remains intact; no academic or student records were deleted.
- Removed the duplicate confidence reflection from Practice. Confidence remains a separate topic-progress signal.
- Replaced the empty Practice fallback with a topic-mapped index of official GATE previous-year paper and answer-key references.
- Changed the resource section label from "Reviewed resources" to "Study resources" so the interface does not overstate the depth of review.

### PYQ index status
- Added `src/features/practice/pyqReferences.ts` with 80 first-pass references across all 45 current topic groups, using official GATE 2021 Set-1/Set-2, 2022 CS, 2023 CS, 2024 CS-1, and 2025 CS-1 question papers and official answer keys.
- The index stores provenance and mapping metadata only. It does not copy full question text or options from the official papers.
- The source PDF remains the authoritative question; the linked official answer key remains the authoritative key.
- This is not yet a scored in-app PYQ bank. The live database still has zero published assessment questions and zero question attempts.
- The first pass now has at least one mapped official reference for each of the 45 topic groups. This is not exhaustive subtopic coverage: some broad topic groups have only one or two references, and each mapping still needs a final owner review. Do not claim that one reference covers every subtopic.
- Official archive: https://gate2027.iitm.ac.in/download
- Official syllabus and paper archive: https://gate2027.iitm.ac.in/exam_papers_and_syllabus

### Resource audit findings
- The database has 45 published topic-resource rows but only 14 unique URLs. This is a useful starting library, not 45 independently authored or topic-specific courses.
- MIT OCW 6.006, 6.042J, 18.06, 18.01SC, and 18.600 are live official course pages with relevant undergraduate materials.
- NPTEL Introduction to Programming in C (IIT Kanpur) and Introduction to Automata, Languages and Computation (IIT Kharagpur) are live course pages.
- NPTEL Digital Circuits (IIT Kharagpur) explicitly says it is primarily designed around GATE ECE. It overlaps with CSE digital-logic topics but should be labelled supplementary, not presented as a CSE-specific primary course.
- The current OS resource description itself says to use a dedicated file-systems reference for the File Systems topic.
- General Aptitude currently points to the official syllabus PDF. That is a scope reference, not a complete teaching resource.
- Network topics share one broad Computer Networks course page; exact lesson/week pointers still need verification.
- Resource descriptions should point students to the relevant week, lecture, chapter, or course-outline section wherever the source supports it.

### Syllabus truth
- The app's target year and syllabus version are separate values. A student targeting GATE 2029 currently uses the latest officially published GATE 2027 syllabus as the working syllabus.
- Do not label the current catalogue as an official GATE 2029 syllabus until that version is officially released.
- Verify the 45 stored topic names and descriptions against the official GATE 2027 CSE syllabus PDF before final release.

### Reliability and security truth
- Existing domain CI has 43 passing tests covering recommendation, planning, task lifecycle, and revision scheduling.
- A first build after the PYQ/UI edits exposed two JSX errors; both were corrected. CI run 75 subsequently passed on commit `e3627129ecfc13b3904d5ae049d9c3ad583f8c57`.
- A later resource-label-only change triggered CI run 76; confirm its final status before treating the latest branch head as green.
- No production merge or production deployment was performed.
- The PR remains a draft and must not be merged until authenticated two-account isolation and full student-journey tests pass.
- Four SECURITY DEFINER functions still appear in the Supabase advisor. Their owner, empty search_path, authenticated-only execute grants, and caller ownership checks were inspected earlier; do not weaken or remove those controls as a shortcut.
- Leaked-password protection and the authenticated E2E/two-account checks remain release gates.

### Current execution order
1. Finish the seven-page mobile layout and confirm no horizontal dragging or clipping.
2. Finish the PYQ reference map, explicitly documenting coverage gaps.
3. Audit every study resource for reachability and topic-level fit; add direct lesson/week pointers.
4. Verify the official 2027 syllabus mapping.
5. Run authenticated end-to-end and two-account isolation tests.
6. Review security settings and only then prepare a release candidate.


### 17. Official syllabus comparison and content readiness

- Compared all 45 live topic names and descriptions with the official GATE 2027 CS syllabus PDF: https://gate2027.iitm.ac.in/static/doc/GATE2027_Syllabus/CS_GATE2027_Syllabus.pdf
- The catalogue represents all ten CS sections and the four General Aptitude groups. The stored descriptions cover the official subtopic language, including generating functions, LU decomposition, K-map/tabular minimisation, I/O interrupts and DMA, pipeline hazards, greedy/DP/divide-and-conquer, pumping lemma, undecidability, compiler data-flow analyses, deadlock, B/B+ tree indexing, data-link error detection/MAC/Ethernet, CIDR, TCP, DNS and HTTP.
- GATE 2027 syllabus is explicitly revised by the organizing institute. The current app must continue to show "Target GATE 2029" separately from "Current official syllabus: GATE 2027" until a GATE 2029 syllabus is published.
- The PYQ index now contains 80 source references across all 45 topic groups, sourced from official 2021–2025 papers and official answer keys. This provides a first-pass topic entry point; it does not mean every subtopic has a PYQ reference or that question practice is scored inside the app.
- The live database still contains zero published in-app assessment questions. If the product promise includes an in-app scored question bank, that remains a release blocker. If the first pilot explicitly accepts official PDF-based practice, label it clearly as source-linked practice rather than in-app question evaluation.

### 18. Additional product logic fixes found during the UI and repository review

- Topic-to-planner handoff now switches to the Plan page instead of trying to scroll to a hidden section.
- Profile settings preserve the student's saved timezone instead of silently replacing it with the device timezone.
- Daily study-time totals now count only recorded session minutes. Completing a task without recording a session no longer counts its estimated duration as actual study time.
- Adding an already-scheduled topic to revision is disabled to avoid resetting its due date accidentally.
- The practice confidence reflection was removed because it duplicated the topic confidence control and was not a scored practice action.


### 19. GATE 2026 source map and interactive bank status

- Added 55 selected official 2026 references in `src/features/practice/pyqReferences.ts`: CS-1 and CS-2 papers, mapped to 31 current topic groups. Each entry carries the official paper URL, official final answer-key URL, paper session, question number, PDF page, type, marks and a short concept label.
- The 2026 source index is a selected first pass, not an exhaustive index of every question in both papers.
- Seeded 18 official GATE 2026 CS-1 questions into `public.assessment_questions`: 9 MCQ, 5 MSQ, 4 NAT. All 18 have private answer keys and official answer-key links. Original question wording and options are not copied into the app; students open the official PDF and submit their option label or numerical answer.
- Official answer key rows remain in `gc_private.assessment_question_keys`. The table has RLS enabled and no client policies; authenticated users have no schema usage or direct SELECT privilege.
- New fields `marks`, `negative_marks`, and `answer_key_url` support official exam marking. Negative marks retain 9 decimal places for the one-third/two-thirds penalty representation.
- Added `evaluate_assessment_question_v2`, which checks the caller's active attempt ownership, published question, private key, response shape and duplicate submission. It awards full marks for correct MCQ/MSQ/NAT answers, applies MCQ negative marking, requires exact MSQ option sets (no partial credit), and accepts NAT values only inside the official answer range.
- The answer-key URL is returned only after evaluation in the UI; the private key itself is never selected by the client.
- Added repeatable rollback-only SQL scripts under `supabase/tests/`: `official_pyq_scoring.sql`, `connected_student_workflow.sql`, and `student_data_isolation.sql`.

### 20. Verified test results

- `official_pyq_scoring.sql`: passed six cases — MCQ correct, MCQ incorrect with one-third penalty, MSQ exact set with order independence, MSQ partial set scored zero, NAT in-range, NAT out-of-range.
- `connected_student_workflow.sql`: passed one synthetic authenticated flow — profile, topic progress, submitted assessment, evaluated question, 25-minute study session, revision review, next interval and revision event. The `good` review advanced the interval from one day to two days. The transaction rolled back.
- `student_data_isolation.sql`: passed two synthetic authenticated accounts across profile, topic progress, assessment attempts, question attempts, study sessions, revision items and revision history. Each account saw only its own row in every table. The transaction rolled back; no temporary test users remain.
- CI run 102 passed on commit `edf4dd22c1be10d2bc7b5fa32b32b62ec451d4d1`: domain tests, TypeScript and production build. A subsequent documentation-only commit updated the release plan.
- These database tests do not replace real browser E2E testing with two separate real test accounts. The project currently has one real Auth user, so no real second account was available.

### 21. Resource and security status after the latest audit

- Resource catalogue: 45 rows, 44 published, one retired, 16 unique URLs.
- Exact guidance now points to NPTEL Computer Networks Weeks 1–12, Operating System Fundamentals lecture numbers, compiler Weeks 2–12, DBMS Weeks 1–8, C Weeks 1–6, architecture Weeks 1–11, Automata Weeks 1–12, and MIT OCW lecture/unit references where verified.
- The Operating System Fundamentals page's course-week labels and lesson titles are not perfectly aligned for some topics; descriptions use lecture numbers where that avoids a misleading week pointer.
- General Aptitude still needs stronger actual teaching resources; the official syllabus is identified as a scope reference only.
- Data Flow Analysis has no published resource until a precise course/lesson source is verified.
- Supabase security advisor currently reports five authenticated-callable SECURITY DEFINER functions, including the new evaluator. The new function is owned by postgres, has an empty search_path, checks auth.uid() and caller-owned active attempts, reads the answer key only from the private schema, rejects duplicate answers, and is executable by authenticated only (not anon or PUBLIC). This warning is intentional for an RPC that must evaluate a private key, but it remains part of the release review.
- The private answer-key table has RLS enabled with no client policy and is not directly readable by authenticated or anon.
- Leaked-password protection remains disabled. The current connected Supabase tools do not expose the Auth setting to enable it; public release remains blocked until an administrator enables it.
- Production remains untouched; PR #2 remains draft/open.


### 22. Expanded GATE 2026 bank and range validation

- Extended the selected 2026 source index to 64 CS-1/CS-2 references across 34 topic groups.
- Expanded the in-app verified CS-1 bank from 18 to 27 questions: 9 MCQ, 5 MSQ, 13 NAT.
- Added the remaining CS-1 NAT references Q57–Q65 with official paper pages and final answer-key ranges. Q58's official key accepts 4.24–4.26; this is now represented as a numeric interval rather than a single exact value.
- Expanded the rollback-only marking test to seven cases, including the two-mark MCQ two-thirds penalty and an actual two-mark NAT accepted-range test (4.25 accepted; 4.27 rejected).
- Current test script `supabase/tests/official_pyq_scoring.sql` passed all seven cases against the live project; all fixture records were rolled back.
- The 64 references remain a selected index, not a complete question-by-question catalogue of both 2026 sessions. The scored bank remains the 27 verified CS-1 questions; CS-2 is source-linked only at this stage.


### 23. Latest build and preview

- CI run 111 passed on app commit `48cac527c1ff5b3d46700faa54e741de977e5f08`: domain tests, TypeScript and production build.
- Vercel preview for that app commit is READY and the root route returned HTTP 200:
  https://gate-companion-opcc83986-ramcharank-works.vercel.app/
- The subsequent commit `5530c644c059e4ab8865e73993238551c1ca86f6` updates only the four-day plan document; no application code changed after the tested app commit.
- Manual mobile viewport and authenticated browser journey remain pending. The HTTP 200 check verifies deployment availability, not the signed-in experience.


### 24. Extended RLS write-isolation check

- Extended `supabase/tests/student_data_isolation.sql` beyond row visibility.
- Under Account A's authenticated claim, attempted updates to Account B's profile, topic progress, and revision items, plus deletion of Account B's revision item. Every operation affected zero rows.
- Repeated the same cross-account update/delete attempts in the opposite direction. Every operation affected zero rows.
- The two-account script passed again and rolled back all synthetic accounts and records.
