# Gate Companion — Product Map

**Delivery baseline:** V2 development  
**Working branch:** `v2/product-integration`  
**Audience:** Undergraduate students preparing for GATE, initially GATE CSE  
**Product promise:** Know where you are. Know what to do next. Make meaningful progress.

## 1. What the product is

Gate Companion is a personal GATE preparation system. It connects syllabus coverage, realistic planning, focused learning, practice, spaced revision, and honest progress evidence into one continuous preparation workflow.

It is not a coaching marketplace, social network, leaderboard, generic productivity dashboard, or generic AI chatbot.

The product should reduce the effort spent deciding what to study and increase the student's ability to follow through, understand concepts, test recall, revisit weak areas, and adapt when college commitments change.

## 2. The student's end-to-end journey

1. **Set context:** Create an account and choose target exam year, supported paper, daily study availability, and timezone.
2. **Understand the syllabus:** Browse the published, version-labelled paper syllabus and mark topic coverage separately from confidence.
3. **Choose the next action:** Today recommends one explainable next step using existing commitments, due revisions, checked practice evidence, confidence, active topics, and prerequisites.
4. **Plan realistically:** The seven-day roadmap and manual planner organise work around available time. Student-edited and pinned commitments remain under the student's control.
5. **Study a topic:** The study space provides a simple understand → apply → recall routine, reviewed resources and prerequisite guidance. University-subject mapping is hidden until the official curriculum data is verified and useful.
6. **Record activity:** Focus sessions and task sessions record actual study activity separately from estimated task duration.
7. **Practise:** The Practice Centre leads with topic-mapped references to official previous-year question papers and answer keys. In-app scored questions remain limited to reviewed and published content. Answer evaluation is performed through the protected database function; answer keys are not exposed to browser clients.
8. **Revise:** The Revision Centre records review quality and schedules the next review. Review history remains available.
9. **Learn from evidence:** Performance Insights keeps coverage, study activity, practice evidence, and revision history distinct. Evidence can inform future recommendations.
10. **Repeat:** The student returns to Today for the next useful action.

## 3. Feature map and ownership

| Product area | Owns | Connects to |
|---|---|---|
| Today | One primary next action and its explanation | Planner, study space, Practice Centre, Revision Centre |
| 7-day roadmap | A realistic weekly sequence | Study tasks, topic progress, due revisions, available time |
| Syllabus | Published paper → subject → topic structure | Study space, coverage, confidence, planner, practice, revision |
| Study space | Focused topic learning and session capture | Reviewed resources, prerequisites, planner, progress |
| Study planner | Manual and generated tasks and task lifecycle | Today, roadmap, topic links, actual study sessions |
| Practice Centre | Official topic-mapped PYQ references plus reviewed in-app questions and checked attempts | Topic evidence, weak-topic signals, Today recommendations, insights |
| Revision Centre | Due reviews, review quality, review history | Today recommendations, topic selection, insights |
| Performance Insights | Honest summaries of saved activity and evidence | Topics, tasks, sessions, practice attempts, revision events |
| Student Settings | Profile, paper, exam year, daily time, timezone | All personalised recommendations and scheduling |

Each concept has one source of truth. Do not create duplicate task lists, duplicate topic-progress records, or competing mastery percentages.

## 4. Required connections

### Topic is the shared academic anchor

A topic selected from the syllabus should be reachable from the study space, practice selection, revision queue, and planner. Topic identity must remain consistent across these flows.

### Tasks connect plans to actual work

A recommendation may become a study task. The task can be started, paused, resumed, completed, edited, rescheduled, or cancelled. Actual session minutes must not be confused with estimated minutes.

### Practice evidence informs guidance

Only saved, reviewed question attempts may influence weak-topic recommendations. Self-reported coverage and confidence remain separate from checked answers.

### Revision is a feedback loop

A topic can be added to revision from the syllabus or study space. A review outcome updates its next due date and creates a history event. Due reviews can then appear in Today and weekly planning.

### Insights are an honest readout, not a score

Show the source and scope of each metric. Do not imply that time spent, topic coverage, or a small checkpoint proves exam readiness or mastery.

## 5. Current implementation truth

Implemented in V2:
- Student authentication, onboarding, and saved preferences.
- Published, version-labelled GATE syllabus and student topic progress.
- Explainable daily recommendation, seven-day plan, manual planner, and task editing from Today and Week.
- Task lifecycle, focus timer, and saved study-session records.
- Topic study space, learning-resource links, and prerequisite guidance.
- Separate Today, Plan, Learn, Practice, Revise, Progress, and Settings pages; compact seven-item mobile navigation without horizontal dragging.
- Topic-mapped official GATE paper and answer-key references in `src/features/practice/pyqReferences.ts`.
- Protected answer evaluation for reviewed in-app questions, quality-based spaced revision, weekly/monthly reports, and performance insights.

### Live content snapshot — 28 December 2026

Read-only checks against the connected Supabase project found:
- **640 published original practice questions**: 386 single-choice, 128 multi-select, and 126 numeric.
- All 640 published original questions have private answer keys with explanations and are mapped to **128 subtopics**, exactly five questions per mapped subtopic.
- **27 official GATE 2026 answer-entry records remain drafts** (9 single-choice, 5 multi-select, 13 numeric). They are not part of the published practice bank and must not be advertised as published interactive PYQs.
- The source-linked official PYQ index is separate from the in-app question bank. It points to official papers/keys; it is not itself an interactive question.
- **44 published learning-resource rows** span 44 syllabus topics but use **15 unique URLs**. All 44 are currently classified as supplementary; there are no resources currently classified as direct topic support. Resource coverage must not be described as complete or topic-specific merely because a row is published.

