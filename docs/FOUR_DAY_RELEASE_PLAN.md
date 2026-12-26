# Gate Companion — Four-Day Release Plan

**Window:** 26–29 December 2026  
**Target:** A reliable first release candidate for a GATE CSE student  
**Release rule:** No production merge or deployment until the owner approves the preview and the release gates pass.

## Product decisions locked for this window

- Keep the current typography and colour direction. Fix only readability, overlap, spacing, and responsive defects.
- Use seven direct destinations: Today, Plan, Learn, Practice, Revise, Progress, Settings. Mobile navigation must show all seven without horizontal dragging.
- Keep the current official GATE 2027 syllabus as the active published syllabus. The student's target year may be 2029, but an official GATE 2029 syllabus is not available yet. Never relabel the 2027 syllabus as 2029.
- Hide university-course mapping from the student study space until a current official university curriculum has been imported and verified. Preserve the academic tables and existing student data.
- Make official previous-year question references the primary Practice entry point. Do not copy complete question text or options into the app; link to official papers and answer keys.
- Do not present an unreviewed question as scored practice. The existing protected evaluation path remains the only scored in-app question workflow.
- Keep coverage, confidence, study time, checked answers, and revision evidence separate. Do not invent a readiness score or mastery percentage.

## Day 1 — 26 December: usability and immediate practice access

- [x] Replace the long anchor page with seven page views.
- [x] Replace the horizontally draggable mobile navigation with seven fixed destinations.
- [x] Route cross-feature actions to the relevant page.
- [x] Remove the empty university-subject mapping panel from the student study space.
- [x] Remove the duplicate self-reported confidence reflection from Practice.
- [x] Add a first-pass topic-mapped index linking to official GATE 2025 CS-1, 2024 CS-1, and 2023 CS papers and answer keys.
- [x] Keep original question text in the official PDFs; show source references, question number, paper, type, marks, and topic mapping in the app.
- [ ] Complete the latest CI and Vercel preview checks.
- [ ] Verify the seven-item bottom navigation at 320, 360, 390, and 430 px widths.

## Day 2 — 27 December: syllabus, PYQ and resource integrity

- [x] Compare all 45 topic names and descriptions against the official GATE 2027 CSE syllabus PDF. All 10 CS sections plus General Aptitude are represented; retain a later re-check when a newer official syllabus is released.
- Verify all 80 current mappings against the official PDFs and answer keys; add more year/session references where they improve coverage and correct any mapping mismatch.
- Record exact year, paper/session, question number, PDF page, question type, marks, official paper URL, and official answer-key URL.
- Mark a topic as having no verified PYQ only after checking the selected official archive; never invent a question number or map an unrelated question.
- [ ] Review every resource URL and its topic fit. A published row is not automatically a good topic-specific resource.
- Replace broad course descriptions with exact lecture/week/section guidance wherever the course outline supports it.
- General Aptitude currently points to the official syllabus PDF; add actual learning/practice material separately rather than calling the syllabus PDF a complete study resource.
- Label the NPTEL Digital Circuits course as supplementary because its official course page says it is primarily designed around GATE ECE, despite overlapping CSE digital-logic content.
- Add a dedicated file-systems learning source; the current OS resource itself says it should be supplemented for file systems.

## Day 3 — 28 December: student journey and data reliability

Run authenticated tests with two separate student accounts. Verify that one account cannot read or modify the other account's:
- profile and preferences;
- syllabus coverage and confidence;
- plans and tasks;
- study sessions;
- practice attempts and results;
- revision items and history.

Test the full journey:
1. Sign up, sign in, onboarding, and sign out.
2. Open every page from mobile navigation and return to Today.
3. Open a topic, resource, prerequisite, and official PYQ reference.
4. Create, edit, reschedule, start, pause, resume, complete, reopen, and cancel a task.
5. Record a study session and verify actual minutes are separate from estimates.
6. Start, answer, abandon, and finish a reviewed in-app practice attempt.
7. Complete a revision at each quality level and verify the next due date.
8. Confirm Progress shows only saved evidence and does not imply mastery.

Test empty, loading, error, slow-network, expired-session, and retry states. Preserve user input after recoverable errors.

## Day 4 — 29 December: release candidate

- Run CI: domain tests, TypeScript, and production build.
- Run the authenticated two-account tests and inspect Supabase RLS/security findings.
- Confirm leaked-password protection is enabled or explicitly document why release is blocked.
- Check all mobile pages for clipped/overlapping text, keyboard obstruction, horizontal page overflow, and safe-area padding.
- Confirm all external resource and PYQ links open the intended official source.
- Confirm existing student data survives refresh, sign-out/sign-in, and page navigation.
- Review the preview with the product owner.
- Only after approval: resolve PR conflicts/status, merge the intended branch, and deploy production.

## Known live-data facts from the current Supabase project

- 45 GATE CSE topics are present.
- 45 published resource rows exist, but they point to 14 unique URLs. They are not 45 independent courses or 45 fully topic-specific lesson links.
- There are currently zero published in-app assessment questions and zero saved question attempts. The 80-item source index is not an in-app scored question bank.
- There are currently zero saved study sessions and zero imported university curriculum/course mappings.
- The first-pass topic PYQ index now has 80 source references across all 45 topic groups (GATE 2021–2025). It is a topic index to official PDFs, not an in-app scored question bank.
- The assessment and study workflows exist in code, but empty tables mean those workflows have not yet been proven through a real student journey.

## Release blockers

- Any TypeScript/build failure.
- Any cross-account data access.
- Incorrect syllabus wording, topic mapping, question key, or official source link.
- A broken core journey: onboarding, task/session capture, PYQ access, practice evaluation, revision, or saved progress.
- An in-app question shown as reviewed/scored without a human content review.
- Any production data migration that risks existing student records.

## Scope intentionally deferred

- Full mock-test engine and timed exam simulation.
- Video hosting or a resource marketplace.
- Social features, rankings, leaderboards, and chatbots.
- University-course mapping until the official curriculum source is verified.
- Large visual redesign or animation work beyond usability fixes.
