import test from "node:test";
import assert from "node:assert/strict";
import { createMfaAssuranceService, decryptTotpSecret, encryptTotpSecret, generateTotpSecret, matchingTotpStep, totpAt } from "../../lib/auth/mfa-totp.mjs";

const env = { MFA_ENCRYPTION_KEY: "11".repeat(32), NODE_ENV: "test" };

function memoryDatabase() {
  const state = { factor: null, challenge: null, evidence: null, session: { id: "session-1", createdAt: new Date("2026-12-08T11:00:00Z"), expiresAt: new Date("2026-12-08T13:00:00Z") }, membership: true };
  const db = {
    async $transaction(callback) { return callback(db); },
    contractLensPrincipal: { async findFirst({ where }) { return where.id === "principal-1" && where.status === "ACTIVE" ? { id: where.id } : null; } },
    session: { async findFirst({ where }) { return where.id === state.session.id && state.session.expiresAt > where.expiresAt.gt ? { ...state.session } : null; } },
    membership: { async findFirst({ where }) { return state.membership && where.organizationId === "org-1" ? { id: "membership-1", updatedAt: state.membershipUpdatedAt ?? new Date("2026-12-08T10:00:00Z"), organization: { updatedAt: state.organizationUpdatedAt ?? new Date("2026-12-08T10:00:00Z") } } : null; } },
    mfaFactor: {
      async upsert({ create, update }) {
        if (!state.factor) state.factor = { ...create };
        else state.factor = { ...state.factor, ...update, version: state.factor.version + 1 };
        return { id: state.factor.id, version: state.factor.version };
      },
      async findFirst({ where }) { return state.factor && (!where.id || state.factor.id === where.id) && state.factor.principalId === where.principalId && state.factor.status === where.status && (!where.version || state.factor.version === where.version) ? { ...state.factor } : null; },
      async updateMany({ where, data }) {
        if (!state.factor || (where.id && state.factor.id !== where.id) || state.factor.principalId !== where.principalId || (where.status && (Array.isArray(where.status.in) ? !where.status.in.includes(state.factor.status) : state.factor.status !== where.status)) || (where.version && state.factor.version !== where.version) || (where.lastUsedStep && state.factor.lastUsedStep >= where.lastUsedStep.lt)) return { count: 0 };
        state.factor = { ...state.factor, ...data, ...(data.version?.increment ? { version: state.factor.version + data.version.increment } : {}) };
        return { count: 1 };
      },
    },
    mfaChallenge: {
      async create({ data }) { state.challenge = { consumedAt: null, ...data }; return state.challenge; },
      async findFirst({ where, include }) {
        const c = state.challenge;
        if (!c || Object.entries(where).some(([key, value]) => key === "factor" ? !state.factor || state.factor.status !== value.status || state.factor.principalId !== value.principalId : key === "expiresAt" || key === "assuranceExpiresAt" ? !(c[key] > value.gt) : key === "consumedAt" ? c.consumedAt !== null : c[key] !== value)) return null;
        return include ? { ...c, factor: state.factor } : c;
      },
      async updateMany({ where, data }) { if (!state.challenge || state.challenge.id !== where.id || state.challenge.consumedAt !== null) return { count: 0 }; state.challenge = { ...state.challenge, ...data }; return { count: 1 }; },
      async deleteMany() { state.challenge = null; return { count: 1 }; },
    },
    mfaEvidence: {
      async create({ data }) { state.evidence = { ...data }; return { id: data.id, expiresAt: data.expiresAt }; },
      async deleteMany() { state.evidence = null; return { count: 1 }; },
      async findFirst({ where }) {
        const e = state.evidence; if (!e) return null;
        if (Object.entries(where).some(([key, value]) => ["principalId", "sessionId", "organizationId", "environment", "action", "assuranceLevel"].includes(key) && e[key] !== value)) return null;
        if (e.expiresAt <= where.expiresAt.gt || state.session.expiresAt <= where.session.expiresAt.gt || !state.challenge?.consumedAt) return null;
        return { ...e, challenge: { factorId: state.challenge.factorId } };
      },
    },
  };
  return { db, state };
}

const NOW = new Date("2026-12-08T12:00:00Z");
async function activeFactor() {
  const memory = memoryDatabase();
  const clock = { value: NOW };
  const service = createMfaAssuranceService(memory.db, { env, now: () => clock.value, uuid: (() => { let n = 0; return () => `id-${++n}`; })() });
  const enrollment = await service.beginEnrollment({ principalId: "principal-1", sessionId: "session-1", organizationId: "org-1" });
  const code = totpAt(enrollment.secret, NOW.getTime() / 1000).code;
  return { ...memory, service, enrollment, code, clock, advanceStep() { clock.value = new Date(clock.value.getTime() + 30_000); return totpAt(enrollment.secret, clock.value.getTime() / 1000).code; } };
}

