# Gate Companion V2 — Academic Content Pipeline

## Purpose

Keep academic guidance useful without presenting unchecked material as authoritative. A student should be able to distinguish official syllabus coverage, curated resources, original practice, and assessed evidence.

## Question lifecycle

`assessment_questions.review_status` uses:
- `draft`: authored or imported, not visible to students.
- `reviewed`: checked by a human reviewer; awaiting publication.
- `published`: available in student practice.
- `retired`: no longer served; historical attempts remain.

Only rows marked `published` are returned by the student-facing practice query.

### Required review before publication

1. Confirm the question maps to an active syllabus topic and the intended GATE paper.
2. Confirm the question is original, licensed for reuse, or linked to an official source without copying protected question text.
3. Independently solve it and verify the answer key.
4. Check every option, units, rounding, edge cases, and ambiguity.
5. Write an explanation that teaches the underlying concept, not only the answer.
6. Record the source type and source reference; never label original practice as an official PYQ.
7. Have a human reviewer approve the content before changing its status to `published`.
8. Increment the question version when the prompt, options, answer, or explanation changes.

AI-assisted drafting is allowed. AI output cannot approve or publish its own academic content.

## Answer-key security

- Student clients can read published prompts and options from `public.assessment_questions`.
- Answer keys and explanations are stored in `gc_private.assessment_question_keys`, a schema not exposed through the Data API.
- The authenticated RPC `public.evaluate_assessment_question` verifies ownership of an active attempt, checks that the question is published, records the response, and returns feedback.
- Anonymous users cannot execute the evaluation RPC.
- Never add answer keys to question JSON, public views, client bundles, or browser-readable tables.

## Resource lifecycle

A resource may be published only after checking:
- The URL resolves to the named provider or institution.
- The resource is appropriate for the topic and language shown.
- Its description does not claim more syllabus coverage than the course outline supports.
- The source label and source URL are retained.
- `last_checked_at` is updated when the link is checked.

A course can be attached to multiple topics only when the resource is genuinely relevant. If exact lecture coverage is uncertain, the description must say so.

## Prerequisite relationships

- Prerequisites are optional guidance, never hard blockers.
- Publish only source-supported relationships.
- Label relationships as `strong` or `recommended`.
- Show the source to the student and let them open the foundation topic.
- Do not infer a full dependency graph from topic names alone.

## College-to-GATE mapping

- Use an official, current institution curriculum or course outline.
- Record university, programme, course code/name, semester, unit, outcomes, and source.
- Map each course unit to a GATE topic as `direct`, `partial`, or `gate_only`.
- Publish only after a human checks the exact academic year and programme.
- Do not substitute an older regulation for a newer cohort without an explicit warning.
- If the current curriculum is unavailable, show that no verified mapping is published.

## Progress integrity

Keep these separate:
- Syllabus coverage: student-reported status.
- Confidence: student self-reflection, not an assessment score.
- Study activity: recorded sessions and actual minutes.
- Practice evidence: submitted question attempts and correctness.
- Retention: revision events and due dates.

A completed task, opened resource, or self-reported confidence must never be converted into a mastery claim.
