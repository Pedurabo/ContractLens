import { createCipheriv, createDecipheriv, createHmac, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { isSessionWithinPolicy } from "./session-policy.js";

const STEP_SECONDS = 30;
const DIGITS = 6;
const CHALLENGE_SECONDS = 300;
function currentEnvironment(env) {
  const value = env.VERCEL_ENV || env.NODE_ENV;
  if (typeof value !== "string" || !/^[a-zA-Z0-9_-]{1,64}$/.test(value)) throw new Error("MFA environment is not configured.");
  return value;
}
const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
function base32Encode(bytes) {
  let bits = 0, value = 0, out = "";
  for (const byte of bytes) { value = (value << 8) | byte; bits += 8; while (bits >= 5) { out += B32[(value >>> (bits - 5)) & 31]; bits -= 5; } }
  if (bits) out += B32[(value << (5 - bits)) & 31];
  return out;
}
function base32Decode(text) {
  let bits = 0, value = 0; const out = [];
  for (const char of text.toUpperCase().replace(/=+$/, "")) { const digit = B32.indexOf(char); if (digit < 0) throw new Error("Invalid TOTP secret."); value = (value << 5) | digit; bits += 5; if (bits >= 8) { out.push((value >>> (bits - 8)) & 255); bits -= 8; } }
  return Buffer.from(out);
}

function encryptionKey(env) {
  const raw = env.MFA_ENCRYPTION_KEY;
  if (typeof raw !== "string" || !/^[A-Fa-f0-9]{64}$/.test(raw)) throw new Error("MFA_ENCRYPTION_KEY must be a configured 32-byte hex key.");
  return Buffer.from(raw, "hex");
}

export function encryptTotpSecret(secret, env = process.env) {
  const key = encryptionKey(env);
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const ciphertext = Buffer.concat([cipher.update(secret, "utf8"), cipher.final()]);
  return `v1.${iv.toString("base64url")}.${ciphertext.toString("base64url")}.${cipher.getAuthTag().toString("base64url")}`;
}

export function decryptTotpSecret(value, env = process.env) {
  const key = encryptionKey(env);
  const [version, iv, ciphertext, tag, extra] = String(value).split(".");
  if (version !== "v1" || !iv || !ciphertext || !tag || extra) throw new Error("Invalid encrypted MFA secret.");
  const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(iv, "base64url"));
  decipher.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(ciphertext, "base64url")), decipher.final()]).toString("utf8");
}

export function generateTotpSecret() { return base32Encode(randomBytes(20)); }

export function totpAt(secret, unixSeconds = Date.now() / 1000) {
  const counter = BigInt(Math.floor(unixSeconds / STEP_SECONDS));
  const key = base32Decode(secret);
  const msg = Buffer.alloc(8); msg.writeBigUInt64BE(counter);
  const digest = createHmac("sha1", key).update(msg).digest();
  const offset = digest[digest.length - 1] & 0x0f;
  const binary = digest.readUInt32BE(offset) & 0x7fffffff;
  return { code: String(binary % (10 ** DIGITS)).padStart(DIGITS, "0"), step: counter };
}

export function matchingTotpStep(secret, supplied, now = Date.now()) {
  if (typeof supplied !== "string" || !/^\d{6}$/.test(supplied)) return null;
  const candidate = Buffer.from(supplied);
  const current = Math.floor(now / 1000 / STEP_SECONDS);
  for (const step of [current - 1, current, current + 1]) {
    if (step < 0) continue;
    const expected = Buffer.from(totpAt(secret, step * STEP_SECONDS).code);
    if (candidate.length === expected.length && timingSafeEqual(candidate, expected)) return BigInt(step);
  }
  return null;
}

