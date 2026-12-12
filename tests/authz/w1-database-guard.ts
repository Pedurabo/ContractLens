import assert from "node:assert/strict";
import { before } from "node:test";
import { PrismaClient } from "../../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const databaseUrl = process.env.CONTRACTLENS_W1_TEST_DATABASE_URL;

if (!databaseUrl) {
  throw new Error(
    "CONTRACTLENS_W1_TEST_DATABASE_URL is required for W1 authorization database tests."
  );
}

let parsedUrl: URL;

try {
  parsedUrl = new URL(databaseUrl);
} catch {
  throw new Error("The W1 acceptance database URL is invalid.");
}

assert.ok(
  parsedUrl.protocol === "postgres:" || parsedUrl.protocol === "postgresql:",
  "W1 database must use PostgreSQL."
);
assert.equal(parsedUrl.hostname, "127.0.0.1", "W1 database must use local loopback.");
assert.equal(parsedUrl.port, "5433", "W1 database must use port 5433.");
assert.equal(
  parsedUrl.pathname,
  "/contractlens_w1_acceptance_20261212",
  "W1 database must be the dedicated acceptance database."
);

// Set the shared Prisma client's target before test modules initialize it.
process.env.DATABASE_URL = databaseUrl;

const probe = new PrismaClient({
  adapter: new PrismaPg({ connectionString: databaseUrl }),
});

before(async () => {
  try {
    await probe.$connect();

    const identity = await probe.$queryRaw<
      Array<{ database: string; address: string | null; port: number }>
    >`
      SELECT
        current_database() AS database,
        inet_server_addr()::text AS address,
        inet_server_port() AS port
    `;

    assert.equal(identity.length, 1, "Could not establish database identity.");
    assert.equal(
      identity[0].database,
      "contractlens_w1_acceptance_20261212",
      "Connected database is not the W1 acceptance database."
    );
    assert.ok(
      identity[0].address === "127.0.0.1" ||
        identity[0].address === "127.0.0.1/32",
      "Connected PostgreSQL server is not the expected local loopback."
    );
    assert.equal(identity[0].port, 5433, "Connected PostgreSQL server is not on port 5433.");
  } finally {
    await probe.$disconnect();
  }
});