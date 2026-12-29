# Gate Companion — AI Study Mentor Implementation & Quality Report

**Working branch:** `v2/reliability-pass`  
**Scope:** all three guidance phases integrated into the existing V2 product  
**Release status:** local diagnosis and adaptive planning are implemented; the external AI tutor is deliberately locked behind privacy, ZDR, and guardian-consent gates.

## Executive summary

Gate Companion now has a Mentor workspace that combines:

1. **Concept tutor:** a server-side AI route is prepared, but cannot run until all privacy and consent gates are satisfied.
2. **Learning diagnosis:** deterministic analysis of the student's own recent saved evidence, performed in the browser using data already loaded under the student's authenticated session.
3. **Adaptive next steps:** deterministic, explainable prioritisation that respects existing commitments, prerequisites, due revision and the student's daily time budget.

The AI model does not decide progress, mastery, exam readiness, or planner mutations. The student remains in control.

## Phase 1 — AI concept tutor (implemented, not activated)

- Mentor interface with teaching, question-review and general study-strategy modes.
- Server-side Vercel Edge endpoint; no provider key in browser code.
- Authenticated Supabase session validation.
- Cross-origin request rejection, strict message validation, bounded history and output.
- Basic email/phone pattern rejection and an explicit warning not to send personal details.
- The AI prompt receives only the conversation text. It receives no student profile, syllabus progress, question attempts, revision history or planner data.
- Chat messages are not stored in Supabase or Gate Companion.
- The route requests both Vercel AI Gateway **Zero Data Retention** and **Disallow Prompt Training**. It verifies the response metadata confirms ZDR; otherwise it discards the response. It fails closed if no eligible provider exists.
- The route requires a per-student verified guardian-consent record and three server-side activation flags. These are false in Preview and Production.

**Why it is locked:** this is a student-facing product and may serve users under 18. OpenAI's Services Agreement requires parent/guardian consent for minors. Vercel's AI Gateway ZDR and no-training filters are separate controls; ZDR eligibility on Hobby/Pro-trial requires purchased AI Gateway credits or Token Pass. No credits or paid upgrade were purchased. The guardian-verification workflow is not implemented. Enabling the chat before those conditions exist would be an avoidable privacy and compliance risk.

## Phase 2 — evidence-based learning diagnosis

- Uses up to 200 recent saved question attempts already loaded for the signed-in student.
- Deduplicates repeat attempts by question and keeps the latest answer.
- Weak-topic signal requires at least three unique checked questions, at least two incorrect, and accuracy below 60%.
- Shows the exact numerator, denominator and observed accuracy.
- Due revision uses scheduled revision records only; completed revision items are excluded.
- Self-reported syllabus status remains separate from assessed question evidence.
- Completed topics are not described as mastered; they can still receive a retrieval-check suggestion.
- Orphan attempts outside the active syllabus are ignored.

## Phase 3 — adaptive next steps

- Priority order: due revision → repeated practice difficulty → unfinished strong prerequisite → continue a topic marked learning → new coverage → retrieval check for topics marked studied.
- Existing same-day tasks prevent duplicate topic recommendations.
- Pending task estimates and completed actual minutes reduce available daily time; paused/in-progress work uses estimated remaining time.
- At most three suggestions are created, each capped at 60 minutes.
- Total suggestions never exceed the remaining daily budget.
- Unallocated time is left open rather than filling the calendar artificially.
- A recommendation is only saved when the student explicitly selects **Add to plan**; the existing planner remains the source of truth.

## Security and privacy

- No service-role key is used by the new route.
- Supabase Auth validates the bearer token; consent and quota RPCs receive that same user token.
- Usage and guardian-consent tables have RLS enabled and no direct browser-role privileges.
- The quota RPC allows at most 12 requests per account per UTC day.
- The guardian-consent RPC checks for a verified record belonging to the signed-in user. No consent records are created by this implementation; a trusted guardian-verification flow must exist before the flag can be enabled.
- No prompt, chat transcript, answer, or student learning profile is persisted by Gate Companion.
- No student progress data is sent to an AI provider.
- AI Gateway standard synchronous requests delete prompt/response content after completion and retain request metadata for billing/observability. Provider routing is constrained by both ZDR and no-training filters; provider-specific exceptions still need review.
- The route checks the response's ZDR confirmation and discards any response that does not confirm it.

## Model and cost policy

- No model is configured by default.
- A model must be selected explicitly after checking that at least one provider can serve it under both ZDR and no-training restrictions.
- No paid model fallback is configured.
- The account quota is an additional application guard, not a replacement for AI Gateway spend budgets.
- On Hobby or Pro-trial teams, Vercel documents that ZDR requires purchased AI Gateway credits or an active Token Pass; free credits alone do not qualify. No purchase was made.

## Required environment configuration

The feature is deliberately disabled in Preview and Production. These must remain false until the guardian-verification flow and ZDR eligibility are verified:

- `AI_MENTOR_ENABLED=false`
- `AI_MENTOR_GUARDIAN_CONSENT_READY=false`
- `AI_MENTOR_ZDR_READY=false`
- `VITE_AI_MENTOR_ENABLED=false`
- `AI_MENTOR_MODEL=` (empty until a model/provider is approved)

