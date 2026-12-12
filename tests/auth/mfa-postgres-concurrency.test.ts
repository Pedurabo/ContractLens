import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { PrismaClient } from "../../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { createMfaAssuranceService, encryptTotpSecret, generateTotpSecret, totpAt } from "../../lib/auth/mfa-totp.mjs";

const dbUrl = process.env.DATABASE_URL;
if (!dbUrl) throw new Error("DATABASE_URL is required for PostgreSQL MFA concurrency tests.");
const env: NodeJS.ProcessEnv = { MFA_ENCRYPTION_KEY: "11".repeat(32), NODE_ENV: "test" };
const action = "document:create";
const instant = new Date();
const step: bigint = BigInt(Math.floor(instant.getTime() / 30_000));

function client() { return new PrismaClient({ adapter: new PrismaPg({ connectionString: dbUrl! }) }); }
async function assertDatabaseIdentity(db: ReturnType<typeof client>) {
  const rows = await db.$queryRaw<Array<{ database: string; address: string; port: number }>>`SELECT current_database() AS database, inet_server_addr()::text AS address, inet_server_port() AS port`;
  const identity = rows[0];
  assert.equal(identity.database, "contractlens_w1_acceptance_20261212");
  assert.ok(identity.address === "127.0.0.1" || identity.address === "127.0.0.1/32");
  assert.equal(identity.port, 5433);
}

async function fixture() {
  const suffix = randomUUID();
  const owner = client();
  const userId = `mfa-race-user-${suffix}`;
  const principalId = `mfa-race-principal-${suffix}`;
  const otherUserId = `mfa-race-other-user-${suffix}`;
  const otherPrincipalId = `mfa-race-other-principal-${suffix}`;
  const sessionId = `mfa-race-session-${suffix}`;
  const otherSessionId = `mfa-race-other-session-${suffix}`;
  const organizationId = `mfa-race-org-${suffix}`;
  const factorId = `mfa-race-factor-${suffix}`;
  const alternateSessionId = `mfa-race-session-alt-${suffix}`;
  const secret = generateTotpSecret();
  let factor: Awaited<ReturnType<typeof owner.mfaFactor.create>>;
  try {
    await assertDatabaseIdentity(owner);
    factor = await owner.$transaction(async (tx) => {
      await tx.user.create({ data: { id: userId, name: "Synthetic MFA race fixture", email: `${suffix}@example.test`, emailVerified: true } });
      await tx.contractLensPrincipal.create({ data: { id: principalId, authUserId: userId } });
      await tx.session.create({ data: { id: sessionId, userId, token: `mfa-race-token-${suffix}`, createdAt: new Date(instant.getTime() - 60_000), expiresAt: new Date(instant.getTime() + 60 * 60_000) } });
      await tx.session.create({ data: { id: alternateSessionId, userId, token: `mfa-race-token-alt-${suffix}`, createdAt: new Date(instant.getTime() - 60_000), expiresAt: new Date(instant.getTime() + 60 * 60_000) } });
      await tx.user.create({ data: { id: otherUserId, name: "Synthetic MFA alternate principal", email: `other-${suffix}@example.test`, emailVerified: true } });
      await tx.contractLensPrincipal.create({ data: { id: otherPrincipalId, authUserId: otherUserId } });
      await tx.session.create({ data: { id: otherSessionId, userId: otherUserId, token: `mfa-race-other-token-${suffix}`, createdAt: new Date(instant.getTime() - 60_000), expiresAt: new Date(instant.getTime() + 60 * 60_000) } });
      await tx.organization.create({ data: { id: organizationId, name: `Synthetic MFA race ${suffix}` } });
      await tx.membership.create({ data: { id: `mfa-race-membership-${suffix}`, principalId, organizationId, role: "OWNER" } });
      await tx.membership.create({ data: { id: `mfa-race-other-membership-${suffix}`, principalId: otherPrincipalId, organizationId, role: "OWNER" } });
      return tx.mfaFactor.create({ data: { id: factorId, principalId, encryptedSecret: encryptTotpSecret(secret, env), status: "ACTIVE", lastUsedStep: step - BigInt(1) } });
    });
  } catch (setupError) {
    try { await owner.$disconnect(); } catch (disconnectError) { throw new AggregateError([setupError, disconnectError], "Fixture setup and owner disconnect both failed."); }
    throw setupError;
  }
  let challengeNo = 0;
  async function makeChallenge(overrides: { sessionId?: string; principalId?: string; expiresAt?: Date } = {}) {
    challengeNo += 1;
    return owner.mfaChallenge.create({ data: { id: `mfa-race-challenge-${suffix}-${challengeNo}`, principalId: overrides.principalId ?? principalId, sessionId: overrides.sessionId ?? sessionId, organizationId, environment: "test", factorId, action, expiresAt: overrides.expiresAt ?? new Date(instant.getTime() + 5 * 60_000), assuranceExpiresAt: new Date(instant.getTime() + 60 * 60_000) } });
  }
  async function race(challengeId: string, ids = [principalId, principalId], codes?: string[]) {
    const clients = [client(), client()];
    const services = clients.map((db) => createMfaAssuranceService(db, { env, now: () => instant }));
    let ready = 0;
    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    try {
      const attempts = services.map(async (service, i) => {
        ready += 1;
        if (ready === 2) release();
        await gate;
        return service.verify({ challengeId, principalId: ids[i], sessionId, organizationId, action, code: codes?.[i] ?? totpAt(secret, Number(step) * 30).code });
      });
      return await Promise.all(attempts);
    } finally { await Promise.all(clients.map((db) => db.$disconnect())); }
  }
  async function freshRead(challengeId: string) {
    const db = client();
    try {
      await assertDatabaseIdentity(db);
      return {
        factor: await db.mfaFactor.findUniqueOrThrow({ where: { id: factor.id } }),
        challenge: await db.mfaChallenge.findUniqueOrThrow({ where: { id: challengeId } }),
        evidence: await db.mfaEvidence.findMany({ where: { challengeId } }),
      };
    } finally { await db.$disconnect(); }
  }
  async function cleanup() {
    const db = client();
    try {
      await assertDatabaseIdentity(db);
      const principalIds = [principalId, otherPrincipalId];
      const userIds = [userId, otherUserId];
      await db.mfaEvidence.deleteMany({ where: { principalId: { in: principalIds } } });
      await db.mfaChallenge.deleteMany({ where: { principalId: { in: principalIds } } });
      await db.mfaFactor.deleteMany({ where: { principalId: { in: principalIds } } });
      await db.membership.deleteMany({ where: { principalId: { in: principalIds } } });
      await db.session.deleteMany({ where: { userId: { in: userIds } } });
      await db.contractLensPrincipal.deleteMany({ where: { id: { in: principalIds } } });
      await db.organization.deleteMany({ where: { id: organizationId } });
      await db.user.deleteMany({ where: { id: { in: userIds } } });
    } finally {
      let cleanupError: unknown;
      try { await db.$disconnect(); } catch (error) { cleanupError = error; }
      try { await owner.$disconnect(); } catch (error) { cleanupError = cleanupError ? new AggregateError([cleanupError, error], "Fixture cleanup disconnects failed.") : error; }
      if (cleanupError) throw cleanupError;
    }
  }
  return { owner, principalId, otherPrincipalId, sessionId, otherSessionId, alternateSessionId, organizationId, factor, secret, step, makeChallenge, race, freshRead, cleanup };
}

