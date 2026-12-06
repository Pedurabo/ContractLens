import { createHash } from "node:crypto";

export function hashEmailVerificationToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

function verificationRecordId(userId) {
  return "contractlens-email-verification:" + userId;
}

/**
 * Store only a hash of the latest outstanding token. A resend replaces the
 * previous hash, making earlier links unusable without storing bearer tokens.
 */
export async function recordEmailVerificationToken(prisma, userId, token, expiresInSeconds) {
  const now = new Date();
  const id = verificationRecordId(userId);
  await prisma.verification.upsert({
    where: { id },
    create: {
      id,
      identifier: userId,
      value: hashEmailVerificationToken(token),
      expiresAt: new Date(now.getTime() + expiresInSeconds * 1000),
      createdAt: now,
      updatedAt: now,
    },
    update: {
      identifier: userId,
      value: hashEmailVerificationToken(token),
      expiresAt: new Date(now.getTime() + expiresInSeconds * 1000),
      updatedAt: now,
    },
  });
}

/**
 * Atomically consume the latest token. A unique row plus deleteMany's
 * conditional count prevents concurrent verification requests from both
 * succeeding. Expired, superseded, malformed and replayed tokens all fail.
 */
export async function consumeEmailVerificationToken(prisma, userId, token) {
  if (!token) throw new Error("Verification token is invalid or expired.");
  const result = await prisma.verification.deleteMany({
    where: {
      id: verificationRecordId(userId),
      identifier: userId,
      value: hashEmailVerificationToken(token),
      expiresAt: { gt: new Date() },
    },
  });
  if (result.count !== 1) {
    throw new Error("Verification token is invalid or expired.");
  }
}

/**
 * Apply a shared, atomic per-account send quota using the existing Better Auth
 * verification table. This works across application instances without adding
 * a schema object or migration. The initial sign-up email counts toward quota.
 */
export async function consumeEmailVerificationSendAllowance(
  prisma,
  userId,
  maxSends = 4,
  windowSeconds = 60,
) {
  const id = "contractlens-email-verification-rate:" + userId;
  const rows = await prisma.$queryRaw`
    INSERT INTO "verification"
      ("id", "identifier", "value", "expiresAt", "createdAt", "updatedAt")
    VALUES
      (${id}, ${userId}, '1', NOW() + (${windowSeconds} * INTERVAL '1 second'), NOW(), NOW())
    ON CONFLICT ("id") DO UPDATE SET
      "value" = CASE
        WHEN "verification"."expiresAt" <= NOW() THEN '1'
        ELSE (CAST("verification"."value" AS INTEGER) + 1)::text
      END,
      "expiresAt" = CASE
        WHEN "verification"."expiresAt" <= NOW()
          THEN NOW() + (${windowSeconds} * INTERVAL '1 second')
        ELSE "verification"."expiresAt"
      END,
      "updatedAt" = NOW()
    RETURNING CAST("value" AS INTEGER) AS count
  `;
  if (!rows?.[0] || Number(rows[0].count) > maxSends) {
    throw new Error("Verification email send limit exceeded.");
  }
}
