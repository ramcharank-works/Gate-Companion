# Gate Companion V1 — Final Verification Report

**Verification date:** 26 December 2026  
**Branch:** `v2/product-integration`  
**Latest tested application commit:** `fffa751fb3edd8621a557653b49f3a911902905e`  
**Release decision:** **Not ready for student testing** — the real authenticated browser journey is still blocked pending an owner sign-in in the shared verification browser. Production remains untouched.

## 1. Verified completed work

### Application build and regression checks

- GitHub Actions CI run **#123** passed on the latest tested commit.
- Local test suite: **46 passed, 0 failed**.
- TypeScript typecheck passed.
- Vite production build passed.
- The new PYQ metadata regression tests ensure the question number in each 2026 source reference matches the number encoded in its stable ID, and that page/type/marks metadata is present and unique.

### Database tests executed against the connected Supabase project

All fixtures were created inside rollback-only transactions and were rolled back.

| Test | Actual result |
|---|---|
| Official PYQ scoring | 7 cases passed |
| Connected student workflow | Passed |
| Two-account read isolation | Passed |
| Cross-account update/delete isolation | Passed |

Scoring cases covered one-mark MCQ correct/incorrect, two-mark MCQ negative marking, exact MSQ set matching, MSQ partial-set zero marks, NAT accepted range and NAT out-of-range rejection. The separate full-bank audit exercised every one of the 27 published questions.

The connected workflow verified topic progress, a submitted/evaluated attempt, a 25-minute saved study session, revision history and the next review interval.

The two-account test covered profiles, topic progress, assessment attempts, question attempts, study sessions, revision items and revision history. Cross-account updates and deletes affected zero rows in both directions. These are database/RLS/RPC tests, not browser tests.

## 2. Browser and mobile evidence

### Authenticated browser journey

**Not executed.** The preview is protected by Vercel Authentication. The shared verification browser is open on the real Gate Companion sign-in screen, but no owner sign-in was completed. No password was requested or stored in this report.

Still required in a real signed-in session:

1. Learn → open a verified resource.
2. Practice → start and submit a published PYQ.
3. Confirm the attempt and answer evaluation are saved.
4. Record/confirm the linked study session.
5. Review the due revision and save a quality response.
6. Confirm Progress reflects the saved evidence.
7. Refresh, navigate between pages, and sign out/in to confirm persistence.

A real second account is also required for a browser-level privacy check. The existing database isolation tests used synthetic users only inside rollback-only transactions.

### Mobile viewport automation

Tested the latest preview at **320, 360, 390 and 430 CSS pixels**, height 844 px, using Playwright on the signed-out landing/sign-in screen.

| Viewport | HTTP | Document/body width | Horizontal overflow | Console/page errors |
|---:|---:|---:|---|---|
| 320 px | 200 | 320 / 320 | No | None |
| 360 px | 200 | 360 / 360 | No | None |
| 390 px | 200 | 390 / 390 | No | None |
| 430 px | 200 | 430 / 430 | No | None |

Email and password inputs were visible at all four widths. Full-page screenshots were captured in the verification desktop sandbox at:

- `/tmp/gate-final-320.png`
- `/tmp/gate-final-360.png`
- `/tmp/gate-final-390.png`
- `/tmp/gate-final-430.png`

**Scope limitation:** these screenshots and measurements cover the signed-out landing/sign-in screen only. They do not prove the authenticated pages, bottom navigation, planner, topic study space or practice screens are visually correct at those widths. No claim of full manual mobile verification is made.

## 3. Security review

### Five user-facing SECURITY DEFINER RPC functions

Each function was inspected individually. The five functions are owned by `postgres` and use an empty fixed `search_path`. Each client-facing operation has an explicit caller/ownership check.

| Function | Current access | Review result |
|---|---|---|
| `close_assessment_attempt` | authenticated only | Requires `auth.uid()`; updates only caller-owned in-progress attempt; only accepts submitted/abandoned transitions. |
| `evaluate_assessment_question` | no client EXECUTE | Legacy evaluator is unused by the client and returned private correct-answer data. Authenticated EXECUTE was revoked in migration `20261226080352_revoke_legacy_assessment_evaluator.sql`. |
| `evaluate_assessment_question_v2` | authenticated only | Requires caller-owned active attempt and published question; reads private key inside RPC; validates MCQ/MSQ/NAT response; records once; applies marks. |
| `record_revision_review` | authenticated only | Requires caller-owned revision item; validates review quality and duration; inserts history and updates only that item. |
| `record_study_session` | authenticated only | Requires caller identity; validates duration/activity; if task-linked, verifies caller ownership and active task and checks topic consistency. |

For the four active RPCs, direct execution by `anon` and `PUBLIC` is false. The private answer-key schema is not usable by `anon` or `authenticated`; direct SELECT on the key table is denied, RLS is enabled and no client policies exist. The legacy evaluator is now also non-executable by authenticated users.