test("PostgreSQL MFA challenge races consume one challenge once and persist one evidence", async () => {
  const f = await fixture();
  try {
    const c = await f.makeChallenge();
    const results = await f.race(c.id);
    assert.equal(results.filter(Boolean).length, 1);
    const replay = await f.race(c.id);
    assert.equal(replay.filter(Boolean).length, 0);
    const saved = await f.freshRead(c.id);
    assert.ok(saved.challenge.consumedAt);
    assert.equal(saved.factor.lastUsedStep, f.step);
    assert.equal(saved.evidence.length, 1);
  } finally { await f.cleanup(); }
});

test("PostgreSQL MFA verification rejects expired, wrong-session, and wrong-principal challenges without evidence", async () => {
  const f = await fixture();
  try {
    const expired = await f.makeChallenge({ expiresAt: new Date(instant.getTime() - 1000) });
    const wrongSession = await f.makeChallenge({ sessionId: f.alternateSessionId });
    const principalChallenge = await f.makeChallenge();
    assert.deepEqual(await f.race(expired.id), [null, null]);
    assert.deepEqual(await f.race(wrongSession.id), [null, null]);
    assert.deepEqual(await f.race(principalChallenge.id, [`wrong-${randomUUID()}`, `wrong-${randomUUID()}`]), [null, null]);
    for (const c of [expired, wrongSession, principalChallenge]) {
      const saved = await f.freshRead(c.id);
      assert.equal(saved.challenge.consumedAt, null);
      assert.equal(saved.evidence.length, 0);
      assert.equal(saved.factor.lastUsedStep, f.step - BigInt(1));
    }
  } finally { await f.cleanup(); }
});

test("PostgreSQL MFA challenge is bound to its principal despite another valid principal context", async () => {
  const f = await fixture();
  try {
    const challenge = await f.makeChallenge();
    const db = client();
    let result: unknown;
    try {
      await assertDatabaseIdentity(db);
      result = await createMfaAssuranceService(db, { env, now: () => instant }).verify({
        challengeId: challenge.id,
        principalId: f.otherPrincipalId,
        sessionId: f.otherSessionId,
        organizationId: f.organizationId,
        action,
        code: totpAt(f.secret, Number(f.step) * 30).code,
      });
    } finally { await db.$disconnect(); }
    assert.equal(result, null);
    const saved = await f.freshRead(challenge.id);
    assert.equal(saved.challenge.consumedAt, null);
    assert.equal(saved.evidence.length, 0);
    assert.equal(saved.factor.lastUsedStep, f.step - BigInt(1));
  } finally { await f.cleanup(); }
});

