import test from "node:test";
import assert from "node:assert/strict";
import {
  consumeEmailVerificationToken,
  hashEmailVerificationToken,
  recordEmailVerificationToken,
} from "../../lib/auth/verification-token.mjs";

test("stores only a one-way token hash and replaces the outstanding token on resend", async () => {
  const writes = [];
  const prisma = {
    verification: {
      upsert: async (args) => writes.push(args),
    },
  };

  await recordEmailVerificationToken(prisma, "user-1", "first-token", 3600);
  await recordEmailVerificationToken(prisma, "user-1", "second-token", 3600);

  assert.equal(writes.length, 2);
  assert.equal(writes[0].create.value, hashEmailVerificationToken("first-token"));
  assert.equal(writes[1].update.value, hashEmailVerificationToken("second-token"));
  assert.notEqual(writes[1].update.value, "second-token");
  assert.equal(writes[1].where.id, "contractlens-email-verification:user-1");
});

test("atomically consumes only the matching, unexpired latest token", async () => {
  let query;
  const prisma = {
    verification: {
      deleteMany: async (args) => {
        query = args;
        return { count: 1 };
      },
    },
  };

  await consumeEmailVerificationToken(prisma, "user-1", "valid-token");
  assert.equal(query.where.id, "contractlens-email-verification:user-1");
  assert.equal(query.where.identifier, "user-1");
  assert.equal(query.where.value, hashEmailVerificationToken("valid-token"));
  assert.ok(query.where.expiresAt.gt instanceof Date);
});

test("rejects replayed, superseded, expired, or missing tokens", async () => {
  const prisma = {
    verification: {
      deleteMany: async () => ({ count: 0 }),
    },
  };

  await assert.rejects(
    consumeEmailVerificationToken(prisma, "user-1", "replayed-token"),
    /invalid or expired/,
  );
  await assert.rejects(
    consumeEmailVerificationToken(prisma, "user-1", ""),
    /invalid or expired/,
  );
});
