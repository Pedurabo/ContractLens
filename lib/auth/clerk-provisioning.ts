import "server-only";

import { createHash } from "node:crypto";
import { clerkClient } from "@clerk/nextjs/server";


type ProvisioningResult = {
  userId: string;
  principalId: string;
  created: boolean;
};

function stableId(prefix: string, clerkUserId: string): string {
  const digest = createHash("sha256")
    .update(clerkUserId)
    .digest("hex");

  return `${prefix}_${digest}`;
}

function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

function getVerifiedPrimaryEmail(user: {
  primaryEmailAddressId: string | null;
  emailAddresses: Array<{
    id: string;
    emailAddress: string;
    verification?: { status?: string } | null;
  }>;
}): string | null {
  const primary = user.emailAddresses.find(
    (email) => email.id === user.primaryEmailAddressId,
  );

  if (!primary || primary.verification?.status !== "verified") {
    return null;
  }

  return primary.emailAddress.trim();
}

function getDisplayName(
  user: {
    fullName: string | null;
    firstName: string | null;
    lastName: string | null;
  },
  email: string,
): string {
  const name =
    user.fullName?.trim() ||
    [user.firstName, user.lastName].filter(Boolean).join(" ").trim();

  return name || email.split("@")[0] || "ContractLens user";
}

export async function provisionVerifiedClerkUser(
  clerkUserId: string,
): Promise<ProvisioningResult> {
  if (!clerkUserId || typeof clerkUserId !== "string") {
    throw new Error("Clerk identity is invalid.");
  }

  const client = await clerkClient();
  const { prisma } = await import("@/lib/prisma");
  const clerkUser = await client.users.getUser(clerkUserId);
  const email = getVerifiedPrimaryEmail(clerkUser);

  if (!email) {
    throw new Error("A verified primary email is required.");
  }

  const normalizedEmail = normalizeEmail(email);
  const userId = stableId("clerk_user", clerkUserId);
  const principalId = stableId("clerk_principal", clerkUserId);

  const metadataUserId =
    clerkUser.privateMetadata.contractLensUserId;

  if (metadataUserId !== undefined && metadataUserId !== userId) {
    throw new Error("Clerk identity mapping conflict.");
  }

  const select = {
    id: true,
    email: true,
    principal: {
      select: {
        id: true,
        status: true,
        principalType: true,
      },
    },
  } as const;

  // Do not adopt an account based only on an email match.
  // PostgreSQL's ordinary unique constraint may be case-sensitive.
  const existingEmailOwner = await prisma.user.findFirst({
    where: {
      email: {
        equals: email,
        mode: "insensitive",
      },
    },
    select: { id: true },
  });

  if (existingEmailOwner && existingEmailOwner.id !== userId) {
    throw new Error("Account email is already associated with another internal user.");
  }

  let internalUser = await prisma.user.findUnique({
    where: { id: userId },
    select,
  });

  let created = false;

  if (internalUser) {
    if (
      normalizeEmail(internalUser.email) !== normalizedEmail ||
      internalUser.principal?.id !== principalId ||
      internalUser.principal.status !== "ACTIVE" ||
      internalUser.principal.principalType !== "INTERNAL"
    ) {
      throw new Error("Internal account mapping conflict.");
    }
  } else {
    try {
      await prisma.$transaction(async (tx) => {
        await tx.user.create({
          data: {
            id: userId,
            name: getDisplayName(clerkUser, email),
            email,
            emailVerified: true,
            image: clerkUser.imageUrl || null,
          },
        });

        await tx.contractLensPrincipal.create({
          data: {
            id: principalId,
            authUserId: userId,
            principalType: "INTERNAL",
            status: "ACTIVE",
          },
        });
      });

      created = true;
    } catch (error) {
      if (
        !error ||
        typeof error !== "object" ||
        !("code" in error) ||
        error.code !== "P2002"
      ) {
        throw error;
      }

      // Recover only if another request created this exact deterministic ID.
      internalUser = await prisma.user.findUnique({
        where: { id: userId },
        select,
      });

      if (
        !internalUser ||
        normalizeEmail(internalUser.email) !== normalizedEmail ||
        internalUser.principal?.id !== principalId ||
        internalUser.principal.status !== "ACTIVE" ||
        internalUser.principal.principalType !== "INTERNAL"
      ) {
        throw new Error("Account provisioning conflict.");
      }
    }
  }

  const updatedClerkUser = await client.users.updateUserMetadata(
    clerkUserId,
    {
      privateMetadata: {
        contractLensUserId: userId,
      },
    },
  );

  if (
    updatedClerkUser.privateMetadata.contractLensUserId !== userId
  ) {
    throw new Error("Clerk account mapping could not be confirmed.");
  }

  return {
    userId,
    principalId,
    created,
  };
}