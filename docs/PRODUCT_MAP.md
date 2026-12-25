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
5. **Study a topic:** The study space provides a simple understand → apply → recall routine, reviewed resources, prerequisite guidance, and verified college-course connections when available.
6. **Record activity:** Focus sessions and task sessions record actual study activity separately from estimated task duration.
7. **Practise:** The Practice Centre serves only reviewed and published questions. Answer evaluation is performed through the protected database function; answer keys are not exposed to browser clients.
8. **Revise:** The Revision Centre records review quality and schedules the next review. Review history remains available.
9. **Learn from evidence:** Performance Insights keeps coverage, study activity, practice evidence, and revision history distinct. Evidence can inform future recommendations.
10. **Repeat:** The student returns to Today for the next useful action.

## 3. Feature map and ownership

| Product area | Owns | Connects to |
|---|---|---|
| Today | One primary next action and its explanation | Planner, study space, Practice Centre, Revision Centre |
| 7-day roadmap | A realistic weekly sequence | Study tasks, topic progress, due revisions, available time |
| Syllabus | Published paper → subject → topic structure | Study space, coverage, confidence, planner, practice, revision |
| Study space | Focused topic learning and session capture | Reviewed resources, prerequisites, course mapping, planner, progress |
| Study planner | Manual and generated tasks and task lifecycle | Today, roadmap, topic links, actual study sessions |
| Practice Centre | Reviewed topic-linked questions and checked attempts | Topic evidence, weak-topic signals, Today recommendations, insights |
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
- Published, version-labelled syllabus and student topic progress.
- Explainable daily recommendation.
- Seven-day plan and manual task planner.
- Task lifecycle and actual study-session recording.
- Topic study space and reviewed-resource/prerequisite/course-mapping display.
- Quality-based spaced revision and review history.
- Protected assessment-answer evaluation and topic-linked Practice Centre workflow.
- Performance Insights based on saved student activity.

Important content limitations:
- The assessment workflow exists, but questions must not be shown as available practice until a human reviewer verifies the question, answer, explanation, source, and topic mapping and publishes it.
- Multi-select answer evaluation treats selected options as an unordered set while preserving duplicate-value detection; answer keys remain in the private database schema.
- Resource links are source-labelled; continue checking their availability and relevance.
- College-course mappings must remain unpublished until supported by a current official curriculum source.
- A syllabus topic marked studied is not proof of mastery.
- The product does not claim predicted GATE rank or exam readiness.

## 6. Navigation model (structure only; visual design remains open)

Use these product destinations as the stable information architecture:
- **Today** — the default starting point and primary next action.
- **Plan** — seven-day roadmap and manual study planner.
- **Learn** — syllabus, topic study space, and learning support.
- **Practice** — reviewed question practice.
- **Revise** — due reviews and review history.
- **Progress** — coverage, activity, practice evidence, and revision insights.
- **Settings** — student profile and preparation preferences.

The current implementation may keep these as sections in one authenticated workspace. Do not introduce a routing framework or redesign visual styling merely to rename these destinations. Preserve the current visual direction until the product owner supplies UI feedback.

## 7. Delivery priorities

1. Make every existing destination discoverable and every cross-feature action land in the correct place.
2. Verify that the same topic/task/session/attempt is reflected consistently wherever it appears.
3. Close data reliability, error-state, authentication, and cross-account isolation gaps.
4. Test the complete student journey on a phone and desktop.
5. Refine visual design only after the owner reviews the product structure and supplies preferences.

## 8. Acceptance journey for the first serious student tester

A new student should be able to:
1. Create an account and complete setup without help.
2. Find a syllabus topic and open its study space.
3. Open a reviewed resource or understand why no resource is available.
4. Add a topic to the planner and revision queue.
5. Start a task and record an actual study session.
6. Find the task and session reflected in the right places.
7. Open practice and understand whether reviewed questions are available.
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
- New visual redesign before the product owner provides UI direction.
- Rewriting the technology stack without a demonstrated need.
