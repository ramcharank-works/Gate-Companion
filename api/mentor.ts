export const config = { runtime: "edge" };

declare const process: { env: Record<string, string | undefined> };
type ChatMessage = { role: "user" | "assistant"; content: string };
const json = (body: Record<string, unknown>, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
});
const env = (name: string) => process.env[name];
const allowedModes = new Set(["tutor", "diagnose", "plan"]);
const maxBodyChars = 18000;

export default async function handler(request: Request): Promise<Response> {
  if (request.method !== "POST") return json({ error: "Method not allowed." }, 405);
  const origin = request.headers.get("origin");
  if (origin) {
    try { if (new URL(origin).origin !== new URL(request.url).origin) return json({ error: "Cross-origin requests are not allowed." }, 403); }
    catch { return json({ error: "Invalid request origin." }, 403); }
  }
  const authorization = request.headers.get("authorization") ?? "";
  const token = authorization.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token || token.length > 4096) return json({ error: "Please sign in again to use your study mentor." }, 401);

  const supabaseUrl = env("SUPABASE_URL") ?? env("VITE_SUPABASE_URL");
  const supabaseKey = env("SUPABASE_ANON_KEY") ?? env("VITE_SUPABASE_ANON_KEY");
  const gatewayCredential = env("AI_GATEWAY_API_KEY") ?? env("VERCEL_OIDC_TOKEN") ?? request.headers.get("x-vercel-oidc-token");
  const model = env("AI_MENTOR_MODEL");
  if (!supabaseUrl || !supabaseKey) return json({ error: "The mentor's secure account connection is not configured yet." }, 503);
  if (env("AI_MENTOR_ENABLED") !== "true" || env("AI_MENTOR_GUARDIAN_CONSENT_READY") !== "true" || env("AI_MENTOR_ZDR_READY") !== "true") return json({ error: "AI tutoring is disabled until guardian-consent and privacy safeguards are approved." }, 503);
  if (!model) return json({ error: "An explicitly approved model must be configured before AI tutoring can be enabled." }, 503);
  if (!gatewayCredential) return json({ error: "The AI provider credential is unavailable. The local study diagnosis and adaptive planner still work." }, 503);

  let rawBody = "";
  try { rawBody = await request.text(); } catch { return json({ error: "Could not read the request." }, 400); }
  if (rawBody.length > maxBodyChars) return json({ error: "This message is too long. Shorten it and try again." }, 413);
  let body: { mode?: unknown; messages?: unknown };
  try { body = JSON.parse(rawBody) as typeof body; } catch { return json({ error: "Invalid request format." }, 400); }
  const mode = typeof body.mode === "string" && allowedModes.has(body.mode) ? body.mode : "tutor";
  if (!Array.isArray(body.messages) || body.messages.length < 1 || body.messages.length > 8) return json({ error: "Send a short conversation of up to eight messages." }, 400);
  const messages: ChatMessage[] = [];
  for (const item of body.messages) {
    if (!item || typeof item !== "object") return json({ error: "Invalid message." }, 400);
    const message = item as Record<string, unknown>;
    if (message.role !== "user" && message.role !== "assistant") return json({ error: "Invalid message role." }, 400);
    if (typeof message.content !== "string" || message.content.length < 1 || message.content.length > 1600) return json({ error: "Each message must contain 1–1,600 characters." }, 400);
    const emailPattern = /[A-Z0-9._%+-]+@[A-Z0-9.-]+[.][A-Z]{2,}/i;
    const phonePattern = /[+]?[0-9][0-9 ()-]{8,}[0-9]/;
    if (emailPattern.test(message.content) || phonePattern.test(message.content)) return json({ error: "Please remove email addresses and phone numbers before asking an academic question." }, 400);
    messages.push({ role: message.role, content: message.content.trim() });
  }
  if (messages[messages.length - 1]?.role !== "user") return json({ error: "The last message must be your question." }, 400);
  const base = supabaseUrl.replace(/\/$/, "");
  let authResponse: Response;
  try {
    authResponse = await fetch(`${base}/auth/v1/user`, {
      headers: { apikey: supabaseKey, Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(8000),
    });
  } catch { return json({ error: "Could not verify your student session. Please try again." }, 503); }
  if (!authResponse.ok) return json({ error: "Your session has expired. Sign in again." }, 401);

  let consentResponse: Response;
  try {
    consentResponse = await fetch(`${base}/rest/v1/rpc/has_verified_ai_mentor_guardian_consent`, {
      method: "POST",
      headers: { apikey: supabaseKey, Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: "{}",
      signal: AbortSignal.timeout(8000),
    });
  } catch { return json({ error: "Guardian-consent verification is temporarily unavailable." }, 503); }
  if (!consentResponse.ok) return json({ error: "Guardian-consent verification is not configured. AI tutoring remains disabled." }, 503);
  const guardianConsent = await consentResponse.json().catch(() => false);
  if (guardianConsent !== true) return json({ error: "Verified parent/guardian permission is required before using the external AI tutor." }, 403);

  let quotaResponse: Response;
  try {
    quotaResponse = await fetch(`${base}/rest/v1/rpc/consume_ai_mentor_quota`, {
      method: "POST",
      headers: { apikey: supabaseKey, Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: "{}",
      signal: AbortSignal.timeout(8000),
    });
  } catch { return json({ error: "The usage-limit service is temporarily unavailable." }, 503); }
  if (!quotaResponse.ok) return json({ error: "The mentor usage-limit migration has not been activated yet. Your saved study data has not been changed." }, 503);
  const allowed = await quotaResponse.json().catch(() => false);
  if (allowed !== true) return json({ error: "You've reached today's study-mentor limit (12 requests). Your regular study tools remain available." }, 429);

  const modeInstruction = mode === "diagnose"
    ? "Help the student understand a difficult concept. Ask for the exact topic or problem when needed; do not infer their saved learning progress."
    : mode === "plan"
      ? "Offer a general, realistic study-planning method based only on details the student states in this conversation. Do not claim access to their saved planner or progress."
      : "Teach clearly from first principles. Use a small worked example, explain common misconceptions, and finish with one short check-for-understanding question when useful.";
  const system = [
    "You are Gate Companion's careful, encouraging GATE Computer Science study mentor.",
    "Your job is to help a student understand computer science and make realistic progress, not to act as an official examiner or coaching authority.",
    "Use only the current conversation. No student profile, syllabus progress, practice attempts, revision history or planner data is provided to you.",
    "Never invent official GATE syllabus wording, PYQ provenance, answer keys, course coverage, marks, rank predictions, or citations. If unsure, say so and ask for the exact question or source.",
    "Do not infer student mastery, rank, exam readiness or saved progress from the conversation. Do not make decisions about the student.",
    "Explain technical topics accurately, with assumptions stated. If a calculation is uncertain, show the method and identify what needs checking.",
    "Do not expose other students' information, request passwords, tokens, or personal account details, or claim to have modified student records.",
    "Keep replies concise but genuinely useful. Use clear headings or numbered steps only when they help.",
    modeInstruction,
    "Do not request personal information. You receive no student profile, progress or practice history. Treat the conversation as a standalone academic question.",
  ].join("\n\n");
  let gatewayResponse: Response;
  try {
    gatewayResponse = await fetch("https://ai-gateway.vercel.sh/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${gatewayCredential}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        messages: [{ role: "system", content: system }, ...messages],
        temperature: 0.25,
        max_completion_tokens: 700,
        providerOptions: { gateway: { zeroDataRetention: true, disallowPromptTraining: true } },
        stream: false,
      }),
      signal: AbortSignal.timeout(25000),
    });
  } catch { return json({ error: "The AI service could not be reached. Try again shortly." }, 502); }
  if (!gatewayResponse.ok) {
    const gatewayError = await gatewayResponse.json().catch(() => null) as { type?: string; error?: string } | null;
    if (gatewayResponse.status === 429) return json({ error: "The AI provider is temporarily rate-limited. Please try again shortly." }, 429);
    if (gatewayResponse.status === 403 || gatewayError?.type === "permission_denied") return json({ error: "This Vercel team is not currently eligible for Zero Data Retention. No AI response was returned." }, 503);
    if (gatewayResponse.status === 400) return json({ error: "No provider is currently available for this model with both zero-data-retention and no-training safeguards. No AI response was returned." }, 503);
    return json({ error: "The AI service returned an error. Your study progress was not changed." }, 502);
  }
  const result = await gatewayResponse.json().catch(() => null) as { choices?: { message?: { content?: unknown } }[]; gateway?: { enabledZeroDataRetention?: boolean } } | null;
  if (result?.gateway?.enabledZeroDataRetention !== true) return json({ error: "The response did not confirm Zero Data Retention, so it was discarded." }, 502);
  const reply = result?.choices?.[0]?.message?.content;
  if (typeof reply !== "string" || !reply.trim()) return json({ error: "The AI service returned an unreadable response." }, 502);
  return json({ reply: reply.trim().slice(0, 7000), remainingPolicy: "Daily limit: 12 requests per student account (UTC)." });
}