Two additional database-owned SECURITY DEFINER functions were inspected: `handle_new_student` is an Auth-user insert trigger, and `rls_auto_enable` is a DDL event trigger. Neither is an RPC callable by app users; both have fixed search paths.

### Current Supabase advisor findings

- Four warnings remain for the four authenticated-callable SECURITY DEFINER RPCs. These are intentional privileged operations; their caller/ownership checks and role grants were reviewed and tested. The warnings are documented rather than suppressed.
- One INFO finding reports RLS enabled with no policy on `gc_private.assessment_question_keys`. This is intentional: client roles have no schema usage or SELECT grant.
- One WARN finding remains: **leaked-password protection is disabled**. The current connected tools do not expose this Auth setting, so it was not changed. A project administrator must review the project's available plan/settings and enable it in Supabase Auth if available. Do not describe this warning as resolved.

No RLS policy was weakened to remove an advisor warning.

## 4. Official GATE 2026 PYQ and answer-key audit

Official GATE 2026 CS-1 and CS-2 question-paper PDFs and final answer-key PDFs were downloaded from the official IIT Guwahati GATE 2026 domain and compared with the repository index.

### Source references — not interactive questions

- **64 selected references** across **34 topic groups**.
- All 64 question numbers now match their stable reference IDs.
- All 64 PDF page pointers were checked against the official paper; the referenced question is present on the indicated page.
- All 64 question types and marks match the official final answer-key tables.
- Corrections made during this audit: **52 question-number metadata corrections** and **9 CS-1 page-pointer corrections**.
- These 64 entries remain source-linked references. They open the official paper and official key; they do not contain all original question wording/options in-app and must not be described as 64 interactive questions.

### Scored in-app questions

- **27 published source-linked scored answer-entry records**, all from GATE 2026 CS-1: 9 MCQ, 5 MSQ, 13 NAT.
- All 27 private answer keys, types and marks were compared with the official CS-1 final key; no mismatch or missing key was found.
- The 27 database topic mappings match the corresponding 2026 source-index topic mappings.
- One-mark MCQ negative mark is 1/3; two-mark MCQ negative mark is 2/3. MSQ has no negative or partial credit. NAT uses the published official accepted range.
- The 27 records do not contain the original question wording or options in-app. Students open the official PDF, enter the answer in Gate Companion, and receive scored evaluation. They are answer-evaluation records, not a self-contained interactive question bank. No worked explanations are included; the UI identifies the official answer-key source after submission.
- CS-2 currently has source references only; no CS-2 questions are in the scored in-app bank.

### Syllabus truth

The current official syllabus remains GATE 2027 CSE. A student's target year of 2029 is a personal target, not a claim that an official GATE 2029 syllabus has been published.

## 5. Study-resource audit

Current catalogue totals from the database:

- 45 resource rows for 45 syllabus topics.
- 44 published, 1 retired.
- 16 unique URLs.
- All rows have a source label, source URL and last-checked timestamp.
- All 16 unique URLs returned HTTP 200 in the latest link check; page titles matched the named MIT OCW/NPTEL course where applicable. The official GATE syllabus PDF also returned HTTP 200.

Known content limitations are intentionally visible in resource descriptions:

- General Aptitude currently has an official syllabus scope reference, not a complete teaching course.
- Data Flow Analysis has no published verified teaching resource; the earlier broad compiler resource was retired.
- Digital Circuits is marked supplementary only because the course is primarily ECE-oriented; it is not presented as a complete GATE CSE resource.
- Some resources are archived course recordings or broad undergraduate supplements, not GATE-specific courses.
- The Operating System Fundamentals course's week summary and lesson headings are not perfectly aligned; descriptions direct students to lecture titles/numbers rather than claiming misleading week precision.
- Course references are partial support where explicitly stated. One course link does not imply complete coverage of every subtopic.

The 45 rows are not 45 independent courses: they reuse 16 distinct source URLs across related topics.

## 6. Remaining defects and release gates

1. Complete the real authenticated Learn → Resource → Practice → Session → Revision → Progress browser journey.
2. Verify the authenticated pages at 320/360/390/430 px, including bottom navigation, page switching, text wrapping, safe areas and touch targets. Current responsive evidence is limited to sign-in.
3. Complete the browser-level two-account privacy journey with two real test accounts. Database isolation tests already passed.
4. Administrator decision on leaked-password protection.
5. Recheck any visual/functional defects discovered during the authenticated journey and rerun regression tests.

## 7. Release recommendation

**Not ready for student testing yet.** The code/build, database scoring, database workflow, row-isolation, source-reference metadata, official-key comparison and signed-out mobile layout checks have passed. The authenticated browser journey and authenticated mobile verification have not been executed. Keep the PR open and production unchanged until those gates pass and the owner approves.