test("RFC 6238 SHA1 six-digit vector and secure encrypted secret round trip", () => {
  // RFC 6238 Appendix B, SHA1 at 59 seconds, adapted to six digits.
  const secret = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";
  assert.equal(totpAt(secret, 59).code, "287082");
  const fresh = generateTotpSecret();
  const cipher = encryptTotpSecret(fresh, env);
  assert.notEqual(cipher, fresh);
  assert.equal(decryptTotpSecret(cipher, env), fresh);
  assert.throws(() => encryptTotpSecret(fresh, {}), /MFA_ENCRYPTION_KEY/);
  assert.throws(() => decryptTotpSecret(cipher, {}), /MFA_ENCRYPTION_KEY/);
});

test("verifies within adjacent time step and rejects malformed or incorrect values", () => {
  const secret = generateTotpSecret();
  const now = 1_800_000_000_000;
  const { code, step } = totpAt(secret, now / 1000);
  assert.equal(matchingTotpStep(secret, code, now), step);
  assert.equal(matchingTotpStep(secret, "bad", now), null);
  assert.equal(matchingTotpStep(secret, "000000", now), null);
});

test("assurance service does not issue A1 if key configuration is missing", async () => {
  const service = createMfaAssuranceService({}, { env: {}, now: () => new Date("2026-12-08T12:00:00Z") });
  await assert.rejects(service.beginEnrollment({ principalId: "principal", sessionId: "s", organizationId: "o" }), /MFA_ENCRYPTION_KEY/);
});

test("enrollment fails closed for a missing session and persistence failure", async () => {
  const memory = memoryDatabase();
  memory.state.session = null;
  const service = createMfaAssuranceService(memory.db, { env, now: () => NOW });
  await assert.rejects(service.beginEnrollment({ principalId: "principal-1", sessionId: "session-1", organizationId: "org-1" }));
  const broken = createMfaAssuranceService({ $transaction: async () => { throw new Error("db"); } }, { env, now: () => NOW });
  await assert.rejects(broken.beginEnrollment({ principalId: "principal-1", sessionId: "session-1", organizationId: "org-1" }));
});

test("enrollment encrypts before persistence and requires correct session-bound confirmation", async () => {
  const m = await activeFactor();
  assert.notEqual(m.state.factor.encryptedSecret, m.enrollment.secret);
  assert.equal(m.state.factor.status, "PENDING");
  assert.equal(await m.service.confirmEnrollment({ principalId: "principal-1", sessionId: "other", organizationId: "org-1", challengeId: m.enrollment.challengeId, code: m.code }), false);
  assert.equal(await m.service.confirmEnrollment({ principalId: "principal-1", sessionId: "session-1", organizationId: "org-1", challengeId: m.enrollment.challengeId, code: "bad" }), false);
  assert.equal(m.state.factor.status, "PENDING");
  assert.equal(await m.service.confirmEnrollment({ principalId: "principal-1", sessionId: "session-1", organizationId: "org-1", challengeId: m.enrollment.challengeId, code: m.code }), true);
  assert.equal(m.state.factor.status, "ACTIVE");
});

test("enrollment confirmation and MFA verification revalidate current session and membership", async () => {
  const pending = await activeFactor();
  pending.state.membership = false;
  assert.equal(await pending.service.confirmEnrollment({ principalId: "principal-1", sessionId: "session-1", organizationId: "org-1", challengeId: pending.enrollment.challengeId, code: pending.code }), false);
  assert.equal(pending.state.factor.status, "PENDING");

  const active = await activeFactor();
  await active.service.confirmEnrollment({ principalId: "principal-1", sessionId: "session-1", organizationId: "org-1", challengeId: active.enrollment.challengeId, code: active.code });
  const verificationCode = active.advanceStep();
  const challenge = await active.service.issueChallenge({ principalId: "principal-1", sessionId: "session-1", organizationId: "org-1", action: "document:create" });
  active.state.session.expiresAt = new Date(active.clock.value.getTime() - 1);
  assert.equal(await active.service.verify({ principalId: "principal-1", sessionId: "session-1", organizationId: "org-1", action: "document:create", challengeId: challenge.challengeId, code: verificationCode }), null);
  active.state.session.expiresAt = new Date("2026-12-08T13:00:00Z");
  active.state.membership = false;
  assert.equal(await active.service.verify({ principalId: "principal-1", sessionId: "session-1", organizationId: "org-1", action: "document:create", challengeId: challenge.challengeId, code: verificationCode }), null);
});

