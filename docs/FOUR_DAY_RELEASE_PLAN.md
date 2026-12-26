# Gate Companion — Four-Day Release Plan

**Window:** 26–29 December 2026  
**Target:** A reliable first release candidate for a GATE CSE student  
**Release rule:** No production merge or deployment until the owner approves the preview and every release gate passes.

## Product decisions locked for this window

- Keep the current typography and colour direction. Fix only readability, overlap, spacing, and responsive defects.
- Use seven direct destinations: Today, Plan, Learn, Practice, Revise, Progress, Settings. Mobile navigation must show all seven without horizontal dragging.
- Keep the current official GATE 2027 syllabus as the active published syllabus. The student's target year may be 2029, but an official GATE 2029 syllabus is not available yet. Never relabel the 2027 syllabus as 2029.
- Hide university-course mapping from the student study space until a current official university curriculum has been imported and verified. Preserve the academic tables and existing student data.
- Make official previous-year question references the primary Practice entry point. Do not copy complete question text or options into the app; link to official papers and answer keys.
- Distinguish source-linked PDF practice from interactive in-app scoring. Only publish an in-app answer key after checking it against the official final key.
- Keep coverage, confidence, study time, checked answers, and revision evidence separate. Do not invent a readiness score or mastery percentage.
- Daily Study Streak + Preparation Intelligence Centre is explicitly deferred until this release milestone is complete.

## Day 1 — 26 December: usability and immediate practice access

- [x] Replace the long anchor page with seven page views.
- [x] Replace the horizontally draggable mobile navigation with seven fixed destinations.
- [x] Route cross-feature actions to the relevant page.
- [x] Remove the empty university-subject mapping panel from the student study space.
- [x] Remove the duplicate self-reported confidence reflection from Practice.
- [x] Keep the existing typography and colour identity; fix only layout/interaction defects.
- [x] Preserve saved timezone, count only recorded study-session minutes, and prevent duplicate revision scheduling.
- [x] Add source-linked PYQ references from official GATE 2021–2025 papers and keys (80 references across the 45 topic groups).
- [x] Latest-head CI run 111 passed on commit `48cac527c1ff5b3d46700faa54e741de977e5f08` (domain tests, TypeScript and production build).
- [x] Latest Vercel preview is READY and returns HTTP 200: https://gate-companion-opcc83986-ramcharank-works.vercel.app/
- [ ] Manual viewport check at 320, 360, 390, and 430 px widths, including keyboard/safe-area behaviour and all seven navigation items.

## Day 2 — 27 December: syllabus, PYQ and resource integrity

- [x] Compare all 45 topic names and descriptions against the official GATE 2027 CSE syllabus PDF. All ten CS sections plus General Aptitude are represented.
- [x] Add 64 official GATE 2026 CS-1/CS-2 source references across 34 topic groups, with official paper/key links, question number, page, type and marks metadata.
- [x] Seed 27 verified GATE 2026 CS-1 questions into the interactive bank: 9 MCQ, 5 MSQ and 13 NAT. Original wording/options stay in the official PDF; the app captures the answer and evaluates against the private key.
- [x] Add official marking: MCQ negative marking (one-third or two-thirds), MSQ exact-set matching with no partial credit/negative marking, and NAT accepted answer ranges.
- [x] Keep answer keys private in `gc_private`; show the official key link only after submission.
- [x] Add rollback-only SQL tests for MCQ, MSQ, NAT, the connected student workflow, and two-account row isolation. All three test scripts passed against the live project and rolled back.
- [x] Audit 45 study-resource rows: 44 published, one retired, 16 unique URLs. Add NPTEL week/lesson and MIT lecture/unit pointers where the official course outline supports them.
- [x] Replace the File Systems entry with MIT OpenCourseWare 6.1810; the public course page explicitly includes file systems.
- [x] Use the CSE-oriented NPTEL Computer Architecture and Organization course for number representation rather than the ECE-focused Digital Circuits course.
- [x] Label Digital Circuits as supplementary for overlapping Boolean/circuit concepts, not as the primary GATE CSE course.
- [x] Label General Aptitude syllabus references as scope-only, not as a complete teaching resource.
- [x] Retire the unsupported Data Flow Analysis resource instead of presenting a broad compiler course as complete coverage.
- [ ] Final owner review of all 55 2026 mappings and every topic/resource association. The 2026 references are a selected first pass, not exhaustive coverage of every subtopic.
- [ ] Add more verified 2026 questions to the scored bank only after their official keys and topic mappings are checked. Do not increase volume just to fill topics.

