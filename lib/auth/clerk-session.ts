import "server-only";

import { createHmac, randomUUID } from "node:crypto";
import { auth, clerkClient } from "@clerk/nextjs/server";

import { isSessionWithinPolicy } from "@/lib/auth/session-policy";

const ABSOLUTE_SESSION_LIFETIME_MS = 12 * 60 * 60 * 1000;
const INACTIVITY_TIMEOUT_MS = 60 * 60 * 1000;

export type ClerkAuthenticatedPrincipal = {
  id: string;
  authUserId: string;
  sessionId: string;
};

function getCorrelationToken(clerkSessionId: string): string {
  const secret = process.env.CLERK_SESSION_CORRELATION_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error("Clerk session correlation is not configured.");
  }

  return `clerk:v1:${createHmac("sha256", secret)
    .update(clerkSessionId)
    .digest("hex")}`;
}

export async function getClerkAuthenticatedPrincipal():
  Promise<ClerkAuthenticatedPrincipal | null> {
  const diagnosticsEnabled = process.env.W3_RUNTIME_DIAGNOSTICS === "1";
  const authStartedAt = performance.now();

  if (diagnosticsEnabled) {
    console.info("[W3 Auth trace] clerk-auth.start");
  }

  let clerkAuth: Awaited<ReturnType<typeof auth>>;

  try {
    clerkAuth = await auth();
  } catch (error) {
    if (diagnosticsEnabled) {
      const errorType = error instanceof Error ? error.name : typeof error;
      console.error(
        `[W3 Auth trace] clerk-auth.error elapsedMs=${Math.round(performance.now() - authStartedAt)} errorType=${errorType}`,
      );
    }

    throw error;
  }

  if (diagnosticsEnabled) {
    console.info(
      `[W3 Auth trace] clerk-auth.complete elapsedMs=${Math.round(performance.now() - authStartedAt)} authenticated=${Boolean(clerkAuth.userId && clerkAuth.sessionId)}`,
    );
  }

  if (!clerkAuth.userId || !clerkAuth.sessionId) return null;

  const client = await clerkClient();

  // Re-check the authoritative Clerk session status.
  const clerkSession = await client.sessions.getSession(
    clerkAuth.sessionId,
  );

  if (clerkSession.status !== "active") return null;

  const createdAt = new Date(clerkSession.createdAt);
  const clerkExpiry = new Date(clerkSession.expireAt);
  const lastActiveAtMs = clerkSession.lastActiveAt;
  const now = new Date();
  const nowMs = now.getTime();

  if (
    !Number.isFinite(createdAt.getTime()) ||
    !Number.isFinite(clerkExpiry.getTime()) ||
    !Number.isFinite(lastActiveAtMs) ||
    createdAt.getTime() > nowMs ||
    lastActiveAtMs > nowMs ||
    nowMs - lastActiveAtMs > INACTIVITY_TIMEOUT_MS ||
    clerkExpiry.getTime() <= nowMs
  ) {
    return null;
  }

  const absoluteExpiry = new Date(
    createdAt.getTime() + ABSOLUTE_SESSION_LIFETIME_MS,
  );

  const expiresAt =
    clerkExpiry.getTime() < absoluteExpiry.getTime()
      ? clerkExpiry
      : absoluteExpiry;

  if (expiresAt.getTime() <= now.getTime()) return null;

  const clerkUser = await client.users.getUser(clerkAuth.userId);

  const primaryEmail = clerkUser.emailAddresses.find(
    (address) => address.id === clerkUser.primaryEmailAddressId,
  );

  if (primaryEmail?.verification?.status !== "verified") return null;

  // This value must be assigned by a trusted account-linking process.
  const privateMetadata = clerkUser.privateMetadata as Record<
    string,
    unknown
  >;

  const internalUserId = privateMetadata.contractLensUserId;

  if (
    typeof internalUserId !== "string" ||
    internalUserId.length === 0
  ) {
    return null;
  }

  // Load the database client only when an authenticated request reaches persistence.
  // This keeps route modules importable during builds without DATABASE_URL.
  const { prisma } = await import("@/lib/prisma");

  const user = await prisma.user.findUnique({
    where: { id: internalUserId },
    select: { id: true, email: true },
  });

  if (!user) return null;

  // Require the verified Clerk email to agree with the existing account.
  if (
    user.email.trim().toLowerCase() !==
    primaryEmail.emailAddress.trim().toLowerCase()
  ) {
    return null;
  }

  const principal = await prisma.contractLensPrincipal.findUnique({
    where: { authUserId: user.id },
    select: { id: true, status: true, principalType: true },
  });

  if (
    !principal ||
    principal.status !== "ACTIVE" ||
    principal.principalType !== "INTERNAL"
  ) {
    return null;
  }

  const token = getCorrelationToken(clerkAuth.sessionId);

  let internalSession = await prisma.session.findUnique({
    where: { token },
    select: {
      id: true,
      userId: true,
      createdAt: true,
      expiresAt: true,
    },
  });

  if (internalSession && internalSession.userId !== user.id) {
    return null;
  }

  if (!internalSession) {
    try {
      internalSession = await prisma.session.create({
        data: {
          id: randomUUID(),
          token,
          userId: user.id,
          createdAt,
          updatedAt: now,
          expiresAt,
        },
        select: {
          id: true,
          userId: true,
          createdAt: true,
          expiresAt: true,
        },
      });
    } catch (error) {
      // Only a unique-constraint race is recoverable here.
      if (
        !error ||
        typeof error !== "object" ||
        !("code" in error) ||
        error.code !== "P2002"
      ) {
        throw error;
      }

      internalSession = await prisma.session.findUnique({
        where: { token },
        select: {
          id: true,
          userId: true,
          createdAt: true,
          expiresAt: true,
        },
      });
    }
  }

  if (
    !internalSession ||
    internalSession.userId !== user.id ||
    internalSession.createdAt.getTime() !== createdAt.getTime() ||
    !isSessionWithinPolicy(internalSession)
  ) {
    return null;
  }

  // Never extend a session beyond the Clerk expiry or the 12-hour limit.
  if (internalSession.expiresAt.getTime() > expiresAt.getTime()) {
    internalSession = await prisma.session.update({
      where: { id: internalSession.id },
      data: { expiresAt },
      select: {
        id: true,
        userId: true,
        createdAt: true,
        expiresAt: true,
      },
    });
  }

  if (!isSessionWithinPolicy(internalSession)) return null;

  return {
    id: principal.id,
    authUserId: user.id,
    sessionId: internalSession.id,
  };
}