test("verification consumes a time step once and blocks concurrent challenge replay", async () => {
  const m = await activeFactor();
  await m.service.confirmEnrollment({ principalId: "principal-1", sessionId: "session-1", organizationId: "org-1", challengeId: m.enrollment.challengeId, code: m.code });
  const verificationCode = m.advanceStep();
  const challenge = await m.service.issueChallenge({ principalId: "principal-1", sessionId: "session-1", organizationId: "org-1", action: "document:create" });
  const outcomes = await Promise.all([1, 2].map(() => m.service.verify({ principalId: "principal-1", sessionId: "session-1", organizationId: "org-1", action: "document:create", challengeId: challenge.challengeId, code: verificationCode })));
  assert.equal(outcomes.filter(Boolean).length, 1);
  assert.equal(await m.service.verify({ principalId: "principal-1", sessionId: "session-1", organizationId: "org-1", action: "document:create", challengeId: challenge.challengeId, code: verificationCode }), null);
});

test("A1 evidence is bound to session, user, organization, action and session expiry", async () => {
  const m = await activeFactor();
  await m.service.confirmEnrollment({ principalId: "principal-1", sessionId: "session-1", organizationId: "org-1", challengeId: m.enrollment.challengeId, code: m.code });
  const verificationCode = m.advanceStep();
  const challenge = await m.service.issueChallenge({ principalId: "principal-1", sessionId: "session-1", organizationId: "org-1", action: "document:create" });
  await m.service.verify({ principalId: "principal-1", sessionId: "session-1", organizationId: "org-1", action: "document:create", challengeId: challenge.challengeId, code: verificationCode });
  assert.equal((await m.service.resolveA1({ principalId: "principal-1", sessionId: "session-1", organizationId: "org-1", action: "document:create" }))?.level, "A1");
  m.state.challenge.expiresAt = new Date(m.clock.value.getTime() - 1);
  assert.equal((await m.service.resolveA1({ principalId: "principal-1", sessionId: "session-1", organizationId: "org-1", action: "document:create" }))?.level, "A1", "a consumed verification challenge's short window does not shorten issued evidence");
  m.state.evidence.expiresAt = new Date(m.clock.value.getTime() - 1);
  assert.equal(await m.service.resolveA1({ principalId: "principal-1", sessionId: "session-1", organizationId: "org-1", action: "document:create" }), null);
  m.state.evidence.expiresAt = m.state.session.expiresAt;
  m.state.challenge.expiresAt = new Date(m.clock.value.getTime() + 1);
  for (const changes of [{ sessionId: "other" }, { principalId: "other" }, { organizationId: "other" }, { action: "other" }]) {
    assert.equal(await m.service.resolveA1({ principalId: "principal-1", sessionId: "session-1", organizationId: "org-1", action: "document:create", ...changes }), null);
  }
  const productionResolver = createMfaAssuranceService(m.db, { env: { ...env, NODE_ENV: "production" }, now: () => m.clock.value });
  assert.equal(await productionResolver.resolveA1({ principalId: "principal-1", sessionId: "session-1", organizationId: "org-1", action: "document:create" }), null, "evidence from another environment is rejected");
  m.state.membershipUpdatedAt = new Date(m.clock.value.getTime() + 1);
  assert.equal(await m.service.resolveA1({ principalId: "principal-1", sessionId: "session-1", organizationId: "org-1", action: "document:create" }), null);
  m.state.membershipUpdatedAt = new Date("2026-12-08T10:00:00Z");
  m.state.session.expiresAt = new Date(NOW.getTime() - 1);
  assert.equal(await m.service.resolveA1({ principalId: "principal-1", sessionId: "session-1", organizationId: "org-1", action: "document:create" }), null);
  m.state.session.expiresAt = new Date("2026-12-08T13:00:00Z");
  m.state.membership = false;
  assert.equal(await m.service.resolveA1({ principalId: "principal-1", sessionId: "session-1", organizationId: "org-1", action: "document:create" }), null);
});

