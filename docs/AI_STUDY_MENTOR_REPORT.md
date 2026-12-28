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
- Default model: `nvidia/nemotron-3.5-lightning-free`, selected from the live AI Gateway model catalogue at implementation time. It is configurable with `AI_MENTOR_MODEL`.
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
- The quota table has RLS enabled and no direct browser-role table privileges.
- The quota RPC is security-definer, has a fixed search path, checks `auth.uid()`, and allows at most 12 requests per account per UTC day.
- Only aggregate usage counters are stored. No prompts, answers, chat history or AI-generated learning profile are persisted.
- The AI route only returns text; it cannot mutate syllabus, topic progress, question attempts, revision records or study plans.
- The supplied learning snapshot is field-whitelisted, length-bounded and explicitly treated as untrusted context by the model prompt.
- Related resource lookup uses the student JWT and existing published-resource read policy; it uses no service-role key. Only HTTPS links from published rows are returned.
- The user can continue using all non-AI learning tools when AI is unavailable.

## Model and cost policy
- The default catalogue model is the zero-token-price free-tier NVIDIA Nemotron model, but provider availability and per-model rate limits can change. The Vercel deployment authenticates with project OIDC; local non-Vercel development requires a server-only gateway key.
- Vercel AI Gateway documentation currently describes a free-credit tier and lower per-model rate limits; non-free models require paid credits. The app does not silently switch to a paid model.
- Model changes require an explicit server environment setting; no premium fallback is configured.
- The account quota is a second application-level guard, not a substitute for a Vercel Gateway project budget.
- Never put `AI_GATEWAY_API_KEY` in a `VITE_*` variable or browser code.

## Required environment configuration
Set these as Vercel project environment variables for Preview first:
- `SUPABASE_URL`: existing Supabase project URL.
- `SUPABASE_ANON_KEY`: existing public anon/publishable key (not service role).
- `AI_MENTOR_MODEL`: optional; default is `nvidia/nemotron-3.5-lightning-free`.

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
1. Apply the quota migration to the intended Supabase environment after reviewing it.
2. Add server-only environment variables to Vercel Preview.
3. Confirm a free-tier AI Gateway request succeeds without switching to a paid model.
4. Verify invalid/expired auth, quota exhaustion, rate-limit responses and provider failure in Preview.
5. Verify that no chat text is persisted and that one account cannot consume another account's quota.
6. Run authenticated browser journeys on phone and desktop, including the existing planner/task flows.
7. Review generated explanations against human-checked GATE CS reference material before broad student release.

## Release decision

**Not production-ready yet.** The integrated code path is prepared for Preview, but AI cannot respond until the quota migration and server environment are configured. No production deployment, production configuration change, live database migration, or student-record mutation is performed by this implementation pass.
