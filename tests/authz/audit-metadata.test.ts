import test from "node:test";
import assert from "node:assert/strict";
import { validateAuthorizationAuditMetadata as validate } from "../../lib/authz/audit-metadata";

test("accepts the existing policy-version metadata", () => {
  assert.deepEqual(validate({ policyVersion: "p1-f2-v1" }), {
    policyVersion: "p1-f2-v1",
  });
});

test("accepts existing authorization paths", () => {
  for (const authorizationPath of [
    "SHARE_GRANT",
    "INTERNAL_TENANT",
    "UNSUPPORTED_PRINCIPAL",
  ]) {
    assert.doesNotThrow(() => validate({ authorizationPath }));
  }
});

test("accepts existing document-list count metadata", () => {
  assert.doesNotThrow(() => validate({
    policyVersion: "p1-f2-v1",
    authorizationPath: "INTERNAL_TENANT",
    visibleDocumentCount: 0,
  }));
  assert.doesNotThrow(() => validate({ visibleDocumentCount: 125 }));
});

test("accepts existing chat-history lineage metadata", () => {
  assert.doesNotThrow(() => validate({
    policyVersion: "p1-f2-v1",
    parentDocumentId: "cm123456789abcdef",
    lineageValidated: true,
    authorizationReason: "EXACT_INTERNAL_RESOURCE_GRANT",
  }));
});

test("accepts machine-readable authorization policy reasons", () => {
  for (const reason of [
    "EXACT_SHARE_GRANT",
    "ORGANIZATION_OWNER_READ",
    "CREATOR_READ",
    "EXACT_REVIEW_ASSIGNMENT",
    "EXACT_INTERNAL_RESOURCE_GRANT",
    "EXPLICIT_RESOURCE_PERMISSION_REQUIRED",
    "AUTHORITATIVE_TENANT_CONTEXT_UNAVAILABLE",
    "RESOURCE_NOT_FOUND",
  ]) {
    assert.doesNotThrow(() =>
      validate({ authorizationReason: reason }),
    );
  }
});

test("rejects unknown metadata keys", () => {
  assert.throws(
    () => validate({ email: "person@example.com" }),
    /Invalid authorization audit metadata/,
  );
});

test("rejects nested objects and arrays", () => {
  assert.throws(
    () => validate({ extra: { secret: "value" } }),
    /Invalid authorization audit metadata/,
  );
  assert.throws(
    () => validate({ extra: ["value"] }),
    /Invalid authorization audit metadata/,
  );
});

test("rejects unrestricted text and sensitive-looking values", () => {
  for (const value of [
    "contract excerpt",
    "Bearer secret-token",
    "document contents",
    "person@example.com",
    "authorization failed because the user said something",
  ]) {
    assert.throws(
      () => validate({ authorizationReason: value }),
      /Invalid authorization audit metadata/,
    );
  }
});

test("rejects invalid scalar types", () => {
  assert.throws(() => validate({ lineageValidated: "true" }));
  assert.throws(() => validate({ visibleDocumentCount: "4" }));
  assert.throws(() => validate({ parentDocumentId: 42 }));
  assert.throws(() => validate({ authorizationPath: false }));
});

test("rejects invalid and oversized values", () => {
  assert.throws(() => validate({ visibleDocumentCount: -1 }));
  assert.throws(() => validate({ visibleDocumentCount: 1.5 }));
  assert.throws(() => validate({ visibleDocumentCount: 1_000_001 }));
  assert.throws(() => validate({ parentDocumentId: "bad id with spaces" }));
  assert.throws(() => validate({ parentDocumentId: "x".repeat(129) }));
  assert.throws(() => validate({ authorizationReason: "A".repeat(65) }));
});

test("rejects null and empty metadata; permits omitted metadata", () => {
  assert.equal(validate(undefined), undefined);
  assert.throws(() => validate(null as never));
  assert.throws(() => validate({}));
});

test("does not expose rejected values in its error message", () => {
  const secret = "sensitive-contract-text-123";
  assert.throws(
    () => validate({ authorizationReason: secret }),
    (error: unknown) => {
      assert.ok(error instanceof Error);
      assert.equal(error.message.includes(secret), false);
      return true;
    },
  );
});