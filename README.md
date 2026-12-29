# Gate Companion

A mobile-first, focused preparation companion for GATE CSE aspirants.

## Product map

See [`docs/PRODUCT_MAP.md`](docs/PRODUCT_MAP.md) for the integrated student journey, [`docs/UI_DESIGN_DIRECTION.md`](docs/UI_DESIGN_DIRECTION.md) for the visual system, [`docs/FOUR_DAY_RELEASE_PLAN.md`](docs/FOUR_DAY_RELEASE_PLAN.md) for the release schedule, and [`docs/IMPLEMENTATION_AUDIT_AND_PLAN.md`](docs/IMPLEMENTATION_AUDIT_AND_PLAN.md) for verified code, database, content, and release findings. The initial visual system and page-based navigation are implemented on the development branch; production remains untouched.

## V2 product direction

**Know where you are. Know what to do next. Make meaningful progress.**

Gate Companion is designed to reduce planning fatigue and help students move through a realistic daily learning loop: choose a useful action, study, record what actually happened, practise, review, and adjust.

It is not a coaching marketplace, social feed, leaderboard, or generic AI chatbot.

## Current V2 development scope

Implemented foundation:
- Student sign-up, sign-in, password-reset request, session persistence, and sign-out.
- Progressive student setup with target exam year, paper, daily time budget, and saved-timezone-aware task dates, recommendations and revision scheduling.
- Published, version-labelled syllabus selection, separate from target exam year.
- Student-reported topic coverage and confidence, clearly distinguished from assessed evidence.
- Today recommendation with explainable next action and controls to accept, shorten, swap, defer, or skip.
- Seven-day planning that considers due revisions, existing commitments, topic continuity, and available time.
- Idempotent generated task keys and persisted recommendation reasons.
- Flexible task lifecycle: start, pause, resume, complete, reopen, cancel, and reschedule.
- Study-session recording, with actual minutes kept separate from estimated task duration.
- Quality-based spaced revision with append-only review history and atomic next-due scheduling.
- Topic-linked practice workflow that loads only reviewed questions, records attempts, evaluates answers without exposing answer keys, and records practice sessions.
- Data model for versioned assessment questions, private answer keys, assessment attempts, and question attempts.
- Data model for reviewed learning resources, prerequisites, and semester-to-GATE mapping.

Remaining implementation and validation:
- Human-reviewed question content. The assessment workflow and private answer-key evaluation are implemented, but no questions are published until a reviewer verifies their correctness and provenance.
- Continued quality checks on the curated learning resources and their topic-level relevance.
- A small, verified semester-to-GATE mapping pilot. The UI and schema are ready; no college mapping is published until an official current curriculum source is available.
- Full mobile and desktop journey testing, cross-account RLS isolation tests, and recovery scenarios.
- Final interface refinement after the owner supplies design references and student feedback.

## Technical stack

- React 19 + TypeScript
- Vite 6
- Supabase Auth + PostgreSQL + Row Level Security
- Vercel preview deployments

No privileged Supabase key is used in the browser. The frontend uses only the public client key.

## Development

Requirements: Node.js 20+ and npm.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Run domain tests and build:

```bash
npm run test
npm run build
```

The build runs the domain test suite, TypeScript project build, and Vite production build.

## Supabase environment

Set these in `.env.local` for local development:

```env
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

Use the project URL and publishable/anon client key only. Never place a service-role or secret key in browser code or a `VITE_*` variable.

## Database migrations

The initial schema and published GATE 2027 CS syllabus are defined in the numbered migrations:
- `001_initial_schema.sql`
- `002_row_level_security.sql`
- `003_auth_profile_trigger.sql`
- `004_gate_2027_cs_syllabus.sql`
- `005_restrict_rls_auto_enable_function.sql`

V2 additions are additive and preserve existing student rows:
- `20261222133358_v2_learning_system_core.sql`
- `20261222133622_v2_generation_key_unique.sql`
- `20261222133713_v2_record_study_session.sql`
- `20261222134244_v2_foreign_key_indexes.sql`
- `20261222134653_v2_reviewed_learning_resources.sql`
- `20261222134905_v2_expand_topic_resources.sql`
- `20261222230800_v2_protect_study_session_integrity.sql`
- `20261222233000_v2_lock_assessment_attempt_transitions.sql`
- `20261223063000_v2_validate_assessment_close_status.sql`
- `20261223090000_revoke_unneeded_public_table_privileges.sql`
- `20261223100000_v2_lock_question_answers_and_validate_rpc_inputs.sql`

These V2 migrations add study activity, assessment, revision history, resource, prerequisite, course-mapping, and idempotent planning support. Student clients can read their own study-session records, but can write them only through the authenticated, owner-checked recording function. Assessment attempts can be created by their owner and closed through a guarded RPC; direct updates that could reopen an attempt or rewrite its evidence are denied. Each question can be answered only once per attempt, and nullable RPC inputs are explicitly rejected where required. Invalid or null close states are rejected. Browser roles have no TRUNCATE, REFERENCES or TRIGGER privileges on existing public tables; this matters because RLS does not protect against TRUNCATE. The question answer key is stored in the non-exposed `gc_private` schema. Public API access to student-owned data is protected by RLS. All 45 current syllabus topics have at least one source-checked resource link; prerequisite relationships are source-labelled. No assessment questions or college-course mappings are published until human question review or an official curriculum source is available.

Do not rerun hosted migrations manually if they are already present in Supabase migration history. Check the project migration list first.

## Academic content integrity

See [`docs/CONTENT_PIPELINE.md`](docs/CONTENT_PIPELINE.md) for the human review, publication, provenance and answer-key security rules. The first student walkthrough is in [`docs/PILOT_TEST_PLAN.md`](docs/PILOT_TEST_PLAN.md).

- The active syllabus version is shown separately from the student's target exam year.
- Only published syllabus and reviewed/published learning content should be shown as official or verified.
- Official PYQs must be distinguishable from original practice.
- Question provenance and version are retained.
- A completed task or self-reported topic status is not proof of mastery.
- Assessment evidence, topic coverage, study activity, and revision history remain separate.

## Development branches

- `feature/student-onboarding` — preserved V1 baseline.
- `v2/product-blueprint` — approved product and technical planning documents.
- `v2/development` — active V2 implementation and preview.

GitHub Actions run #41 passed the domain tests, TypeScript project build, and Vite production build for the latest application-code commit `37b33f7`. Database checks confirmed that public tables have RLS enabled, student-owned policies are scoped by `auth.uid()`, study sessions are not directly writable, assessment attempts cannot be directly updated, browser roles have no TRUNCATE/REFERENCES/TRIGGER grants on existing public tables, and the private assessment answer-key schema is inaccessible to `anon` and `authenticated` clients. Full cross-account and browser journey validation remains pending.

Latest V2 preview for `v2/development`: https://gate-companion-git-v2-development-ramcharank-works.vercel.app (branch alias; follows the latest READY preview deployment). The V2 preview is not the production release.


## AI Study Mentor (Preview-gated)

The Mentor workspace combines a concept tutor, evidence-based learning diagnosis, and an adaptive next-step planner. The diagnosis and planner run deterministically from the student's existing saved data; AI tutoring is intentionally locked until guardian consent and provider privacy/ZDR safeguards are verified. The learning diagnosis and adaptive planner work locally without AI. The mentor never sends student progress to an AI provider. See [docs/AI_STUDY_MENTOR_REPORT.md](docs/AI_STUDY_MENTOR_REPORT.md) for the release gates.

The AI endpoint is server-side and requires the quota migration plus server-only Vercel variables. Chat transcripts are not persisted. Until configured, the diagnosis and adaptive plan remain usable without AI.