### Current content coverage truth

- The 2021–2025 index has 80 references across the 45 topic groups.
- The 2026 index has 64 selected references across 34 topic groups; the two papers are not yet exhaustively indexed.
- The in-app scored bank has 27 GATE 2026 CS-1 questions. The 55 source references are not all in-app scored questions.
- There are no worked explanations for these 18 entries. The app states that it links the official answer key but does not include a worked solution.
- There are 45 resource rows, 44 published, one retired, and 16 unique URLs. The resource list is not 44 independent courses.
- General Aptitude currently has a syllabus scope reference but still needs stronger teaching resources.
- Data Flow Analysis currently has no published verified teaching resource.
- The OS course's week summary and lesson labels are not perfectly aligned; the resource descriptions prefer exact lecture numbers where that discrepancy matters.
- A student targeting GATE 2029 continues to use the latest officially published GATE 2027 syllabus until a 2029 syllabus is officially released.

## Day 3 — 28 December: student journey and data reliability

- [x] Rollback-only two-account isolation test passed for profiles, topic progress, assessment attempts, question attempts, study sessions, revision items, and revision history. Each synthetic account saw only its own rows; cross-account profile/topic-progress updates and revision-item updates/deletes changed zero rows.
- [x] Rollback-only connected workflow test passed: topic progress → official PYQ answer/evaluation → submitted attempt → 25-minute study session → revision review → next interval and revision event.
- [x] Rollback-only marking tests passed: MCQ correct/incorrect, MSQ exact set/order independence and no partial credit, NAT in-range/out-of-range.
- [ ] Complete a real authenticated browser journey with the student account: sign in, Learn, resource, PYQ, session recording, Progress, Revision, sign out/in.
- [ ] Test onboarding, Today recommendations, Plan task lifecycle, and Settings persistence in the browser.
- [ ] Test loading, empty, error, slow-network, expired-session, and retry states.
- [ ] Confirm Progress reflects only saved evidence and never implies mastery.

The database tests are real RLS/RPC checks but use synthetic accounts and roll back. They do not replace a complete browser test using two independent real test accounts.

## Day 4 — 29 December: release candidate

- [ ] Confirm latest-head CI run 102 and the latest Vercel preview are READY.
- [ ] Run manual mobile checks at 320/360/390/430 px and verify no horizontal page overflow or clipped text.
- [ ] Inspect Supabase security advisor and confirm every SECURITY DEFINER function has a fixed empty search_path, authenticated-only execute grant, caller ownership checks and no answer-key exposure.
- [ ] Check the Supabase project plan and Auth setting. Dashboard path: Authentication → Sign In / Providers → Email → Prevent use of leaked passwords. Supabase documents this feature as Pro plan and above. If this project is on Free, it cannot be enabled there; set the strongest available password length/character requirements and keep the limitation explicit rather than claiming the warning is resolved.
- [ ] Confirm two-account RLS test scripts still pass after any final schema changes.
- [ ] Confirm all external resource and PYQ links open the intended official source.
- [ ] Confirm existing student data survives refresh, sign-out/sign-in, and page navigation.
- [ ] Review the preview with the product owner.
- [ ] Only after approval: resolve PR status, merge the intended branch, and deploy production.

## Current live project facts

- 45 official GATE CSE topic records are present.
- 18 official GATE 2026 CS-1 question records are published in the interactive bank with private answer keys.
- 80 source references cover GATE 2021–2025; 55 selected references cover GATE 2026 CS-1/CS-2.
- 45 resource rows: 44 published, one retired, 16 unique URLs.
- One real student account exists in the connected project. Synthetic two-account test users were created only inside rollback-only transactions; no temporary test users remain.
- No production merge or production deployment has occurred.

## Release blockers

- Any TypeScript/build failure.
- Any cross-account data access or unauthorised write.
- Any incorrect syllabus wording, topic mapping, question key, question type, marking rule, or official source link.
- A broken core journey: onboarding, task/session capture, PYQ access, practice evaluation, revision, or saved progress.
- An in-app question shown as reviewed/scored without a verified source and answer key.
- Leaked-password protection remains disabled.
- Any production data migration that risks existing student records.

## Scope intentionally deferred

- Daily Study Streak + Preparation Intelligence Centre.
- Full mock-test engine and timed exam simulation.
- Video hosting or a resource marketplace.
- Social features, rankings, leaderboards, and chatbots.
- University-course mapping until the official curriculum source is verified.
- Large visual redesign or animation work beyond usability fixes.