test("evidence is rejected after factor replacement, revocation, or lookup failure", async () => {
  const m = await activeFactor();
  await m.service.confirmEnrollment({ principalId: "principal-1", sessionId: "session-1", organizationId: "org-1", challengeId: m.enrollment.challengeId, code: m.code });
  const verificationCode = m.advanceStep();
  const challenge = await m.service.issueChallenge({ principalId: "principal-1", sessionId: "session-1", organizationId: "org-1", action: "document:create" });
  await m.service.verify({ principalId: "principal-1", sessionId: "session-1", organizationId: "org-1", action: "document:create", challengeId: challenge.challengeId, code: verificationCode });
  const replacementCode = m.advanceStep();
  await m.service.beginEnrollment({ principalId: "principal-1", sessionId: "session-1", organizationId: "org-1", existingFactorCode: replacementCode });
  assert.equal(await m.service.resolveA1({ principalId: "principal-1", sessionId: "session-1", organizationId: "org-1", action: "document:create" }), null);
  assert.equal(await m.service.revoke({ principalId: "principal-1", sessionId: "session-1", organizationId: "org-1" }), false);
  assert.equal(await m.service.resolveA1({ principalId: "principal-1", sessionId: "session-1", organizationId: "org-1", action: "document:create" }), null);
  const broken = createMfaAssuranceService({ session: { findFirst: async () => { throw new Error("db"); } } }, { now: () => NOW });
  assert.equal(await broken.resolveA1({ principalId: "p", sessionId: "s", organizationId: "o", action: "a" }), null);
});

test("active factor replacement and disable require a fresh existing-factor code", async () => {
  const m = await activeFactor();
  assert.equal(await m.service.confirmEnrollment({ principalId: "principal-1", sessionId: "session-1", organizationId: "org-1", challengeId: m.enrollment.challengeId, code: m.code }), true);
  await assert.rejects(m.service.beginEnrollment({ principalId: "principal-1", sessionId: "session-1", organizationId: "org-1" }), /Existing MFA factor verification required/);
  await assert.rejects(m.service.beginEnrollment({ principalId: "principal-1", sessionId: "session-1", organizationId: "org-1", existingFactorCode: "000000" }), /Existing MFA factor verification failed/);
  assert.equal(await m.service.revoke({ principalId: "principal-1", sessionId: "session-1", organizationId: "org-1" }), false);
  assert.equal(await m.service.revoke({ principalId: "principal-1", sessionId: "session-1", organizationId: "org-1", code: "000000" }), false);
  const disableCode = m.advanceStep();
  assert.equal(await m.service.revoke({ principalId: "principal-1", sessionId: "session-1", organizationId: "org-1", code: disableCode }), true);
  assert.equal(m.state.factor.status, "REVOKED");
  const replacementCase = await activeFactor();
  await replacementCase.service.confirmEnrollment({ principalId: "principal-1", sessionId: "session-1", organizationId: "org-1", challengeId: replacementCase.enrollment.challengeId, code: replacementCase.code });
  const replacementCode = replacementCase.advanceStep();
  const replacement = await replacementCase.service.beginEnrollment({ principalId: "principal-1", sessionId: "session-1", organizationId: "org-1", existingFactorCode: replacementCode });
  assert.equal(replacementCase.state.factor.status, "PENDING");
  assert.notEqual(decryptTotpSecret(replacementCase.state.factor.encryptedSecret, env), replacementCase.enrollment.secret);
  assert.ok(replacement.challengeId);
});

test("resolver rejects evidence whose challenge factor binding is inconsistent", async () => {
  const m = await activeFactor();
  await m.service.confirmEnrollment({ principalId: "principal-1", sessionId: "session-1", organizationId: "org-1", challengeId: m.enrollment.challengeId, code: m.code });
  const verificationCode = m.advanceStep();
  const challenge = await m.service.issueChallenge({ principalId: "principal-1", sessionId: "session-1", organizationId: "org-1", action: "document:create" });
  await m.service.verify({ principalId: "principal-1", sessionId: "session-1", organizationId: "org-1", action: "document:create", challengeId: challenge.challengeId, code: verificationCode });
  m.state.challenge.factorId = "another-factor";
  assert.equal(await m.service.resolveA1({ principalId: "principal-1", sessionId: "session-1", organizationId: "org-1", action: "document:create" }), null);
});

test("expired and mismatched challenges, wrong scope, and corrupt encrypted factors fail closed", async () => {
  const m = await activeFactor();
  const wrong = await m.service.confirmEnrollment({ principalId: "principal-1", sessionId: "session-1", organizationId: "elsewhere", challengeId: m.enrollment.challengeId, code: m.code });
  assert.equal(wrong, false);
  m.state.challenge.expiresAt = new Date(NOW.getTime() - 1);
  assert.equal(await m.service.confirmEnrollment({ principalId: "principal-1", sessionId: "session-1", organizationId: "org-1", challengeId: m.enrollment.challengeId, code: m.code }), false);
  m.state.factor.encryptedSecret = "corrupt";
  assert.equal(await m.service.confirmEnrollment({ principalId: "principal-1", sessionId: "session-1", organizationId: "org-1", challengeId: m.enrollment.challengeId, code: m.code }), false);
});