export function createMfaAssuranceService(database, { env = process.env, now = () => new Date(), uuid = randomUUID } = {}) {
  const client = database;
  async function beginEnrollment({ principalId, sessionId, organizationId, existingFactorCode }) {
    if (!principalId || !sessionId || !organizationId) throw new Error("Invalid enrollment context.");
    const secret = generateTotpSecret();
    const encryptedSecret = encryptTotpSecret(secret, env);
    const environment = currentEnvironment(env);
    const instant = now();
    return client.$transaction(async (tx) => {
      const session = await tx.session.findFirst({ where: { id: sessionId, user: { principal: { id: principalId, status: "ACTIVE" } }, expiresAt: { gt: instant } }, select: { createdAt: true, expiresAt: true } });
      if (!isSessionWithinPolicy(session, instant.getTime())) throw new Error("Invalid enrollment session.");
      const membership = await tx.membership.findFirst({ where: { principalId, organizationId, status: "ACTIVE", principal: { status: "ACTIVE", principalType: "INTERNAL" }, organization: { status: "ACTIVE" } }, select: { id: true } });
      if (!membership) throw new Error("Invalid enrollment authority.");
      const current = await tx.mfaFactor.findFirst({ where: { principalId, status: "ACTIVE" } });
      if (current) {
        if (typeof existingFactorCode !== "string") throw new Error("Existing MFA factor verification required.");
        const step = matchingTotpStep(decryptTotpSecret(current.encryptedSecret, env), existingFactorCode, instant.getTime());
        if (step === null) throw new Error("Existing MFA factor verification failed.");
        const consumed = await tx.mfaFactor.updateMany({ where: { id: current.id, principalId, status: "ACTIVE", version: current.version, lastUsedStep: { lt: step } }, data: { lastUsedStep: step } });
        if (consumed.count !== 1) throw new Error("Existing MFA factor verification failed.");
      }
      const factor = await tx.mfaFactor.upsert({
        where: { principalId },
        create: { id: uuid(), principalId, encryptedSecret, status: "PENDING", lastUsedStep: -1n, version: 1 },
        update: { encryptedSecret, status: "PENDING", lastUsedStep: -1n, verifiedAt: null, version: { increment: 1 } },
        select: { id: true, version: true },
      });
      await tx.mfaChallenge.deleteMany({ where: { factorId: factor.id } });
      await tx.mfaEvidence.deleteMany({ where: { principalId } });
      const challenge = await tx.mfaChallenge.create({ data: { id: uuid(), principalId, sessionId, organizationId, environment, factorId: factor.id, action: "mfa:enrollment-confirm", expiresAt: new Date(instant.getTime() + CHALLENGE_SECONDS * 1000), assuranceExpiresAt: session.expiresAt } });
      return { factorId: factor.id, version: factor.version, challengeId: challenge.id, expiresAt: challenge.expiresAt, secret };
    }, { isolationLevel: "Serializable" });
  }
  async function issueChallenge({ principalId, sessionId, organizationId, action }) {
    const instant = now();
    const environment = currentEnvironment(env);
    const session = await client.session.findFirst({ where: { id: sessionId, user: { principal: { id: principalId, status: "ACTIVE" } }, expiresAt: { gt: instant } }, select: { createdAt: true, expiresAt: true } });
    const factor = await client.mfaFactor.findFirst({ where: { principalId, status: "ACTIVE" }, select: { id: true } });
    const membership = await client.membership.findFirst({ where: { principalId, organizationId, status: "ACTIVE", principal: { status: "ACTIVE", principalType: "INTERNAL" }, organization: { status: "ACTIVE" } }, select: { id: true } });
    if (!isSessionWithinPolicy(session, instant.getTime()) || !factor || !membership || !organizationId || !action) return null;
    const challenge = await client.mfaChallenge.create({ data: { id: uuid(), principalId, sessionId, organizationId, environment, factorId: factor.id, action, expiresAt: new Date(instant.getTime() + CHALLENGE_SECONDS * 1000), assuranceExpiresAt: session.expiresAt } });
    return { challengeId: challenge.id, expiresAt: challenge.expiresAt };
  }
  async function confirmEnrollment({ principalId, sessionId, challengeId, organizationId, code }) {
    const instant = now();
    let environment;
    try { environment = currentEnvironment(env); } catch { return false; }
    try {
      return await client.$transaction(async (tx) => {
        const session = await tx.session.findFirst({ where: { id: sessionId, user: { principal: { id: principalId, status: "ACTIVE" } }, expiresAt: { gt: instant } }, select: { id: true, createdAt: true, expiresAt: true } });
        if (!isSessionWithinPolicy(session, instant.getTime())) return false;
        const membership = await tx.membership.findFirst({ where: { principalId, organizationId, status: "ACTIVE", principal: { status: "ACTIVE", principalType: "INTERNAL" }, organization: { status: "ACTIVE" } }, select: { id: true } });
        if (!membership) return false;
        const challenge = await tx.mfaChallenge.findFirst({ where: { id: challengeId, principalId, sessionId, organizationId, environment, action: "mfa:enrollment-confirm", consumedAt: null, expiresAt: { gt: instant }, assuranceExpiresAt: { gt: instant }, factor: { status: "PENDING", principalId } }, include: { factor: true } });
        if (!challenge) return false;
        const factor = challenge.factor;
        const step = matchingTotpStep(decryptTotpSecret(factor.encryptedSecret, env), code, instant.getTime());
        if (step === null) return false;
        const claimed = await tx.mfaChallenge.updateMany({ where: { id: challenge.id, consumedAt: null, expiresAt: { gt: instant } }, data: { consumedAt: instant } });
        if (claimed.count !== 1) return false;
        const updated = await tx.mfaFactor.updateMany({ where: { id: factor.id, principalId, status: "PENDING", version: factor.version, lastUsedStep: { lt: step } }, data: { status: "ACTIVE", lastUsedStep: step, verifiedAt: instant } });
        return updated.count === 1;
      }, { isolationLevel: "Serializable" });
    } catch { return false; }
  }
  async function revoke({ principalId, sessionId, organizationId, code }) {
    const instant = now();
    try { currentEnvironment(env); } catch { return false; }
    return client.$transaction(async (tx) => {
      const session = await tx.session.findFirst({ where: { id: sessionId, user: { principal: { id: principalId, status: "ACTIVE" } }, expiresAt: { gt: instant } }, select: { createdAt: true, expiresAt: true } });
      if (!isSessionWithinPolicy(session, instant.getTime())) return false;
      const membership = await tx.membership.findFirst({ where: { principalId, organizationId, status: "ACTIVE", principal: { status: "ACTIVE", principalType: "INTERNAL" }, organization: { status: "ACTIVE" } }, select: { id: true } });
      if (!membership) return false;
      const factor = await tx.mfaFactor.findFirst({ where: { principalId, status: "ACTIVE" } });
      if (factor) {
        if (typeof code !== "string") return false;
        const step = matchingTotpStep(decryptTotpSecret(factor.encryptedSecret, env), code, instant.getTime());
        if (step === null) return false;
        const consumed = await tx.mfaFactor.updateMany({ where: { id: factor.id, principalId, status: "ACTIVE", version: factor.version, lastUsedStep: { lt: step } }, data: { lastUsedStep: step } });
        if (consumed.count !== 1) return false;
      } else return false;
      const changed = await tx.mfaFactor.updateMany({ where: { principalId, status: { in: ["ACTIVE", "PENDING"] } }, data: { status: "REVOKED", version: { increment: 1 } } });
      await tx.mfaEvidence.deleteMany({ where: { principalId } });
      return changed.count === 1;
    }, { isolationLevel: "Serializable" });
  }
  async function verify({ challengeId, principalId, sessionId, organizationId, action, code }) {
    if (![challengeId, principalId, sessionId, organizationId, action].every((v) => typeof v === "string" && v.length > 0) || typeof code !== "string" || !/^\d{6}$/.test(code)) return null;
    const instant = now();
    let environment;
    try { environment = currentEnvironment(env); } catch { return null; }
    try {
      return await client.$transaction(async (tx) => {

        const session = await tx.session.findFirst({ where: { id: sessionId, user: { principal: { id: principalId, status: "ACTIVE" } }, expiresAt: { gt: instant } }, select: { id: true, createdAt: true, expiresAt: true } });
        if (!isSessionWithinPolicy(session, instant.getTime())) return null;
        const membership = await tx.membership.findFirst({ where: { principalId, organizationId, status: "ACTIVE", principal: { status: "ACTIVE", principalType: "INTERNAL" }, organization: { status: "ACTIVE" } }, select: { id: true } });
        if (!membership) return null;
        const challenge = await tx.mfaChallenge.findFirst({ where: { id: challengeId, principalId, sessionId, organizationId, environment, action, consumedAt: null, expiresAt: { gt: instant }, assuranceExpiresAt: { gt: instant }, factor: { status: "ACTIVE", principalId } }, include: { factor: true } });
        if (!challenge) return null;
        const secret = decryptTotpSecret(challenge.factor.encryptedSecret, env);
        const step = matchingTotpStep(secret, code, instant.getTime());
        if (step === null) return null;
        const consumed = await tx.mfaFactor.updateMany({ where: { id: challenge.factorId, principalId, status: "ACTIVE", version: challenge.factor.version, lastUsedStep: { lt: step } }, data: { lastUsedStep: step } });
        if (consumed.count !== 1) return null;
        const claim = await tx.mfaChallenge.updateMany({ where: { id: challenge.id, consumedAt: null, expiresAt: { gt: instant } }, data: { consumedAt: instant } });
        if (claim.count !== 1) throw new Error("MFA_CHALLENGE_RACE");
        return await tx.mfaEvidence.create({ data: { id: uuid(), challengeId: challenge.id, principalId, sessionId, organizationId, environment, action, factorId: challenge.factorId, factorVersion: challenge.factor.version, assuranceLevel: "A1", verifiedAt: instant, expiresAt: challenge.assuranceExpiresAt }, select: { id: true, expiresAt: true } });
      }, { isolationLevel: "Serializable" });
    } catch { return null; }
  }
  async function resolveA1({ principalId, sessionId, organizationId, action }) {
    try {
      if (![principalId, sessionId, organizationId, action].every((v) => typeof v === "string" && v.length > 0)) return null;
      const environment = currentEnvironment(env);
      const instant = now();
      const session = await client.session.findFirst({ where: { id: sessionId, user: { principal: { id: principalId, status: "ACTIVE" } }, expiresAt: { gt: instant } }, select: { createdAt: true, expiresAt: true } });
      if (!isSessionWithinPolicy(session, instant.getTime())) return null;
      const evidence = await client.mfaEvidence.findFirst({ where: { principalId, sessionId, organizationId, environment, action, assuranceLevel: "A1", expiresAt: { gt: instant }, session: { expiresAt: { gt: instant } }, challenge: { principalId, sessionId, organizationId, environment, action, consumedAt: { not: null } } }, include: { challenge: { select: { factorId: true } } }, orderBy: { verifiedAt: "desc" } });
      if (!evidence || evidence.expiresAt > session.expiresAt || evidence.challenge.factorId !== evidence.factorId) return null;
      const factor = await client.mfaFactor.findFirst({ where: { id: evidence.factorId, principalId, status: "ACTIVE", version: evidence.factorVersion }, select: { id: true } });
      const membership = await client.membership.findFirst({ where: { principalId, organizationId, status: "ACTIVE", principal: { status: "ACTIVE", principalType: "INTERNAL" }, organization: { status: "ACTIVE" } }, select: { id: true, updatedAt: true, organization: { select: { updatedAt: true } } } });
      const authorityUnchanged = membership && membership.updatedAt <= evidence.verifiedAt && membership.organization.updatedAt <= evidence.verifiedAt;
      const principal = await client.contractLensPrincipal.findFirst({ where: { id: principalId, status: "ACTIVE", principalType: "INTERNAL" }, select: { id: true } });
      return factor && authorityUnchanged && principal ? { level: "A1", verified: true, expiresAt: evidence.expiresAt, evidenceId: evidence.id } : null;
    } catch { return null; }
  }
  return Object.freeze({ beginEnrollment, confirmEnrollment, issueChallenge, verify, resolveA1, revoke });
}
