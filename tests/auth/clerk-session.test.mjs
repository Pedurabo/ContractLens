import assert from "node:assert/strict";
import { mock, test, beforeEach } from "node:test";

let authValue;
let clerkSession;
let clerkUser;
let databaseUser;
let databasePrincipal;
let existingSession;
let createdSession;
let createError;
let sessionLookupCount;

const now = Date.now();
const createdAt = new Date(now - 5 * 60 * 1000);
const expiresAt = new Date(now + 30 * 60 * 1000);

const clerkApi = {
  auth: async () => authValue,
  clerkClient: async () => ({
    sessions: {
      getSession: async () => clerkSession,
    },
    users: {
      getUser: async () => clerkUser,
    },
  }),
};

const prisma = {
  user: {
    findUnique: async () => databaseUser,
  },
  contractLensPrincipal: {
    findUnique: async () => databasePrincipal,
  },
  session: {
    findUnique: async () => {
      sessionLookupCount++;
      return existingSession;
    },
    create: async ({ data }) => {
      if (createError) throw createError;
      createdSession = {
        ...data,
        createdAt: new Date(data.createdAt),
        expiresAt: new Date(data.expiresAt),
      };
      return createdSession;
    },
    update: async ({ data }) => {
      existingSession = { ...existingSession, ...data };
      return existingSession;
    },
  },
};

mock.module("@clerk/nextjs/server", {
  namedExports: clerkApi,
});

mock.module("@/lib/prisma", {
  namedExports: { prisma },
});

process.env.CLERK_SESSION_CORRELATION_SECRET =
  "test-only-clerk-correlation-secret-at-least-32-characters";

const { getClerkAuthenticatedPrincipal } =
  await import("../../lib/auth/clerk-session.ts");

function resetFixtures() {
  authValue = {
    userId: "clerk_user_1",
    sessionId: "clerk_session_1",
  };

  clerkSession = {
    status: "active",
    createdAt: createdAt.getTime(),
    expireAt: expiresAt.getTime(),
    lastActiveAt: Date.now(),
  };

  clerkUser = {
    emailAddresses: [{
      id: "email_1",
      emailAddress: "person@example.com",
      verification: { status: "verified" },
    }],
    primaryEmailAddressId: "email_1",
    privateMetadata: {
      contractLensUserId: "internal_user_1",
    },
  };

  databaseUser = {
    id: "internal_user_1",
    email: "person@example.com",
  };

  databasePrincipal = {
    id: "principal_1",
    status: "ACTIVE",
    principalType: "INTERNAL",
  };

  existingSession = null;
  createdSession = null;
  createError = null;
  sessionLookupCount = 0;

  // Restore the default lookup mock before every test.
  prisma.session.findUnique = async () => {
    sessionLookupCount++;
    return existingSession;
  };
}

beforeEach(resetFixtures);

test("rejects requests without a Clerk user or session", async () => {
  authValue = { userId: null, sessionId: null };

  assert.equal(await getClerkAuthenticatedPrincipal(), null);
});

test("rejects inactive Clerk sessions", async () => {
  clerkSession.status = "revoked";

  assert.equal(await getClerkAuthenticatedPrincipal(), null);
});

test("rejects unverified primary email addresses", async () => {
  clerkUser.emailAddresses[0].verification.status = "unverified";

  assert.equal(await getClerkAuthenticatedPrincipal(), null);
});

test("rejects missing trusted internal account mappings", async () => {
  clerkUser.privateMetadata = {};

  assert.equal(await getClerkAuthenticatedPrincipal(), null);
});

test("rejects mismatched account email addresses", async () => {
  databaseUser.email = "different@example.com";

  assert.equal(await getClerkAuthenticatedPrincipal(), null);
});

test("rejects inactive or non-internal principals", async () => {
  databasePrincipal.status = "SUSPENDED";

  assert.equal(await getClerkAuthenticatedPrincipal(), null);
});

test("rejects sessions exceeding the inactivity limit", async () => {
  clerkSession.lastActiveAt =
    Date.now() - 61 * 60 * 1000;

  assert.equal(await getClerkAuthenticatedPrincipal(), null);
});

test("creates an internal session using a namespaced Clerk token", async () => {
  const result = await getClerkAuthenticatedPrincipal();

  assert.deepEqual(result, {
    id: "principal_1",
    authUserId: "internal_user_1",
    sessionId: createdSession.id,
  });

  assert.match(createdSession.token, /^clerk:v1:[a-f0-9]{64}$/);
  assert.equal(createdSession.userId, "internal_user_1");
  assert.equal(
    createdSession.createdAt.getTime(),
    createdAt.getTime(),
  );
});

test("rejects an existing internal session belonging to another user", async () => {
  existingSession = {
    id: "session_1",
    userId: "another_user",
    createdAt,
    expiresAt,
  };

  assert.equal(await getClerkAuthenticatedPrincipal(), null);
});

test("rejects an existing session with a mismatched creation timestamp", async () => {
  existingSession = {
    id: "session_1",
    userId: "internal_user_1",
    createdAt: new Date(createdAt.getTime() + 1000),
    expiresAt,
  };

  assert.equal(await getClerkAuthenticatedPrincipal(), null);
});

test("retries lookup after a Prisma unique-constraint conflict", async () => {
  const expectedSession = {
    id: "concurrent_session",
    userId: "internal_user_1",
    createdAt,
    expiresAt,
  };

  let lookups = 0;

  prisma.session.findUnique = async () => {
    lookups++;
    return lookups === 1 ? null : expectedSession;
  };

  createError = Object.assign(
    new Error("Unique constraint conflict"),
    { code: "P2002" },
  );

  const result = await getClerkAuthenticatedPrincipal();

  assert.equal(result?.sessionId, "concurrent_session");
  assert.equal(lookups, 2);
});

test("does not swallow unrelated database creation errors", async () => {
  createError = new Error("Database unavailable");

  await assert.rejects(
    getClerkAuthenticatedPrincipal(),
    /Database unavailable/,
  );
});

test("rejects expired Clerk sessions", async () => {
  clerkSession.expireAt = Date.now() - 1000;

  assert.equal(await getClerkAuthenticatedPrincipal(), null);
});