### Time and progress evidence

- Focus timer records elapsed timer time while the study tab is visible; it pauses when the tab becomes hidden. It saves only complete minutes. It cannot prove that the student was attentive or actively learning.
- Manually logged task time is student-entered and must be treated as self-reported.
- Task completion is also self-marked. It is not proof of time spent or topic mastery.
- Submitted question attempts and saved revision events are separate evidence types.
- Syllabus coverage, confidence, recorded time, question accuracy, and revision history must remain separate. Do not collapse them into an unsupported mastery or exam-readiness score.

### Known limitations

- The 640-question bank is original practice content, not 640 official PYQs. Keep the source label visible on every question.
- The 27 official GATE 2026 answer-entry records are drafts; their source references remain separate from the published original question bank.
- The 128-subtopic question coverage is not full coverage of the entire current syllabus hierarchy.
- Learning resources currently provide supplementary support only. General Aptitude and some specialist topics need stronger verified teaching resources.
- College-course mappings must remain unpublished unless supported by a current official curriculum source.
- A topic marked studied, a task marked complete, or a timer record does not prove mastery.
- The product does not claim predicted GATE rank or exam readiness.

## 6. Navigation model (implemented as separate pages)

Use these product destinations as the stable information architecture:
- **Today** — the default starting point and primary next action.
- **Plan** — seven-day roadmap and manual study planner.
- **Learn** — syllabus, topic study space, and learning support.
- **Practice** — reviewed question practice.
- **Revise** — due reviews and review history.
- **Progress** — coverage, activity, practice evidence, and revision insights.
- **Settings** — student profile and preparation preferences.

Each destination is now shown as a separate page view inside the authenticated workspace. The mobile navigation shows all seven destinations at once without horizontal dragging. Keep this simple page-state model unless a real routing need appears.

## 7. Delivery priorities

1. Complete the topic-mapped official PYQ index and make its coverage gaps explicit.
2. Verify every study-resource URL and topic-to-resource fit; replace weak generic links.
3. Confirm the official GATE 2027 CSE syllabus remains the active published syllabus until a later official version exists; do not label it a GATE 2029 syllabus.
4. Verify that the same topic/task/session/attempt is reflected consistently wherever it appears.
5. Close authenticated end-to-end, error-state, and cross-account isolation gaps.
6. Test the complete student journey on a phone and desktop.

## 8. Acceptance journey for the first serious student tester

A new student should be able to:
1. Create an account and complete setup without help.
2. Find a syllabus topic and open its study space.
3. Open a reviewed resource or understand why no resource is available.
4. Add a topic to the planner and revision queue.
5. Start a task and record an actual study session.
6. Find the task and session reflected in the right places.
7. Open Practice, find official PYQ references for the selected topic, and open the matching paper and answer key. Understand that these links are not yet in-app scored questions.
8. Complete a revision and see its next due date.
9. Understand what each progress metric means and what it does not mean.
10. Sign out and return without losing saved progress.

A journey step that depends on unpublished content must show an honest empty state rather than fake or unreviewed content.

## 9. Explicit non-goals for this delivery

- Social feeds, public profiles, leaderboards, and rankings.
- Unreviewed AI-generated questions or answer explanations.
- Unsupported mastery/readiness scores or predicted ranks.
- A generic chatbot as the centre of the product.
- Full mock-test platform, video hosting, or resource marketplace.
- Another broad visual redesign during the four-day content and reliability push; typography and palette stay stable while mobile defects are fixed.
- Rewriting the technology stack without a demonstrated need.


## 10. Deliberately deferred features

The following features are not part of the current student-facing release:
- AI Study Mentor and external AI chat.
- Weekly/monthly report dashboards that repeat the Progress page.
- Additional insight panels that repeat the same coverage and activity metrics.

These can be reconsidered only when real student use demonstrates a clear learning benefit. The product's core loop takes priority: Today → Plan → Learn → Practice → Revise → Progress → repeat.


## 11. Daily streak: gentle recognition

The Today page includes a private daily activity streak. A local calendar day qualifies when the signed-in student has at least one of:
- A completed focus session lasting at least 10 minutes.
- A submitted practice answer.
- A completed revision review.

The streak uses the student's saved timezone and the authenticated `get_study_streak_days` RPC. Opening the app or marking a planner task complete does not qualify. Current streak remains alive through the current day when yesterday was active; it is only considered interrupted after a full inactive day.

The calendar displays the latest 12 weeks. Current streak, best streak and active-day total are labelled as rolling 12-month statistics because the RPC returns the last 365 days. Milestones at 3, 7, 14, 30, 50 and 100 consecutive active days unlock digital badges and appreciative messages. These are in-app recognition only, not physical gifts or exam-performance claims.

A missed day never deletes an earned milestone or personal-best record. Copy is intentionally encouraging and non-punitive; no leaderboards, streak freezes, guilt prompts, push notifications or extra reward for longer study hours.
