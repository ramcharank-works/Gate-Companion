import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = path => readFile(new URL(path, import.meta.url), "utf8");

test("external AI remains disabled by default", async () => {
  const env = await read("../.env.example");
  assert.match(env, /AI_MENTOR_ENABLED=false/);
  assert.match(env, /AI_MENTOR_GUARDIAN_CONSENT_READY=false/);
  assert.match(env, /AI_MENTOR_ZDR_READY=false/);
  assert.match(env, /AI_MENTOR_MODEL=\n/);
});

test("mentor route fails closed unless server gates and per-student consent pass", async () => {
  const route = await read("../api/mentor.ts");
  assert.match(route, /AI_MENTOR_ENABLED.*!== "true"/);
  assert.match(route, /AI_MENTOR_GUARDIAN_CONSENT_READY.*!== "true"/);
  assert.match(route, /AI_MENTOR_ZDR_READY.*!== "true"/);
  assert.match(route, /has_verified_ai_mentor_guardian_consent/);
  assert.match(route, /guardianConsent !== true/);
  assert.ok(route.indexOf("guardianConsent !== true") < route.indexOf("consume_ai_mentor_quota"));
  assert.ok(route.indexOf("guardianConsent !== true") < route.indexOf("ai-gateway.vercel.sh"));
});

test("guardian consent can only be written or revoked by a trusted service-role caller", async () => {
  const sql = await read("../supabase/migrations/20261228190000_ai_mentor_usage_quota.sql");
  assert.match(sql, /coalesce\(auth\.jwt\(\)\s*->>\s*'role',\s*''\)\s*<>\s*'service_role'/);
  assert.match(sql, /record_ai_mentor_guardian_consent\([\s\S]*?grant execute on function public\.record_ai_mentor_guardian_consent[\s\S]*?to service_role/i);
  assert.match(sql, /revoke all on function public\.record_ai_mentor_guardian_consent[\s\S]*?from public, anon, authenticated/i);
  assert.match(sql, /grant execute on function public\.revoke_ai_mentor_guardian_consent[\s\S]*?to service_role/i);
  assert.match(sql, /revoke all on function public\.revoke_ai_mentor_guardian_consent[\s\S]*?from public, anon, authenticated/i);
});

test("active consent requires verified adult, parent attestation, current notice and verifier evidence", async () => {
  const sql = await read("../supabase/migrations/20261228190000_ai_mentor_usage_quota.sql");
  for (const fragment of [
    "c.consent_version = 'gate-mentor-v2'",
    "c.notice_version = 'gate-mentor-v2'",
    "c.verification_method in ('verified_existing_account', 'identity_age_check', 'authorized_virtual_token')",
    "c.verified_adult is true",
    "c.guardian_attested_parent is true",
    "c.verification_reference_hash ~ '^[a-f0-9]{64}$'",
    "c.revoked_at is null",
  ]) assert.ok(sql.includes(fragment), `Missing consent condition: ${fragment}`);
});

test("consent tables are inaccessible to browser and direct service-role access", async () => {
  const sql = await read("../supabase/migrations/20261228190000_ai_mentor_usage_quota.sql");
  assert.match(sql, /revoke all on table public\.ai_mentor_guardian_consents from public, anon, authenticated, service_role/i);
  assert.match(sql, /revoke all on table public\.ai_mentor_guardian_consent_events from public, anon, authenticated, service_role/i);
});

test("consent audit trail stores verifier references as hashes, not raw guardian identity fields", async () => {
  const sql = await read("../supabase/migrations/20261228190000_ai_mentor_usage_quota.sql");
  assert.match(sql, /verification_reference_hash text/);
  assert.doesNotMatch(sql, /guardian_email\s+text|guardian_phone\s+text|guardian_name\s+text|identity_document\s+bytea/i);
  assert.match(sql, /ai_mentor_guardian_consent_events/);
});
