# Gate Companion — Student-First Reliability Review

**Review target:** `v2/product-integration` plus the reliability changes in `v2/reliability-pass`  
**Review date:** 28 December 2026  
**Audience:** A student using Gate Companion as a regular GATE CSE preparation companion.

## Product standard

A student should be able to answer five questions at any moment:

1. What should I work on next?
2. Why is this the right next step?
3. Where can I learn it from a trustworthy source?
4. How can I check whether I understood it?
5. What happens to my progress when I leave and return?

The current V2 architecture already connects Today, Plan, Learn, Practice, Revise, Progress and Settings. The remaining work is to make each connection dependable and the academic support genuinely useful—not to add features for their own sake.

## Reliability changes in this pass

### Account recovery

The previous frontend could request a reset email but did not handle Supabase's `PASSWORD_RECOVERY` event or call `auth.updateUser({ password })`. A student could receive the email without having a screen to finish the reset.

**Change:** add a recovery mode, handle the recovery auth event, collect a new password, and submit it through Supabase Auth. Reset emails return to the current app origin. The exact preview and production origins must be included in Supabase Auth's redirect URL allowlist; this project setting has not been changed. The recovery screen takes precedence over onboarding and the dashboard while the recovery session is active.

### Render-error recovery

The app uses lazy-loaded feature modules. An unexpected render or lazy-module error could leave the student with a broken screen.

**Change:** add an application-level React error boundary with a clear reload action and a warning to verify any unsaved action. This catches render/lifecycle errors; it does not replace explicit handling of network failures or async actions.

## Verified implementation strengths

- Student accounts and per-user records are backed by Supabase.
- RLS is enabled for student data; SQL isolation tests cover multiple student-owned tables.
- Topic coverage and confidence are kept separate from checked practice evidence.
- Tasks distinguish planned time, recorded time and student-marked completion.
- Practice answers are evaluated through protected database functions; answer keys are stored separately from browser-readable question rows.
- Revision quality and review history are persisted.
- The product labels original practice questions separately from official-paper references.
- The current CI build runs the domain tests, TypeScript project build and Vite production build.

## Important limitations found in the code and current verification report

### 1. Automated tests do not prove the complete student journey

The current test suite primarily tests pure domain logic: timer calculations, planning, task transitions, revision scheduling and recommendation selection. The GitHub workflow runs `npm run build`, which includes those tests, TypeScript and the Vite build.

It does not currently run browser-level tests for signup, email verification, password recovery, onboarding, saving and reloading student records, mobile navigation, or two-account isolation. SQL isolation tests exist, but they are not run by the current GitHub workflow.

**Needed:** add a repeatable browser test environment and run the highest-risk flows against a non-production test project. Keep production student data out of test runs.

### 2. Learning-resource coverage is the largest student-value gap

The 28 December 2026 verification snapshot reports 44 published resource rows, 15 distinct URLs, and zero rows classified as direct topic support; all 44 are supplementary.

A resource row is not the same as a complete lesson. Students need a clear, checked explanation or course for the topic they are studying, not a long list of repeated generic links.

**Change prepared in this pass:** a reviewable Supabase migration maps eight verified free MIT OpenCourseWare/NPTEL courses to 90 official GATE CS topic nodes. A read-only database check confirmed all 90 topic IDs exist and are in official GATE scope; 22 topic-resource pairs already exist and will be re-verified/upgraded, while 68 missing pairs will be inserted. The MIT algorithms course remains explicitly supplementary; the other mapped courses are labelled direct support only for their stated overlap. A companion SQL test checks that all 90 mappings are published, correctly scoped, non-duplicated and attached to official topics.

**Important:** this migration has been added to the reliability branch but has NOT been applied to the live Supabase database. The existing 44 resource rows and all student data remain unchanged until the migration is reviewed and applied. Continue expanding the catalogue topic by topic, with a working URL, source/owner, language, free/paid status, coverage scope, last-checked date and a short explanation of what the student will learn. Never label supplementary material as complete topic coverage.

### 3. Practice needs a stronger exam-preparation loop

The Practice Centre now includes focused sets for all published questions, the student's bookmarked questions, and questions whose latest saved answer was incorrect. A later correct answer clears that question from the mistake queue. The selection logic has dedicated automated tests. The queue is based on the most recent 100 attempts loaded for the current practice scope, so it is a focused recent-review aid rather than a permanent archive. The exact question set is frozen when an attempt starts, so refreshing the mistake queue after submission cannot change that attempt's navigation or score denominator.

