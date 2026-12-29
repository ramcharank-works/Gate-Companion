# Gate Companion — AI Mentor Guardian Consent & Privacy Specification

**Status:** Phase A technical foundation; external AI remains disabled.  
**Consent notice version:** `gate-mentor-v2`  
**Working branch:** `v2/reliability-pass`

## 1. Product boundary

The local Study Mentor (practice diagnosis, question evidence, revision prioritisation and adaptive planning) must work independently of external AI. The external concept tutor is optional and stays disabled until every release gate is verified.

The student must never be asked to supply a guardian's identity documents, government identifier, date of birth, email, phone number or verification code in the ChatGPT conversation or in an ordinary student-facing form.

## 2. What the external tutor would process

If separately enabled after approval, the tutor receives only the bounded conversation submitted to `POST /api/mentor`:

- Up to eight messages.
- Each message is limited to 1,600 characters.
- The request body is limited to 18,000 characters.
- The selected teaching mode is used to shape the system instruction.
- The student's saved profile, syllabus progress, practice attempts, revision history, planner and other account records are not sent.
- Gate Companion does not persist the prompt or transcript.

The route has basic email/phone pattern checks, but these are not a guarantee that every personal detail is detected. The interface must continue warning students not to include personal or private information.

Vercel AI Gateway documents that standard synchronous prompt/response content is deleted after completion while request metadata (for example model, provider, token usage, cost and duration) may remain for billing and observability. ZDR and disallow-prompt-training are separate filters. Provider ZDR is self-reported unless Audited ZDR is selected; model, tool, cache and provider-specific exclusions must still be checked. See [Vercel ZDR documentation](https://vercel.com/docs/ai-gateway/security-and-compliance/zdr) and [Disallow Prompt Training](https://vercel.com/docs/ai-gateway/security-and-compliance/disallow-prompt-training).

## 3. Consent notice content to show before any guardian action

The guardian must receive a standalone notice in clear language, separate from general product terms. The final notice must be reviewed by qualified counsel before release.

**Purpose:** allow the student to submit an academic question to an external AI model and receive an explanation for GATE Computer Science learning.

**Data sent:** only the text of the student's current bounded chat conversation and the selected tutoring mode. The AI tutor does not receive the student's saved learning history, profile, marks, practice attempts, revision schedule or planner.

**Recipients/processors:** Gate Companion's hosting/API infrastructure and the selected AI Gateway/model provider(s), with the final provider and applicable processing terms named or linked before consent. Provider routing must enforce both ZDR and no-prompt-training restrictions. The notice must explain that service metadata may be processed for security, billing and observability, and identify the metadata categories and retention policy.

**Storage:** Gate Companion does not save chat transcripts. The consent record stores the notice/consent version, verification method/provider, timestamp, and a SHA-256 hash of a verifier reference. It must not store identity documents, raw government identifiers, date of birth, guardian email/phone or raw verification tokens.

**Choice:** use of the external tutor is optional. Refusing or withdrawing consent must not disable local diagnosis, revision, practice or planning.

**Withdrawal:** a parent/guardian must have an equally accessible way to withdraw permission. Revocation must take effect before the next external AI request. The notice must name a working contact/channel for questions and rights requests.

## 4. Guardian verification requirements

An email address or a click on an email link proves control of an inbox; it does not by itself establish that the person is an adult parent/guardian. Do not label email-only verification as legally verified guardian consent.

The trusted backend may record consent only after an approved verification integration has:
1. Verified that the person is an adult using a method accepted by the applicable law and legal review.
2. Captured the person's explicit attestation that they are the student's parent/guardian.
3. Presented the current standalone notice and captured a separate affirmative consent action.
4. Returned a verifiable provider reference that the backend validates server-side.

The database stores only the verification method, provider label, timestamp and hash of the provider reference. Raw identity evidence stays with the verifier where possible and is not copied into Gate Companion.

Supported method labels in the database are deliberately generic:
- `verified_existing_account`
- `identity_age_check`
- `authorized_virtual_token`

The database RPC is not a verification provider. It trusts only a server-side service-role caller after that caller has validated the provider callback. No browser role can create or revoke consent.

## 5. India legal timing note — verify before release

The Digital Personal Data Protection Rules, 2025 were published in the Gazette on 13 November 2025. Rule 10 describes verifiable parental consent and reasonable diligence to verify that the parent is an identifiable adult. Rule 1(4) states that Rules 3, 5–16, 22 and 23 commence eighteen months after publication; Rule 10 is therefore scheduled to commence on **13 May 2027**. As of 29 December 2026, that scheduled commencement date has not yet arrived.

This is an engineering planning note, not legal advice or a conclusion that no other obligations apply today. The Act's commencement notifications, other applicable laws, provider age terms and any changes before release must be checked by qualified counsel. Do not assume an email-only workflow satisfies Rule 10.

Official source: [Gazette of India — Digital Personal Data Protection Rules, 2025](https://www.meity.gov.in/static/uploads/2025/11/53450e6e5dc0bfa85ebd78686cadad39.pdf).

## 6. Technical lifecycle

1. Student sees that external AI is optional and locked; local Mentor features remain available.
2. A guardian verification provider is selected only after legal, security, data-location, age and cost review.
3. The guardian is shown the standalone notice and verifies adult status through the approved provider.
4. The guardian separately attests to being the parent/guardian and affirmatively consents to the exact notice version.
5. A trusted server validates the provider callback and calls `record_ai_mentor_guardian_consent` using a server-only service-role credential.
6. Every AI request checks the signed-in student's consent through `has_verified_ai_mentor_guardian_consent` before consuming quota or contacting the model.
7. A trusted withdrawal/invalidity path calls `revoke_ai_mentor_guardian_consent`; the next request fails closed.
8. A notice-version or provider change requires renewed review and, where material, fresh consent.

## 7. Release gates

- [ ] Legal review of the notice, age scope, applicable commencement dates and verification method.
- [ ] Select and contract with a guardian/adult verification provider; no provider is selected yet.
- [ ] Implement server-side callback validation, replay protection, rate limits and abuse monitoring.
- [ ] Implement guardian-facing notice, consent and withdrawal screens.
- [ ] Test grant, duplicate grant, withdrawal, expired/invalid verifier evidence and cross-account isolation.
- [ ] Verify that service-role credentials exist only in server-side deployment secrets.
- [ ] Verify Vercel team eligibility and actual ZDR/no-training routing. Hobby/Pro-trial teams need purchased AI Gateway credits or an active Token Pass for ZDR; no purchase is authorised.
- [ ] Select a model/provider with suitable age terms and documented data handling.
- [ ] Run an authenticated Preview pilot and independent privacy/security review.

Until every applicable gate is complete, keep `AI_MENTOR_ENABLED=false`, `AI_MENTOR_GUARDIAN_CONSENT_READY=false`, `AI_MENTOR_ZDR_READY=false`, `VITE_AI_MENTOR_ENABLED=false`, and `AI_MENTOR_MODEL` empty.
