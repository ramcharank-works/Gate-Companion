# Gate Companion V2 — Final Verification Report

**Verification date:** 28 December 2026  
**Branch:** `v2/product-integration`  
**Latest verified code commit:** `659beea345725be6a4de983ea8dc3bce144353be`  
**PR #2:** Open, draft, unmerged; base branch `v2/development`  
**Production:** Untouched  
**Preview:** READY — https://gate-companion-9mg12f9h0-ramcharan-works.vercel.app/

## 1. Release position

**Suitable for a controlled first-student usability review after the owner confirms preview access; not a production release and not a claim of a defect-free product.**

The latest code commit passed GitHub Actions run **#52162778182**:
- 63/63 automated tests passed.
- TypeScript project build passed.
- Vite production build passed.
- Vercel preview deployment reached READY.

The preview is protected by Vercel Authentication. A real authenticated student journey has not been executed in this verification pass. The preview's READY status proves deployment, not that every signed-in workflow works.

## 2. Work completed in this pass

### Planning and student workflow
- Task editing is available from Today recommendations and weekly-plan task cards.
- Editing updates the existing task record rather than creating a duplicate. Existing task identity, completion state, and recorded minutes are preserved.
- The weekly and Today views show planned duration separately from recorded duration.
- Task completion is explicitly described as student-marked, not independently verified.
- Manual 25-minute task logging asks for confirmation, identifies itself as student-entered, and prevents duplicate submissions while a save is in progress.
- Today’s time budget distinguishes remaining estimates from saved session minutes and surfaces completed tasks that have no saved time record.

### Focus timer and practice timing
- The 25-minute focus timer calculates elapsed time from timestamps instead of relying on interval callback counts.
- It pauses when the tab becomes hidden or the browser window loses focus; resuming requires an explicit student action.
- Only whole elapsed minutes are saved; partial minutes are not rounded up.
- Saving freezes the timer at the save action. Closing the study space saves full minutes; resetting or discarding partial time requires confirmation.
- A browser-leave warning protects unsaved focus time.
- Practice time counts only while Practice is the active app page and the browser tab/window is visible and focused.
- Practice timing pauses when the student navigates away or the browser loses focus. In-progress attempts warn before page exit and are closed as abandoned when the topic context is changed or the component exits.
- Weekly/monthly reports and the performance summary call these values **recorded time**, and state that timer records do not verify attention.

### Documentation
- Product Map, Content Pipeline, and Pilot Test Plan were corrected to reflect the live question bank, resource coverage, and time-evidence rules.
- The older pilot instructions that claimed there were no published in-app questions were replaced.

## 3. Live academic-content snapshot

Read-only queries against the connected Supabase project on 28 December 2026 found:

| Content | Verified state |
|---|---:|
| Published original practice questions | 640 |
| Single-choice | 386 |
| Multi-select | 128 |
| Numeric | 126 |
| Syllabus subtopics | 128 |
| Original questions per subtopic | Exactly 5 |
| Published original questions with private answer keys and explanations | 640 |
| Official GATE 2026 answer-entry records still in draft | 27 |
| Published learning-resource rows | 44 |
| Distinct resource URLs | 15 |
| Resources classified as direct topic support | 0 |
| Resources classified as supplementary | 44 |

**Important distinctions:**
- The 640 published questions are original practice questions, not 640 official GATE PYQs.
- The 27 official GATE 2026 answer-entry records remain drafts and are not available as published interactive questions.
- The official paper-reference index is separate from the in-app question bank. A PDF reference is not an interactive scored question.
- The 44 resource rows use 15 distinct URLs. Every currently published resource is classified as supplementary; this is not complete topic-by-topic teaching coverage.

The 640-question bank remains frozen. No question content was created, deleted, or rewritten in this pass.

## 4. Time and progress evidence — what the product can honestly claim

- A focus timer records elapsed timer time while the app is active and focused. It cannot prove the student was attentive or learning.
- Practice duration records visible/focused time spent in an active practice attempt. It cannot prove attention or comprehension.
- Manual task-time entries are student-entered.
- Task completion is student-marked.
- Submitted question attempts and saved revision events are separate evidence types.
- Topic coverage and confidence remain student-reported signals, not mastery scores.

**Known data-model limitation:** the existing `record_study_session` RPC synthesizes `started_at` from the saved duration and the save time. It does not receive the exact start/end timestamps for each paused segment. Therefore, duration totals are recorded, but attribution around day/week boundaries can be approximate for sessions that span long pauses or are entered later. No schema change was made to address this.

## 5. Security and data preservation

- No database schema migration was applied during this pass.
- No student records were changed by the read-only content audit.
- Existing student data, task IDs, question mappings, private answer keys, and the frozen question bank were preserved.
- Previous two-account RLS and RPC ownership checks remain the available security evidence; they were not rerun as a browser-level test in this pass.
- The Supabase Auth leaked-password protection setting remains disabled and requires project-owner action in Supabase Auth settings. It is not marked resolved.
- The four student-facing SECURITY DEFINER RPCs remain intentionally callable by authenticated users with their existing ownership checks. Do not revoke them casually; app workflows depend on them.

## 6. Not verified yet

These items must not be described as passed:
1. A real signed-in student journey through Learn → Resource → Practice → Session → Revision → Progress on the latest preview.
2. Actual mobile visual and interaction verification of all authenticated pages and all seven navigation destinations.
3. A browser-level two-account privacy journey using two real test accounts.
4. Whether the first student independently understands the app and finds its workflow valuable.
5. The owner action to enable leaked-password protection.

## 7. Release recommendation

The current preview is a reasonable candidate for one controlled student usability review once the owner can access the protected preview. The reviewer should be asked to use it naturally and report confusion, blocked actions, irrelevant recommendations, and genuinely useful moments.

Do not describe Gate Companion as perfect, fully verified, or production-ready. Do not merge PR #2 or deploy production without explicit owner approval. If the first student cannot complete the core workflow or does not find it useful, treat that as product evidence and fix the underlying problem rather than adding more features.
