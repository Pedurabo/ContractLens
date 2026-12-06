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
