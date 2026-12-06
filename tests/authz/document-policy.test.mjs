import test from "node:test";
import assert from "node:assert/strict";
import { evaluateDocumentAccess } from "../../lib/authz/document-policy.mjs";

const NOW = Date.parse("2026-12-07T12:00:00.000Z");

function base(overrides = {}) {
  const principal = {
    id: "principal-1",
    type: "INTERNAL",
    status: "ACTIVE",
    emailVerified: true,
  };
  const membership = {
    id: "membership-1",
    principalId: principal.id,
    organizationId: "org-1",
    role: "MEMBER",
    status: "ACTIVE",
  };
  const organization = {
    id: "org-1",
    status: "ACTIVE",
    defaultWorkspaceId: "workspace-1",
  };
  const workspace = {
    id: "workspace-1",
    organizationId: "org-1",
    status: "ACTIVE",
    isDefault: true,
  };
  const resource = {
    id: "document-1",
    organizationId: "org-1",
    workspaceId: "workspace-1",
    createdByPrincipalId: "creator-2",
    status: "PROCESSED",
    quarantined: false,
  };
  return {
    principal,
    membership,
    organization,
    workspace,
    resource,
    action: "document:read",
    now: NOW,
    ...overrides,
  };
}

function grant(overrides = {}) {
  return {
    id: "grant-1",
    status: "ACTIVE",
    organizationId: "org-1",
    workspaceId: "workspace-1",
    documentId: "document-1",
    recipientPrincipalId: "principal-1",
    grantorAuthorityValid: true,
    actions: ["document:read"],
    startsAt: "2026-12-01T00:00:00.000Z",
    expiresAt: "2027-01-01T00:00:00.000Z",
    revokedAt: null,
    ...overrides,
  };
}

test("Owner can read a processed document in the active default workspace", () => {
  const input = base({
    membership: { ...base().membership, role: "OWNER" },
  });
  assert.deepEqual(evaluateDocumentAccess(input), {
    allowed: true,
    reason: "ORGANIZATION_OWNER_READ",
  });
});

test("creator can read their own document while active membership remains valid", () => {
  const input = base({
    resource: { ...base().resource, createdByPrincipalId: "principal-1" },
  });
  assert.deepEqual(evaluateDocumentAccess(input), {
    allowed: true,
    reason: "CREATOR_READ",
  });
});

test("Admin without an exact grant is denied", () => {
  const input = base({
    membership: { ...base().membership, role: "ADMIN" },
  });
  assert.equal(evaluateDocumentAccess(input).allowed, false);
});

test("Member with one exact active grant is allowed", () => {
  const input = base({ internalGrant: grant() });
  assert.deepEqual(evaluateDocumentAccess(input), {
    allowed: true,
    reason: "EXACT_INTERNAL_RESOURCE_GRANT",
  });
});

test("grant for another document is denied", () => {
  const input = base({ internalGrant: grant({ documentId: "document-other" }) });
  assert.equal(evaluateDocumentAccess(input).allowed, false);
});

test("grant for another recipient is denied", () => {
  const input = base({ internalGrant: grant({ recipientPrincipalId: "principal-other" }) });
  assert.equal(evaluateDocumentAccess(input).allowed, false);
});

test("expired, revoked, inactive or unauthorised grants are denied", async (t) => {
  const cases = [
    ["expired", grant({ expiresAt: "2026-12-07T11:59:59.000Z" })],
    ["revoked", grant({ revokedAt: "2026-12-07T11:00:00.000Z" })],
    ["inactive", grant({ status: "REVOKED" })],
    ["grantor authority not proven", grant({ grantorAuthorityValid: false })],
  ];
  for (const [name, value] of cases) {
    await t.test(name, () => {
      assert.equal(evaluateDocumentAccess(base({ internalGrant: value })).allowed, false);
    });
  }
});

test("Reviewer requires an exact active assignment", () => {
  const input = base({
    membership: { ...base().membership, role: "REVIEWER" },
    action: "document:review",
    assurance: {
      verified: true,
      level: "A1",
      expiresAt: "2026-12-07T13:00:00.000Z",
    },
    assignment: {
      id: "assignment-1",
      status: "ACTIVE",
      organizationId: "org-1",
      workspaceId: "workspace-1",
      documentId: "document-1",
      assigneePrincipalId: "principal-1",
      actions: ["document:review"],
      startsAt: "2026-12-01T00:00:00.000Z",
      expiresAt: "2027-01-01T00:00:00.000Z",
      revokedAt: null,
    },
  });
  assert.deepEqual(evaluateDocumentAccess(input), {
    allowed: true,
    reason: "EXACT_REVIEW_ASSIGNMENT",
  });
});

