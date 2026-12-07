import test from "node:test";
import assert from "node:assert/strict";
import { evaluateDocumentCreation } from "../../lib/authz/document-creation-policy.mjs";

const NOW = Date.parse("2026-12-07T12:00:00.000Z");

function base(overrides = {}) {
  return {
    principal: {
      id: "principal-1",
      type: "INTERNAL",
      status: "ACTIVE",
      emailVerified: true,
    },
    membership: {
      id: "membership-1",
      principalId: "principal-1",
      organizationId: "org-1",
      role: "MEMBER",
      status: "ACTIVE",
    },
    organization: {
      id: "org-1",
      status: "ACTIVE",
      defaultWorkspaceId: "workspace-1",
    },
    workspace: {
      id: "workspace-1",
      organizationId: "org-1",
      status: "ACTIVE",
      isDefault: true,
    },
    assurance: {
      verified: true,
      level: "A1",
      expiresAt: "2026-12-07T13:00:00.000Z",
    },
    now: NOW,
    ...overrides,
  };
}

test("Owner, Admin and Member may create documents in the active default workspace", async (t) => {
  for (const role of ["OWNER", "ADMIN", "MEMBER"]) {
    await t.test(role, () => {
      const input = base({ membership: { ...base().membership, role } });
      assert.deepEqual(evaluateDocumentCreation(input), {
        allowed: true,
        reason: "AUTHORIZED_DOCUMENT_CREATION",
      });
    });
  }
});

test("Reviewer and External Collaborator cannot create documents", async (t) => {
  const cases = [
    ["Reviewer", {
      membership: { ...base().membership, role: "REVIEWER" },
    }],
    ["External Collaborator", {
      principal: {
        id: "external-1",
        type: "EXTERNAL_COLLABORATOR",
        status: "ACTIVE",
        emailVerified: true,
      },
      membership: null,
    }],
  ];

  for (const [name, overrides] of cases) {
    await t.test(name, () => {
      const result = evaluateDocumentCreation(base(overrides));
      assert.equal(result.allowed, false);
      assert.equal(
        result.reason,
        name === "External Collaborator"
          ? "INVALID_INTERNAL_PRINCIPAL"
          : "DOCUMENT_CREATION_ROLE_NOT_PERMITTED",
      );
    });
  }
});

test("creation requires fresh verified A1 assurance", async (t) => {
  const cases = [
    ["missing", undefined],
    ["unverified", { verified: false, level: "A1", expiresAt: "2026-12-07T13:00:00.000Z" }],
    ["insufficient", { verified: true, level: "A0", expiresAt: "2026-12-07T13:00:00.000Z" }],
    ["expired", { verified: true, level: "A1", expiresAt: "2026-12-07T11:59:59.000Z" }],
    ["invalid expiry", { verified: true, level: "A1", expiresAt: "not-a-date" }],
  ];

  for (const [name, assurance] of cases) {
    await t.test(name, () => {
      const result = evaluateDocumentCreation(base({ assurance }));
      assert.equal(result.allowed, false);
      assert.equal(result.reason, "A1_ASSURANCE_REQUIRED");
    });
  }
});

test("denies inactive or mismatched principal and membership", async (t) => {
  const cases = [
    ["unverified principal", { principal: { ...base().principal, emailVerified: false } }],
    ["inactive principal", { principal: { ...base().principal, status: "SUSPENDED" } }],
    ["inactive membership", { membership: { ...base().membership, status: "REVOKED" } }],
    ["wrong principal", { membership: { ...base().membership, principalId: "principal-other" } }],
    ["unsupported role", { membership: { ...base().membership, role: "BILLING_OPERATOR" } }],
  ];

  for (const [name, overrides] of cases) {
    await t.test(name, () => {
      assert.equal(evaluateDocumentCreation(base(overrides)).allowed, false);
    });
  }
});

test("denies inactive or mismatched organization and workspace", async (t) => {
  const cases = [
    ["inactive organization", { organization: { ...base().organization, status: "SUSPENDED" } }],
    ["wrong organization", { organization: { ...base().organization, id: "org-other" } }],
    ["inactive workspace", { workspace: { ...base().workspace, status: "SUSPENDED" } }],
    ["non-default workspace", { workspace: { ...base().workspace, isDefault: false } }],
    ["workspace belongs to another tenant", { workspace: { ...base().workspace, organizationId: "org-other" } }],
    ["organization points to another default workspace", {
      organization: { ...base().organization, defaultWorkspaceId: "workspace-other" },
    }],
  ];

  for (const [name, overrides] of cases) {
    await t.test(name, () => {
      assert.equal(evaluateDocumentCreation(base(overrides)).allowed, false);
    });
  }
});