test("PostgreSQL conditional challenge claim is atomic across two transactions", async () => {
  const f = await fixture();
  const c = await f.makeChallenge();
  const clients = [client(), client()];
  try {
    await Promise.all(clients.map(assertDatabaseIdentity));
    let ready = 0;
    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    const outcomes = await Promise.all(clients.map(async (db) => {
      return db.$transaction(async (tx) => {
        ready += 1;
        if (ready === 2) release();
        await gate;
        return tx.mfaChallenge.updateMany({ where: { id: c.id, consumedAt: null, expiresAt: { gt: instant } }, data: { consumedAt: instant } });
      }, { isolationLevel: "ReadCommitted" });
    }));
    assert.deepEqual(outcomes.map((v) => v.count).sort(), [0, 1]);
    const saved = await f.freshRead(c.id);
    assert.ok(saved.challenge.consumedAt);
    assert.equal(saved.evidence.length, 0);
    assert.equal(saved.factor.lastUsedStep, f.step - BigInt(1));
  } finally { await Promise.all(clients.map((db) => db.$disconnect())); await f.cleanup(); }
});

test("PostgreSQL TOTP step is single-use across separate simultaneous challenges", async () => {
  const f = await fixture();
  try {
    const [first, second] = await Promise.all([f.makeChallenge(), f.makeChallenge()]);
    const code = totpAt(f.secret, Number(f.step) * 30).code;
    const clients = [client(), client()];
    const services = clients.map((db) => createMfaAssuranceService(db, { env, now: () => instant }));
    let ready = 0;
    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    let outcomes: (unknown | null)[];
    try {
      outcomes = await Promise.all(services.map(async (service, i) => {
        ready += 1;
        if (ready === 2) release();
        await gate;
        return service.verify({ challengeId: [first.id, second.id][i], principalId: f.principalId, sessionId: f.sessionId, organizationId: f.organizationId, action, code });
      }));
    } finally { await Promise.all(clients.map((db) => db.$disconnect())); }
    assert.equal(outcomes!.filter(Boolean).length, 1);
    const firstSaved = await f.freshRead(first.id);
    const secondSaved = await f.freshRead(second.id);
    assert.equal(firstSaved.evidence.length + secondSaved.evidence.length, 1);
    assert.equal(firstSaved.factor.lastUsedStep, f.step);
    const replay = await f.race(secondSaved.evidence.length ? first.id : second.id);
    assert.equal(replay.filter(Boolean).length, 0);
    const afterReplay = await f.freshRead(firstSaved.evidence.length ? second.id : first.id);
    assert.equal(afterReplay.evidence.length, 0);
    assert.equal(afterReplay.factor.lastUsedStep, f.step);
  } finally { await f.cleanup(); }
});

test("PostgreSQL concurrent eligible adjacent steps never move replay state backwards", async () => {
  const f = await fixture();
  try {
    const [older, newer] = await Promise.all([f.makeChallenge(), f.makeChallenge()]);
    const clients = [client(), client()];
    const services = clients.map((db) => createMfaAssuranceService(db, { env, now: () => instant }));
    let ready = 0;
    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    let outcomes: unknown[];
    try {
      outcomes = await Promise.all(services.map(async (service, i) => {
        ready += 1;
        if (ready === 2) release();
        await gate;
        return service.verify({ challengeId: [older.id, newer.id][i], principalId: f.principalId, sessionId: f.sessionId, organizationId: f.organizationId, action, code: totpAt(f.secret, Number(f.step + BigInt(i)) * 30).code });
      }));
    } finally { await Promise.all(clients.map((db) => db.$disconnect())); }
    const successfulSteps = outcomes!.flatMap((result, i) => result ? [f.step + BigInt(i)] : []);
    assert.ok(successfulSteps.length >= 1, "at least one eligible adjacent-step verification must succeed");
    const oldSaved = await f.freshRead(older.id);
    const newSaved = await f.freshRead(newer.id);
    assert.equal(oldSaved.factor.lastUsedStep, newSaved.factor.lastUsedStep);
    assert.ok(oldSaved.factor.lastUsedStep >= f.step - BigInt(1), "persisted replay state must not regress");
    assert.equal(oldSaved.factor.lastUsedStep, successfulSteps.reduce((highest, value) => value > highest ? value : highest));
    if (successfulSteps.length === 2) assert.equal(oldSaved.factor.lastUsedStep, f.step + BigInt(1));
    if (successfulSteps.length === 1) assert.equal(oldSaved.factor.lastUsedStep, successfulSteps[0]);
    assert.equal(outcomes!.length, 2);
    for (const [i, saved] of [oldSaved, newSaved].entries()) {
      const succeeded = Boolean(outcomes![i]);
      assert.equal(Boolean(saved.challenge.consumedAt), succeeded, `step ${f.step + BigInt(i)} challenge consumption must match its result`);
      assert.equal(saved.evidence.length, Number(succeeded), `step ${f.step + BigInt(i)} evidence count must match its result`);
    }
    assert.equal(oldSaved.evidence.length + newSaved.evidence.length, successfulSteps.length);
  } finally { await f.cleanup(); }
});
