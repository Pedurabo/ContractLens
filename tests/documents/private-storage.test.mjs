import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createPrivateObjectStorage, validateDocumentContent } from "../../lib/documents/s3-private-storage.mjs";

const env = {
  OBJECT_STORAGE_ENDPOINT: "https://objects.example.test",
  OBJECT_STORAGE_BUCKET: "private-contracts",
  OBJECT_STORAGE_REGION: "us-east-1",
  OBJECT_STORAGE_ACCESS_KEY_ID: "test-access",
  OBJECT_STORAGE_SECRET_ACCESS_KEY: "test-secret",
  NODE_ENV: "production",
};
const digest = (bytes) => createHash("sha256").update(bytes).digest("hex");

test("signs tenant scoped private upload, verifies retrieved bytes, and deletes the same object", async () => {
  const bytes = Buffer.from("%PDF-1.7 example bytes");
  const calls = [];
  const storage = createPrivateObjectStorage({
    env,
    uuid: () => "123e4567-e89b-12d3-a456-426614174000",
    clock: () => new Date("2026-12-08T12:00:00.000Z"),
    fetchImpl: async (url, init) => {
      calls.push({ url: String(url), init });
      if (init.method === "GET") return new Response(bytes, { headers: { "x-amz-meta-sha256": digest(bytes) } });
      return new Response(null, { status: init.method === "PUT" ? 200 : 204 });
    },
  });

  const ref = await storage.put({ organizationId: "org_1", documentId: "doc_1", bytes, contentType: "application/pdf" });
  assert.equal(ref.checksum, digest(bytes));
  assert.match(calls[0].init.headers.authorization, /^AWS4-HMAC-SHA256 /);
  assert.equal(calls[0].init.headers["x-amz-meta-sha256"], digest(bytes));
  assert.match(calls[0].url, /organizations\/org_1\/documents\/doc_1\//);
  assert.deepEqual(await storage.get(ref), new Uint8Array(bytes));
  assert.equal(await storage.delete(ref), true);
  assert.deepEqual(calls.map(({ init }) => init.method), ["PUT", "GET", "DELETE"]);
});

test("rejects malformed tenant identity, missing configuration, storage failures, and corrupted retrieval", async () => {
  const bytes = Buffer.from("bytes");
  const storage = createPrivateObjectStorage({ env, fetchImpl: async () => new Response("failure", { status: 503 }) });
  await assert.rejects(storage.put({ organizationId: "../other", documentId: "doc", bytes, contentType: "application/pdf" }), /Invalid tenant-bound/);
  await assert.rejects(createPrivateObjectStorage({ env: {} }).put({ organizationId: "org", documentId: "doc", bytes, contentType: "application/pdf" }), /Missing storage configuration/);
  await assert.rejects(storage.put({ organizationId: "org", documentId: "doc", bytes, contentType: "application/pdf" }), /status 503/);

  const corrupt = createPrivateObjectStorage({
    env,
    fetchImpl: async () => new Response("changed", { headers: { "x-amz-meta-sha256": digest(Buffer.from("original")) } }),
  });
  await assert.rejects(corrupt.get({ organizationId: "org", documentId: "doc", id: "123e4567-e89b-12d3-a456-426614174000", checksum: digest(Buffer.from("original")) }), /integrity verification failed/);
});

test("DELETE treats an already absent object as successful idempotent cleanup", async () => {
  const storage = createPrivateObjectStorage({
    env,
    fetchImpl: async (_url, init) => new Response(null, {
      status: init.method === "DELETE" ? 404 : 200,
    }),
  });

  assert.equal(await storage.delete({
    organizationId: "org_1",
    documentId: "doc_1",
    id: "123e4567-e89b-12d3-a456-426614174000",
  }), true);
});

test("checks file signatures independently of names and client MIME claims", () => {
  assert.equal(validateDocumentContent(Buffer.from("%PDF-1.7 data"), "application/pdf"), true);
  assert.equal(validateDocumentContent(Buffer.from("plain text with a .pdf name"), "application/pdf"), false);
  assert.equal(validateDocumentContent(Buffer.from([0x50, 0x4b, 0x03, 0x04, 0, 0, 0, 0]), "application/vnd.openxmlformats-officedocument.wordprocessingml.document"), true);
  assert.equal(validateDocumentContent(Buffer.from("%PDF-1.7 data"), "text/plain"), false);
});
