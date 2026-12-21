# Gate Companion — V2 Product Blueprint

**Status:** Draft for owner review  
**Baseline:** V1 on `feature/student-onboarding`  
**Planning branch:** `v2/product-blueprint`  
**Last updated:** 2026-12-21

## 1. Product vision

Gate Companion is a practical academic preparation companion for undergraduate students preparing for GATE. It helps a student understand their current preparation position, choose a useful next action, connect college learning with exam preparation, and make steady progress through learning, practice, and revision.

It is not a coaching platform, a content marketplace, a social network, or a generic productivity dashboard.

**Core promise:** Know where you are. Know what to do next. Make meaningful progress.

The product should help students spend more time learning and less time planning how to learn.

## 2. The problem

Undergraduate students often have a syllabus, lectures, notes, books, and online resources but still struggle to answer:
- What should I study next?
- How does this college subject relate to GATE?
- What have I actually covered, and what can I solve?
- What should I revise now?
- How can I make progress when college workload and available time change?

Gate Companion reduces planning friction and provides a trustworthy structure around these decisions.

## 3. Initial audience and scope

### Primary audience
Undergraduate Computer Science and Engineering students who want to prepare for GATE alongside their college studies.

### Initial validation cohort
Prioritise first- and second-year CSE students for early validation because gradual preparation and college/GATE coordination are central to the product hypothesis. The architecture should not prevent later-year students from using it.

### Personalisation dimensions
The product may use academic stage, current semester, courses, target exam year, available study time, topic history, assessment evidence, and upcoming academic commitments. Collect information progressively; do not require a long questionnaire before the student receives value.

Do not assume that a future GATE syllabus or eligibility rule is confirmed before the official authority publishes it. Syllabus and exam information must be versioned and sourced.

## 4. Core product loop

1. **Understand context:** Know the student's academic stage, goals, time, and current learning state.
2. **Recommend:** Suggest a small, achievable next action and explain why it is relevant.
3. **Act:** Let the student study, practise, revise, or complete an academic task.
4. **Capture evidence:** Record what the student did and, separately, what they demonstrated.
5. **Adapt:** Update the next recommendation without creating an impossible backlog.

The Today experience is the primary entry point. The student should be able to identify a useful next action quickly and leave the product to study offline.

## 5. Learning and progress model

Do not represent all learning progress with one status or percentage. Keep these dimensions conceptually separate:

- **Coverage:** Student-reported state of whether a topic is not started, in progress, or studied.
- **Study activity:** A record of a learning session or task, including its planned and actual completion where available.
- **Understanding evidence:** Results from a checkpoint or assessment, with question-level outcomes where possible.
- **Practice evidence:** Attempts, question types, correctness, and optionally student-reported difficulty.
- **Retention and revision:** Review history, due dates, and outcomes over time.

A completed task does not automatically complete a topic. A topic marked studied does not automatically mean mastered. A short checkpoint is evidence, not a guarantee of exam readiness. Avoid presenting false precision as a mastery score.

## 6. Daily guidance

The Today experience should:
- Present one clear primary recommendation and a small number of secondary actions.
- Explain why each recommendation is shown.
- Show an honest time estimate and a useful starting resource or instruction.
- Respect available time and student-pinned commitments.
- Allow accept, shorten, swap, defer, skip, and reschedule actions.
- Support partial completion without losing work.
- Recover gracefully after missed days; do not stack every missed task into a punitive backlog.
- Preserve manually edited tasks when recommendations are regenerated.
- Avoid generating duplicate tasks when the same plan is requested repeatedly.

Recommendations should initially be deterministic, inspectable, and testable. AI is not required to decide the student's schedule.

## 7. Academic integration

Semester-to-GATE mapping is a promising differentiator, but its value must be validated with a small real course mapping before building a broad mapping system.

A mapping should distinguish:
- Direct overlap.
- Partial overlap or different depth.
- GATE-specific material not covered in the course.
- College material that is not currently relevant to the selected GATE syllabus.

Map learning outcomes and concepts, not just similar chapter titles. Completing a college unit must not automatically imply GATE understanding or mastery.

The student-facing syllabus should remain simple (Paper → Subject → Topic). Richer concepts, prerequisites, and mappings may exist behind the interface where justified.

## 8. Learning resources and academic content

Use a hybrid strategy:
- Curated external resources where they are reliable and add value.
- Gate Companion-authored explanations, examples, and checkpoints where a consistent guided experience is needed.

Keep content types distinct:
- Official previous-year questions.
- Original practice questions.
- Active-recall prompts and self-study activities.

For each published question, retain source, year/paper/question identifier where applicable, question type, marks, topic mapping, official answer reference, verification status, and explanation review status. AI may help draft content but cannot mark it verified or publish it without human review. Respect source terms and copyright; do not reproduce material without permission or a valid basis.

## 9. Revision

Revision should be based on review history and due dates, not merely on a topic being marked complete. Begin with a simple, explainable schedule. Allow review outcomes to influence the next interval when reliable evidence exists. Students must be able to snooze, complete, or remove a review without losing the history needed for future decisions.

## 10. Experience principles

- Calm, clear, focused, and comfortable for longer study sessions.
- Mobile-first and fully usable on desktop.
- One obvious primary action on Today; secondary tools remain accessible.
- Clear empty, loading, saving, success, and failure states.
- Accessible contrast, keyboard operation, readable typography, and reduced-motion support.
- Visual design supports learning; it must not conceal important information or create pressure.

Visual direction remains open until reviewed through comparable real user journeys.

## 11. Trust, privacy, and reliability

- Student-owned records must be isolated by database-enforced access policies.
- Never expose service-role or privileged keys in client code.
- Treat academic content and student progress as separate trust domains.
- Preserve user edits and history.
- Make saves and failures visible; do not silently lose work.
- Version syllabus and mapping content.
- Use tested, reversible database migrations.
- Provide a clear path to export or delete student data as the product matures.
- Do not infer mastery from time spent in the app.

## 12. Success measures

Primary outcome: **meaningful weekly learning progress**, not time spent in the app.

Supporting measures:
- Student can identify and start an appropriate next action.
- Planned actions completed or consciously adjusted.
- Learning checkpoints attempted and performance over repeated attempts.
- Revisions completed when due.
- Student can recover after a missed period.
- Student-reported clarity and usefulness.
- Data-save reliability and absence of cross-account data exposure.

Validate with observed tasks and feedback from a small cohort. Do not treat early pilot metrics as statistically conclusive.

## 13. Explicit non-goals for V2

- Social feed, public profiles, leaderboards, or competitive ranking.
- Generic AI chatbot as the main product.
- Unverified AI-generated PYQs or answer explanations.
- Full video-hosting platform or resource marketplace.
- Predicted GATE rank or unsupported readiness claims.
- Complex gamification or punitive streaks.
- Full mock-test platform unless later evidence makes it essential.
- Technology-stack rewrite without a demonstrated need.

## 14. Product decision principles

When deciding whether to build something, ask:
1. Does it solve a real student problem?
2. Does it improve the learning loop or reduce friction?
3. Can we verify that it works?
4. Is the information trustworthy?
5. Can the existing product support it without unnecessary complexity?
6. Can the student understand and control what happens?

If the answer is unclear, validate before implementing.
