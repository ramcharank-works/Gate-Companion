# Gate Companion — V2 Requirements

**Status:** Draft for owner review  
**Related:** [Product Blueprint](PRODUCT_BLUEPRINT.md)  
**Last updated:** 2026-12-21

This document describes intended behaviour, not an implementation authorisation. Detailed technical design and database changes belong to the technical architecture phase.

## Priority definitions

- **P0 — Foundation:** Required for a coherent and trustworthy product.
- **P1 — Core experience:** Required for a useful daily preparation workflow.
- **P2 — Validate first:** Promising capabilities that need a small pilot.
- **Later:** Not part of the initial V2 commitment.

## P0 — Product and learning foundation

### GC-001: Separate learning dimensions
The system must distinguish student-reported topic coverage, study activity, assessment evidence, practice attempts, and revision history.

Acceptance criteria:
- Completing a planner task does not automatically mark a topic complete.
- Changing topic coverage does not fabricate an assessment attempt.
- Assessment results remain traceable to the attempt and questions used.
- The interface labels self-reported progress and assessed evidence honestly.

### GC-002: Reliable persistence
Student actions that change data must provide clear saving, success, and error feedback.

Acceptance criteria:
- Saved changes survive refresh and a new session.
- Failed writes do not appear as successfully saved.
- Repeated actions do not create unintended duplicates.
- Student A cannot read or modify Student B's private records.

### GC-003: Versioned academic content
Published syllabus content must be associated with a paper and version/year and retain its source and review state.

Acceptance criteria:
- The student sees which syllabus version is active.
- Draft or unreviewed content is not presented as official published content.
- A future syllabus version can be added without silently rewriting historical progress.

### GC-004: Progressive onboarding
Collect only the information required to create a useful initial experience, then request further context when it becomes relevant.

Acceptance criteria:
- A student can reach a useful starting point without completing an excessive questionnaire.
- Required and optional information are clearly distinguished.
- Students can review and update their preferences.

## P1 — Daily preparation experience

### GC-101: Today dashboard
The dashboard must show a clear primary next action, estimated duration, reason, and starting instruction/resource.

Acceptance criteria:
- A student can identify the primary action without navigating several sections.
- The recommendation has an understandable explanation.
- Empty, loading, and error states are clear.
- Secondary access to syllabus, planner, revision, and progress remains available.

### GC-102: Explainable daily recommendations
Recommendations must respect available time, due revisions, active learning, prerequisites when defined, student commitments, and relevant academic context.

Acceptance criteria:
- The system explains why an item was recommended.
- Students can accept, shorten, swap, defer, or skip recommendations.
- The engine does not silently override manually pinned commitments.
- The same generation request does not create duplicate tasks.
- Regeneration preserves user edits and completed work.
- If no suitable task fits, the system explains the constraint rather than inventing an unrealistic plan.

### GC-103: Flexible task lifecycle
Students must be able to complete, partially complete, reschedule, pause, cancel, and resume appropriate study work.

Acceptance criteria:
- Partial completion can be recorded without falsely marking the full task complete.
- Missed tasks do not accumulate indefinitely as an unmanageable backlog.
- Rescheduling preserves task identity and relevant history.
- Completion records do not imply topic mastery.

### GC-104: Checkpoints and practice evidence
Provide small, clearly labelled checks that help students identify gaps.

Acceptance criteria:
- Checkpoints are labelled as quick checks, not definitive mastery tests.
- Question type and source are visible.
- Results are stored as attempts, not silently converted into topic completion.
- Feedback points to a concept or next action where possible.
- Official PYQs are distinguishable from original practice and self-study prompts.

### GC-105: Revision workflow
Revision recommendations must be based on recorded review history and due dates.

Acceptance criteria:
- Students can see what is due and why.
- Review completion records an event and schedules the next review according to the approved rule.
- Students can snooze or remove an item without corrupting historical records.
- Revision does not create a punitive backlog after inactivity.

## P2 — Academic differentiation (pilot before broad implementation)

### GC-201: Semester-to-GATE mapping
Pilot a small set of real university course outcomes mapped to relevant GATE topics.

Acceptance criteria:
- Each mapping has a reviewed source and an explicit relationship type (direct, partial/depth difference, or GATE-specific gap).
- Mapping is useful for deciding what to study or practise next.
- Completing a college course unit does not automatically mark a GATE topic mastered.
- Students can understand what is covered and what remains.

### GC-202: Prerequisite relationships
Add prerequisite guidance only where the academic relationship is reviewed and materially improves sequencing.

Acceptance criteria:
- A prerequisite can explain why a topic is recommended or deferred.
- The system does not create hard blocks for every suggested relationship.
- Students can still access the syllabus and study ahead.

### GC-203: Curated learning resources
Provide a reliable starting resource or instruction for recommended learning actions.

Acceptance criteria:
- Resource links have a source and are checked before publication.
- Broken or unavailable resources can be reported and replaced.
- Resource recommendations do not imply endorsement beyond what has been reviewed.

## Later — Explicitly deferred

- Private co-study sessions.
- Advanced reminders and notification scheduling.
- Full mock-test simulator.
- Large-scale PYQ bank.
- Advanced analytics and readiness predictions.
- AI-assisted explanations/content drafting.
- Social, competitive, or marketplace features.

## Cross-cutting acceptance criteria

Every feature must:
- Work on supported mobile and desktop layouts.
- Have loading, empty, success, and error states appropriate to the action.
- Preserve data across refresh and re-login.
- Respect authentication and database access controls.
- Avoid silent data loss and duplicate writes.
- Be testable with documented acceptance scenarios.
- Include content provenance where academic claims or questions are displayed.

## Release gate

A feature is not complete merely because its screen renders. It is complete when its intended behaviour, persistence, error handling, permissions, and acceptance scenarios have been tested and reviewed.