The current Practice Centre also supports reviewed quick checks, saved attempts, answer feedback, bookmarks and official paper references. The live content snapshot reports 640 published original practice questions; these are not 640 official PYQs. The official GATE 2026 answer-entry records mentioned in the verification report remain drafts.

**Needed, in this order:**
- Let students revisit incorrect and bookmarked questions as a focused review set.
- Show an attempt summary by subject/topic and explain the evidence behind weak-topic suggestions.
- Add a timed mock-test mode only after the question set, answer keys, official marking rules and test-submission behaviour have been independently validated.
- Keep official PYQs, original practice and external paper references visibly distinct.

Do not inflate question counts or call original questions official PYQs.

### 4. The app needs stronger recovery from interrupted work

The focus timer and practice attempt have explicit pause/abandon behaviour, but an interrupted browser session can still leave a student unsure whether an action was saved. The verification report also notes that recorded session timestamps are approximated from duration and save time.

**Needed:** make save status explicit, provide a clear retry path after network failure, and show the last successfully saved activity. Consider resumable drafts only where the database model can safely support them. Do not claim timer records prove attention.

### 5. The main application component is difficult to maintain

`src/App.tsx` currently contains authentication, onboarding, profile settings, syllabus loading, planning, timer state, revisions, progress calculations and page rendering in one large component.

**Needed:** refactor incrementally by responsibility after browser tests exist. Keep data ownership and student workflows unchanged during the refactor. A large rewrite before adding integration coverage would increase regression risk.

## Student-priority roadmap

| Priority | Work | Why it matters |
|---|---|---|
| P0 | Browser tests for signup, recovery, onboarding, save/reload and account isolation | Prevents students losing access or data |
| P0 | Consistent async error, loading, empty and retry states | Makes failures understandable and recoverable |
| P1 | Verified, genuinely topic-specific learning resources | Helps students learn instead of only tracking tasks |
| P1 | Incorrect-question review and stronger attempt analysis | Connects practice mistakes to revision |
| P1 | Full-length timed mock tests after content validation | Supports exam simulation without misleading scores |
| P2 | Lightweight personal notes / formula notes tied to topics | Gives students a place to keep their own learning |
| P2 | Offline-friendly access to saved plans and notes | Helps when connectivity is unreliable |
| P2 | Data export and clear account/data deletion controls | Gives students control over their records |
| P2 | Accessibility and mobile interaction audit | Makes daily use comfortable across devices |

## What should not be added

Avoid a generic AI chatbot, leaderboards, social feeds, motivational streak pressure, predicted ranks, unsupported mastery scores, or a large feature set that distracts from learning. The product should help students prepare, not keep them busy inside an app.

## Release gates

Do not call the product production-ready until these are verified:

- Signup, email verification, sign-in, password reset and sign-out work end to end.
- A student can complete Learn → Practice → Revise → Progress and find saved work after refresh and a new session.
- Two separate accounts cannot read or change each other's records.
- Question source labels, answer keys, scoring and explanations are correct.
- Resource links work and their coverage claims are accurate.
- All seven destinations work on a phone, including keyboard access and readable error states.
- CI passes, and the preview has been checked with real test accounts.
- No production schema or student-data changes are made as part of a test run.

## Scope of this pass

The reliability branch changes the frontend account-recovery path and adds a render-error boundary. It does not alter Supabase schema, migrations, student records, question content, production deployment or production configuration.


## 29 December 2026 — focused release update

The active student-facing scope has since been simplified on `v2/student-core-cleanup`:

- AI Study Mentor, its API route, unused domain code and unapplied consent/quota migration were removed from this release.
- Study Streak UI and its unused frontend/domain modules were removed. Existing database migration history was not changed.
- Weekly/monthly report dashboards were removed because they repeated the Progress view.
- Progress now keeps one syllabus-coverage summary and a smaller set of distinct activity/practice/revision indicators.
- Mobile navigation shows the seven core destinations without horizontal dragging.
- The first-student pilot guide has been rewritten around a real study journey rather than a feature tour.
- Today’s weak-topic signal now counts the latest answer per distinct question and requires at least three unique questions, at least two incorrect answers, and accuracy below 60%; repeated attempts on one question cannot manufacture a weak-topic signal.

The cleanup branch passed **59/59 automated tests**, TypeScript and the Vite production build. Its Vercel Preview returned HTTP 200 and reached READY. This still does not replace authenticated browser testing of sign-in, save/reload, practice submission, revision and cross-account isolation.

The release standard remains unchanged: the product is not called production-ready until a student can complete the core journey reliably and the saved records are verified after returning.
