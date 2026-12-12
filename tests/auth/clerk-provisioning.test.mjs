import assert from "node:assert/strict";
import { mock, test, beforeEach } from "node:test";

let clerkUser;
let internalUsers;
let principals;
let userCreateCount;
let principalCreateCount;
let metadataUpdateCount;
let metadataUpdateError;
let userCreateError;

const clerkApi = {
  clerkClient: async () => ({
    users: {
      getUser: async () => clerkUser,
      updateUserMetadata: async (_id, params) => {
        metadataUpdateCount++;

        if (metadataUpdateError) {
          throw metadataUpdateError;
        }

        clerkUser.privateMetadata = {
          ...clerkUser.privateMetadata,
          ...params.privateMetadata,
        };

        return clerkUser;
      },
    },
  }),
};

function findUser(id) {
  const user = internalUsers.get(id);
  if (!user) return null;

  return {
    id: user.id,
    email: user.email,
    principal: principals.get(user.id) || null,
  };
}

const prisma = {
  user: {
    findUnique: async ({ where }) => findUser(where.id),

    findFirst: async ({ where }) => {
      const matchingUser = [...internalUsers.values()].find(
        (user) =>
          user.email.toLowerCase() ===
          where.email.equals.toLowerCase(),
      );

      return matchingUser ? { id: matchingUser.id } : null;
    },
  },

  $transaction: async (callback) => callback({
    user: {
      create: async ({ data }) => {
        userCreateCount++;

        if (userCreateError) throw userCreateError;

        if (
          [...internalUsers.values()].some(
            (user) => user.email.toLowerCase() === data.email.toLowerCase(),
          )
        ) {
          throw Object.assign(new Error("Unique constraint"), {
            code: "P2002",
          });
        }

        const user = { ...data };
        internalUsers.set(user.id, user);
        return user;
      },
    },

    contractLensPrincipal: {
      create: async ({ data }) => {
        principalCreateCount++;

        if (principals.has(data.authUserId)) {
          throw Object.assign(new Error("Unique constraint"), {
            code: "P2002",
          });
        }

        principals.set(data.authUserId, { ...data });
        return data;
      },
    },
  }),
};

mock.module("@clerk/nextjs/server", {
  namedExports: clerkApi,
});

mock.module("@/lib/prisma", {
  namedExports: { prisma },
});

const { provisionVerifiedClerkUser } =
  await import("../../lib/auth/clerk-provisioning.ts");

const clerkUserId = "clerk_test_user_123";
const internalUserId = "clerk_user_" +
  (await import("node:crypto")).createHash("sha256")
    .update(clerkUserId)
    .digest("hex");

const principalId = "clerk_principal_" +
  (await import("node:crypto")).createHash("sha256")
    .update(clerkUserId)
    .digest("hex");

function resetFixtures() {
  clerkUser = {
    id: clerkUserId,
    fullName: "Test User",
    firstName: "Test",
    lastName: "User",
    imageUrl: "https://images.example.test/user.png",
    primaryEmailAddressId: "email_1",
    emailAddresses: [{
      id: "email_1",
      emailAddress: "person@example.test",
      verification: { status: "verified" },
    }],
    privateMetadata: {
      unrelatedKey: "preserve-me",
    },
  };

  internalUsers = new Map();
  principals = new Map();
  userCreateCount = 0;
  principalCreateCount = 0;
  metadataUpdateCount = 0;
  metadataUpdateError = null;
  userCreateError = null;
}

beforeEach(resetFixtures);

test("rejects an unverified primary email without creating records", async () => {
  clerkUser.emailAddresses[0].verification.status = "unverified";

  await assert.rejects(
    provisionVerifiedClerkUser(clerkUserId),
    /verified primary email/,
  );

  assert.equal(userCreateCount, 0);
  assert.equal(principalCreateCount, 0);
  assert.equal(metadataUpdateCount, 0);
});

test("provisions a verified new account and preserves unrelated metadata", async () => {
  const result = await provisionVerifiedClerkUser(clerkUserId);

  assert.deepEqual(result, {
    userId: internalUserId,
    principalId,
    created: true,
  });

  assert.equal(userCreateCount, 1);
  assert.equal(principalCreateCount, 1);
  assert.equal(internalUsers.get(internalUserId).emailVerified, true);
  assert.equal(principals.get(internalUserId).status, "ACTIVE");
  assert.equal(
    clerkUser.privateMetadata.contractLensUserId,
    internalUserId,
  );
  assert.equal(clerkUser.privateMetadata.unrelatedKey, "preserve-me");
});

test("retries an existing provisioned identity without duplicate records", async () => {
  await provisionVerifiedClerkUser(clerkUserId);
  const result = await provisionVerifiedClerkUser(clerkUserId);

  assert.equal(result.created, false);
  assert.equal(userCreateCount, 1);
  assert.equal(principalCreateCount, 1);
  assert.equal(metadataUpdateCount, 2);
});

test("rejects a conflicting Clerk private metadata mapping", async () => {
  clerkUser.privateMetadata.contractLensUserId = "another_internal_user";

  await assert.rejects(
    provisionVerifiedClerkUser(clerkUserId),
    /Clerk identity mapping conflict/,
  );

  assert.equal(userCreateCount, 0);
  assert.equal(metadataUpdateCount, 0);
});

test("does not adopt an unrelated account with the same email", async () => {
  internalUsers.set("existing_user", {
    id: "existing_user",
    name: "Existing User",
    email: "Person@Example.test",
    emailVerified: true,
  });

  await assert.rejects(
    provisionVerifiedClerkUser(clerkUserId),
    /Account email is already associated with another internal user\./,
  );

  assert.equal(userCreateCount, 0);
  assert.equal(principalCreateCount, 0);
  assert.equal(metadataUpdateCount, 0);
  assert.equal(
    internalUsers.has("existing_user"),
    true,
  );
});

test("recovers safely when Clerk metadata update fails after database provisioning", async () => {
  metadataUpdateError = new Error("Clerk temporarily unavailable");

  await assert.rejects(
    provisionVerifiedClerkUser(clerkUserId),
    /Clerk temporarily unavailable/,
  );

  assert.equal(userCreateCount, 1);
  assert.equal(principalCreateCount, 1);
  assert.equal(clerkUser.privateMetadata.contractLensUserId, undefined);

  metadataUpdateError = null;

  const result = await provisionVerifiedClerkUser(clerkUserId);

  assert.equal(result.created, false);
  assert.equal(userCreateCount, 1);
  assert.equal(principalCreateCount, 1);
  assert.equal(
    clerkUser.privateMetadata.contractLensUserId,
    internalUserId,
  );
});

test("does not swallow unrelated database errors", async () => {
  userCreateError = new Error("Database unavailable");

  await assert.rejects(
    provisionVerifiedClerkUser(clerkUserId),
    /Database unavailable/,
  );

  assert.equal(metadataUpdateCount, 0);
});