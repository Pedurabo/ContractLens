import assert from "node:assert/strict";
import { before } from "node:test";
import { PrismaClient } from "../../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const databaseUrl = process.env.CONTRACTLENS_W3_TEST_DATABASE_URL;
if (!databaseUrl) {
  throw new Error("CONTRACTLENS_W3_TEST_DATABASE_URL is required for W3 PostgreSQL acceptance tests.");
}

let parsedUrl: URL;
try {
  parsedUrl = new URL(databaseUrl);
} catch {
  throw new Error("The W3 acceptance database URL is invalid.");
}

assert.ok(
  parsedUrl.protocol === "postgres:" || parsedUrl.protocol === "postgresql:",
  "W3 acceptance database must use PostgreSQL.",
);
assert.equal(parsedUrl.hostname, "127.0.0.1", "W3 acceptance database must use local loopback.");
assert.equal(parsedUrl.port, "5433", "W3 acceptance database must use port 5433.");
assert.equal(
  parsedUrl.pathname,
  "/contractlens_w3_acceptance_20261212",
  "W3 acceptance tests must use the dedicated W3 database.",
);

process.env.DATABASE_URL = databaseUrl;

const probe = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });
before(async () => {
  try {
    await probe.$connect();
    const identity = await probe.$queryRaw<Array<{ database: string; address: string | null; port: number }>>`
      SELECT current_database() AS database, inet_server_addr()::text AS address, inet_server_port() AS port
    `;
    assert.equal(identity.length, 1);
    assert.equal(identity[0].database, "contractlens_w3_acceptance_20261212");
    const serverAddress = identity[0].address?.split(".").map(Number);
    const privateIpv4 = serverAddress?.length === 4 && serverAddress.every((part) => Number.isInteger(part) && part >= 0 && part <= 255) &&
      (serverAddress[0] === 10 ||
        (serverAddress[0] === 172 && serverAddress[1] >= 16 && serverAddress[1] <= 31) ||
        (serverAddress[0] === 192 && serverAddress[1] === 168) ||
        serverAddress[0] === 127);
    assert.ok(privateIpv4, "W3 PostgreSQL server must resolve to a private IPv4 address.");
    assert.ok(identity[0].port === 5432 || identity[0].port === 5433,
      "W3 PostgreSQL server must use the dedicated test port (5432 in container, 5433 on host).");
  } finally {
    await probe.$disconnect();
  }
});
