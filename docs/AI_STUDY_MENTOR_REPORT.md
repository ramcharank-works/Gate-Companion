# Gate Companion — AI Study Mentor Implementation & Quality Report

**Working branch:** `v2/reliability-pass`  
**Scope:** all three AI-guidance phases in one integrated implementation  
**Status:** application code and migration prepared; provider activation and live end-to-end validation remain gated on environment configuration and migration application.

## Executive summary

The mentor is not a generic chatbot. It combines three separate capabilities:

1. **Concept tutor:** an authenticated, server-side AI explanation service with a GATE CS teaching prompt, short conversation context, no chat-history persistence, bounded input/output, and a free-tier model default.
2. **Learning diagnosis:** deterministic analysis of recent saved checked-question attempts and due revisions. It requires a minimum evidence sample before showing a weak-topic signal and keeps self-reported coverage separate from checked performance.
3. **Adaptive next steps:** deterministic, explainable prioritisation of due revision, repeated difficulty, active learning and new coverage. It respects the student's configured daily minutes, avoids duplicating active same-day topic tasks, and only writes a task after the student explicitly selects “Add to plan”.

## What was implemented

### Phase 1 — AI concept tutor
- New Mentor workspace destination with “Teach me”, “Analyse my progress” and “Plan my study” modes.
- Guided prompts for first-principles explanations, worked examples and misconception checks.
- Vercel Edge API route at `/api/mentor`; model credentials stay server-side.
- Supabase Auth token verification before inference.
- Cross-origin request rejection when an Origin header is present.
- Strict message-role/length/count validation; no client-supplied system messages.
- Model output capped at 700 tokens; conversation context limited to eight messages.
- AI model selection is intentionally unset. The free NVIDIA trial model was rejected for student production use because its provider may retain prompts and outputs for product improvement and its listing warns against production use. An OpenAI model must be selected explicitly after cost, data handling and guardian-consent review.
- No student chat transcript is written to Supabase.
- AI answers are explicitly labelled as non-official and fallible.

### Phase 2 — evidence-based learning diagnosis
- Uses up to 200 recent saved question attempts already loaded for the signed-in student, deduplicating repeated attempts by question and keeping the latest answer.
- Weak-topic signal requires at least three checked answers, at least two incorrect answers, and accuracy below 60%.
- Shows exact numerator/denominator and observed accuracy; no unsupported mastery, rank, or readiness score.
- Due revisions are identified from the student's timezone-aware due dates.
- Student-reported syllabus status remains separate from checked-answer evidence.
- Topics outside the active syllabus are ignored.

### Phase 3 — adaptive next steps
- Priority order: due revision → repeated practice difficulty → continue a topic marked learning → start new coverage → retrieval check on topics marked studied.
- Existing same-day tasks prevent duplicate topic recommendations. Pending work and completed actual minutes reduce the remaining daily study budget; in-progress/paused work uses estimated remaining minutes. Reviewed prerequisite relationships can elevate unfinished foundations.
- Generates at most three proposed actions.
- Total proposed time never exceeds the student's configured daily budget (capped at 600 minutes for safety).
- Leaves unallocated time rather than filling every minute.
- Proposed actions are not saved automatically. The student explicitly chooses “Add to plan”; the existing task lifecycle and planner remain the source of truth.

## Security and privacy design
- No service-role key is used by the new route.
- The route verifies the bearer token with Supabase Auth and calls the quota RPC with the same student token; Row Level Security and `auth.uid()` scope the quota counter.
- The quota and guardian-consent tables have RLS enabled and no direct browser-role table privileges.
- The quota RPC is security-definer, has a fixed search path, checks `auth.uid()`, and allows at most 12 requests per account per UTC day.
- A separate security-definer RPC checks for a verified guardian-consent record for the signed-in student. No consent records or verification flow are created by this implementation; the AI route stays blocked until a trusted guardian-verification process exists.
- Only aggregate usage counters are stored. No prompts, answers, chat history or AI-generated learning profile are persisted.
- The AI route only returns text; it cannot mutate syllabus, topic progress, question attempts, revision records or study plans.
- No student profile, syllabus progress, practice attempts, revision history or planner data is sent to the AI provider. Only short conversation text is sent after activation and consent checks.
- Email and phone-number patterns are rejected before sending; the interface also warns students not to include private information.
- The user can continue using all non-AI learning tools when AI is unavailable.