test("cross-tenant and cross-workspace resources are denied", async (t) => {
  const cases = [
    ["tenant mismatch", { resource: { ...base().resource, organizationId: "org-other" } }],
    ["workspace mismatch", { resource: { ...base().resource, workspaceId: "workspace-other" } }],
    ["workspace not default", { organization: { ...base().organization, defaultWorkspaceId: "workspace-other" } }],
    ["inactive membership", { membership: { ...base().membership, status: "REVOKED" } }],
  ];
  for (const [name, overrides] of cases) {
    await t.test(name, () => {
      assert.equal(evaluateDocumentAccess(base(overrides)).allowed, false);
    });
  }
});

test("unverified or inactive principal is denied", async (t) => {
  for (const principal of [
    { ...base().principal, emailVerified: false },
    { ...base().principal, status: "SUSPENDED" },
  ]) {
    await t.test(JSON.stringify(principal), () => {
      assert.equal(evaluateDocumentAccess(base({ principal })).allowed, false);
    });
  }
});

test("quarantined and unprocessed resources are denied", async (t) => {
  for (const resource of [
    { ...base().resource, quarantined: true },
    { ...base().resource, status: "PROCESSING" },
  ]) {
    await t.test(JSON.stringify(resource), () => {
      assert.equal(evaluateDocumentAccess(base({ resource })).allowed, false);
    });
  }
});

test("Owner and creator read permissions do not imply delete permission", () => {
  const input = base({
    membership: { ...base().membership, role: "OWNER" },
    action: "document:delete",
    assurance: {
      verified: true,
      level: "A2",
      expiresAt: "2026-12-07T13:00:00.000Z",
    },
  });
  assert.equal(evaluateDocumentAccess(input).allowed, false);
});

test("external collaborator can only read the exact recipient-bound shared document", () => {
  const input = base({
    principal: {
      id: "external-1",
      type: "EXTERNAL_COLLABORATOR",
      status: "ACTIVE",
      emailVerified: true,
    },
    membership: null,
    shareGrant: {
      id: "share-1",
      status: "ACTIVE",
      organizationId: "org-1",
      workspaceId: "workspace-1",
      documentId: "document-1",
      recipientPrincipalId: "external-1",
      grantorAuthorityValid: true,
      actions: ["document:read"],
      startsAt: "2026-12-01T00:00:00.000Z",
      expiresAt: "2027-01-01T00:00:00.000Z",
      revokedAt: null,
    },
  });
  assert.deepEqual(evaluateDocumentAccess(input), {
    allowed: true,
    reason: "EXACT_SHARE_GRANT",
  });
});

test("external collaborator cannot use ShareGrant for chat, export or another document", async (t) => {
  const input = base({
    principal: {
      id: "external-1",
      type: "EXTERNAL_COLLABORATOR",
      status: "ACTIVE",
      emailVerified: true,
    },
    membership: null,
    shareGrant: {
      id: "share-1",
      status: "ACTIVE",
      organizationId: "org-1",
      workspaceId: "workspace-1",
      documentId: "document-1",
      recipientPrincipalId: "external-1",
      grantorAuthorityValid: true,
      actions: ["document:read"],
      startsAt: "2026-12-01T00:00:00.000Z",
      expiresAt: "2027-01-01T00:00:00.000Z",
      revokedAt: null,
    },
  });
  for (const [name, overrides] of [
    ["chat action", { action: "chat:read" }],
    ["export action", { action: "document:export" }],
    ["other document", { resource: { ...input.resource, id: "document-other" } }],
  ]) {
    await t.test(name, () => {
      assert.equal(evaluateDocumentAccess({ ...input, ...overrides }).allowed, false);
    });
  }
});

test("assurance-required action fails closed without current verified assurance", async (t) => {
  const cases = [
    ["missing", undefined],
    ["expired", { verified: true, level: "A2", expiresAt: "2026-12-07T11:59:59.000Z" }],
    ["insufficient", { verified: true, level: "A1", expiresAt: "2026-12-07T13:00:00.000Z" }],
    ["unverified", { verified: false, level: "A2", expiresAt: "2026-12-07T13:00:00.000Z" }],
  ];
  for (const [name, assurance] of cases) {
    await t.test(name, () => {
      const input = base({
        action: "document:delete",
        assurance,
        membership: { ...base().membership, role: "ADMIN" },
        internalGrant: grant({ actions: ["document:delete"] }),
      });
      assert.equal(evaluateDocumentAccess(input).allowed, false);
    });
  }
});

test("invalid dates and unsupported actions fail closed", () => {
  assert.equal(
    evaluateDocumentAccess(base({ internalGrant: grant({ expiresAt: "not-a-date" }) })).allowed,
    false,
  );
  assert.equal(evaluateDocumentAccess(base({ action: "document:download" })).allowed, false);
});