The server uses Vercel OIDC for AI Gateway authentication. Local development outside Vercel requires a server-only AI Gateway key. Supabase server variables use the public anon key only, never a service-role key.

## Database migration

Prepared but not applied:

`supabase/migrations/20261228190000_ai_mentor_usage_quota.sql`

Read-only verification:

`supabase/tests/ai_mentor_usage_quota.sql`

The migration adds an account-scoped usage counter and a private guardian-consent record/check. It is not applied to the live Supabase project. There is no guardian-consent verification flow yet.

## Automated checks

Latest verified CI run: **82/82 tests passed, 0 failed**. TypeScript project build and Vite production build passed. The Vercel Preview deployment for this branch reached **READY**: https://gate-companion-git-v2-reliability-pass-ramcharank-works.vercel.app/.

The mentor domain suite covers latest-answer deduplication, weak-topic thresholds, due-revision priority, completed-revision exclusion, duplicate-task avoidance, time-budget commitments, completed actual minutes, 60-minute session caps, prerequisite ordering, and syllabus orphan handling.

I could not complete an authenticated browser journey in this environment, so student onboarding/persistence, cross-account RLS isolation, and the guardian-consent workflow remain unverified. The Preview deployment being READY is a build/deployment result, not proof of those user journeys.

## Remaining release gates

1. Apply the additive migration to a dedicated non-production Supabase environment after review.
2. Implement a trusted parent/guardian permission process and only create consent records after verification.
3. Confirm the Vercel team's ZDR eligibility. On Hobby/Pro trial this requires purchased AI Gateway credits or Token Pass; any spend needs explicit approval.
4. Select a model with at least one provider eligible under both ZDR and no-training filters.
5. Run an authenticated Preview test and verify the response includes `gateway.enabledZeroDataRetention=true`; confirm no non-ZDR fallback is possible.
6. Verify consent denial, expired auth, quota exhaustion, provider failure and rate limits.
7. Complete authenticated mobile/desktop journeys and human review of AI explanations against trusted GATE CS material.

## Release decision

**Not production-ready yet.** Phase 2 and Phase 3 work locally. Phase 1 is implemented as a guarded route and UI, but remains unavailable until the guardian-consent workflow, ZDR eligibility and provider review are complete. No production deployment, live database migration, student-record mutation, paid credit purchase or production environment change was made.


## Phase A update — consent lifecycle foundation (29 December 2026)

The pending migration has been strengthened before any application to the live database:

- Legacy email/portal-labelled consent rows are invalidated; inbox access alone is not treated as proof of adult status or parenthood.
- An active consent check now requires the current consent and notice versions, verified-adult attestation, parent/guardian attestation, a recognised verification method/provider, a hashed verifier reference and no revocation.
- Consent grant and revocation are server-only RPCs restricted to the Supabase `service_role`; browser roles cannot write consent records.
- A minimal event trail records grant/revoke events and verifier-reference hashes, not guardian names, emails, phone numbers, dates of birth, identity documents or raw tokens.
- Revocation makes the next external AI request fail closed.
- Added a consent/privacy specification with the notice contents, data-flow boundary, verification contract, withdrawal lifecycle and release checklist.
- Added static automated checks for the default-off flags, route ordering and database permission boundaries.

**Important limitation:** this is the database and product-contract foundation, not a finished guardian verification service. No verifier provider, guardian-facing screens, callback integration or withdrawal UI has been selected or implemented. The service-role RPC must only be called after a trusted server has validated the provider's adult/guardian verification and separate consent action. The feature remains disabled.

### India timing and provider-policy clarification

The Gazette published the Digital Personal Data Protection Rules, 2025 on 13 November 2025. Rule 10 addresses verifiable parental consent and adult verification. Under Rule 1(4), Rules 3, 5–16, 22 and 23 commence eighteen months after publication, making Rule 10's scheduled commencement **13 May 2027**. This is a forward-looking engineering note, not legal advice; counsel must confirm all commencement notifications, other applicable obligations and provider terms before release.

Vercel's current documentation distinguishes self-reported ZDR from Audited ZDR. ZDR and no-prompt-training are separate filters; provider/model/tool/cache exceptions still need review. Hobby and Pro-trial teams need purchased AI Gateway credits or an active Token Pass for ZDR eligibility. No purchase or environment activation was made.

Reference: [India Gazette Rules 2025](https://www.meity.gov.in/static/uploads/2025/11/53450e6e5dc0bfa85ebd78686cadad39.pdf) · [Vercel ZDR](https://vercel.com/docs/ai-gateway/security-and-compliance/zdr) · [Vercel no-training filter](https://vercel.com/docs/ai-gateway/security-and-compliance/disallow-prompt-training).


### Phase A verification result — 29 December 2026

The consent-foundation regression suite and the existing product suite now pass together: **90/90 automated tests passed, 0 failed** on commit `e9bbfdab72a046794b40319bb854c6f163968be4`. TypeScript and the Vite production build completed successfully. Vercel Preview deployment reached **READY**:

https://gate-companion-git-v2-reliability-pass-ramcharank-works.vercel.app/

The authenticated guardian journey and live database execution of the pending migration are intentionally not claimed as verified. The migration remains unapplied; production remains unchanged.