## Model and cost policy
- No AI model is configured by default. The server accepts only an explicitly selected `openai/*` model after review.
- The free NVIDIA trial model was rejected because its provider may retain prompts and responses for product improvement and its model page warns against production use. The Vercel deployment authenticates with project OIDC; local non-Vercel development requires a server-only gateway key.
- Vercel AI Gateway documentation currently describes a free-credit tier and lower per-model rate limits; non-free models require paid credits. The app does not silently switch to a paid model.
- Model changes require an explicit server environment setting; no premium fallback is configured.
- The account quota is a second application-level guard, not a substitute for a Vercel Gateway project budget.
- Never put `AI_GATEWAY_API_KEY` in a `VITE_*` variable or browser code.

## Required environment configuration
AI is deliberately disabled in Preview and Production. Do not set the enable flags until a real guardian-verification flow, privacy notice and provider review are complete. When those gates are satisfied, set these as Vercel project environment variables:
- `SUPABASE_URL`: existing Supabase project URL.
- `SUPABASE_ANON_KEY`: existing public anon/publishable key (not service role).
- `AI_MENTOR_MODEL`: required, explicit `openai/*` model selection after pricing and provider data controls are reviewed.
- `AI_MENTOR_ENABLED=true` and `AI_MENTOR_GUARDIAN_CONSENT_READY=true`: must remain false until the full consent workflow is implemented and verified.

On Vercel, the route uses the platform-provided `x-vercel-oidc-token` header to authenticate with AI Gateway, so a long-lived gateway API key is not required. For local development outside Vercel, set `AI_GATEWAY_API_KEY` as a server-only secret. The existing frontend still uses `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`; the server Supabase variables are separate runtime settings populated with the same public project URL/anon key.

## Database migration
Prepared:
`supabase/migrations/20261228190000_ai_mentor_usage_quota.sql`

Read-only verification:
`supabase/tests/ai_mentor_usage_quota.sql`

The migration is not applied to the live Supabase project. The API intentionally returns a setup-required response until the quota RPC exists. This prevents an unmetered AI endpoint from becoming active accidentally.

## Automated checks added
Eight domain tests cover:
- minimum sample size for weak-topic signals;
- not labelling tiny samples as weakness;
- revision priority;
- no duplicate same-day task recommendation;
- daily budget bounds;
- future revision exclusion;
- no mastery inference from completed status;
- ignoring orphan attempts outside the active syllabus.

## Resource discovery and grounding boundary

The server performs a best-effort lookup of up to eight published learning-resource rows for topic names matching the current question, with the student's recommended topics as fallback. The UI displays the source title/provider and marks supplementary material clearly. The model sees only the metadata (title, description, provider and coverage scope), not the linked course transcript or lecture content. Therefore it must not claim it consulted those full resources. Full-document RAG is intentionally not claimed or implemented; it would require a reviewed content corpus, extraction/licensing checks, chunk provenance and retrieval evaluation.

## Resource discovery and grounding boundary

The server performs a best-effort lookup of up to eight published learning-resource rows for topic names matching the current question, with the student's recommended topics as fallback. The UI displays the source title/provider and marks supplementary material clearly. The model sees only the metadata (title, description, provider and coverage scope), not the linked course transcript or lecture content. Therefore it must not claim it consulted those full resources. Full-document RAG is intentionally not claimed or implemented; it would require a reviewed content corpus, extraction/licensing checks, chunk provenance and retrieval evaluation.

## Remaining activation and validation gates
These are external configuration or live integration gates, not hidden completed work:
1. Apply the quota and consent-schema migration to a dedicated non-production Supabase environment after review.
2. Implement and independently verify the parent/guardian permission flow; create consent records only through a trusted server-side verification process.
3. Review OpenAI API terms, data controls, age-appropriate safeguards, privacy notice and applicable Indian child-protection/privacy requirements.
4. Choose an explicitly priced OpenAI model and configure a spend budget; do not use free trial models that retain prompts for model improvement.
5. Set the two server activation flags only after steps 1–4 are complete.
6. Verify invalid/expired auth, consent denial, quota exhaustion, rate-limit responses and provider failure in Preview.
7. Verify that no student progress data or chat transcript is persisted and that one account cannot consume another account's quota.
8. Run authenticated browser journeys on phone and desktop, including the existing planner/task flows.
9. Review generated explanations against human-checked GATE CS reference material before broad student release.

## Release decision

**Not production-ready yet.** The tutor UI and server route are present but deliberately locked. AI cannot respond until the consent schema, a real guardian-verification workflow, provider privacy review and explicit server activation are completed. The diagnosis and adaptive planner work locally without AI. No production deployment, production configuration change, live database migration, or student-record mutation is performed by this implementation pass.
