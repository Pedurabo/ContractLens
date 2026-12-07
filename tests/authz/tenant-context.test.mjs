import test from "node:test";
import assert from "node:assert/strict";
import { resolveInternalTenantContext } from "../../lib/authz/tenant-context.mjs";

function fixture(overrides = {}) {
  const principal = {
    id: "principal-1",
    authUserId: "auth-user-1",
    sessionId: "session-1",
    type: "INTERNAL",
    status: "ACTIVE",
    emailVerified: true,
  };
  const memberships = [{
    id: "membership-1",
    principalId: "principal-1",
    organizationId: "org-1",
    role: "MEMBER",
    status: "ACTIVE",
  }];
  const organizations = [{
    id: "org-1",
    status: "ACTIVE",
    defaultWorkspaceId: "workspace-1",
  }];
  const workspaces = [{
    id: "workspace-1",
    organizationId: "org-1",
    status: "ACTIVE",
    isDefault: true,
  }];
  return { principal, memberships, organizations, workspaces, ...overrides };
}

test("resolves one active membership and its persisted default workspace", () => {
  const result = resolveInternalTenantContext(fixture());
  assert.equal(result.allowed, true);
  assert.equal(result.context.organizationId, "org-1");
  assert.equal(result.context.workspaceId, "workspace-1");
  assert.equal(result.context.role, "MEMBER");
  assert.equal(result.context.policyVersion, "p1-f2-v1");
});

test("does not trust an organization selector that is not an active membership", () => {
  const result = resolveInternalTenantContext(fixture({ requestedOrganizationId: "org-other" }));
  assert.deepEqual(result, {
    allowed: false,
    reason: "ORGANIZATION_SELECTOR_MISMATCH",
    context: null,
  });
});

test("does not trust a workspace selector that differs from the persisted default", () => {
  const result = resolveInternalTenantContext(fixture({ requestedWorkspaceId: "workspace-other" }));
  assert.equal(result.allowed, false);
  assert.equal(result.reason, "WORKSPACE_SELECTOR_MISMATCH");
});

test("denies principals without an active membership", () => {
  const result = resolveInternalTenantContext(fixture({ memberships: [] }));
  assert.equal(result.allowed, false);
  assert.equal(result.reason, "ACTIVE_MEMBERSHIP_REQUIRED");
});

test("denies ambiguous multi-organization membership rather than guessing", () => {
  const memberships = [
    ...fixture().memberships,
    {
      id: "membership-2",
      principalId: "principal-1",
      organizationId: "org-2",
      role: "ADMIN",
      status: "ACTIVE",
    },
  ];
  const result = resolveInternalTenantContext(fixture({ memberships }));
  assert.equal(result.allowed, false);
  assert.equal(result.reason, "AMBIGUOUS_ORGANIZATION_CONTEXT");
});

test("denies inactive organization and workspace", async (t) => {
  const cases = [
    ["inactive organization", { organizations: [{ ...fixture().organizations[0], status: "SUSPENDED" }] }, "ACTIVE_ORGANIZATION_REQUIRED"],
    ["inactive workspace", { workspaces: [{ ...fixture().workspaces[0], status: "SUSPENDED" }] }, "ACTIVE_DEFAULT_WORKSPACE_REQUIRED"],
    ["wrong workspace tenant", { workspaces: [{ ...fixture().workspaces[0], organizationId: "org-other" }] }, "ACTIVE_DEFAULT_WORKSPACE_REQUIRED"],
    ["missing default workspace", { organizations: [{ id: "org-1", status: "ACTIVE", defaultWorkspaceId: null }] }, "DEFAULT_WORKSPACE_NOT_CONFIGURED"],
  ];
  for (const [name, overrides, reason] of cases) {
    await t.test(name, () => {
      const result = resolveInternalTenantContext(fixture(overrides));
      assert.equal(result.allowed, false);
      assert.equal(result.reason, reason);
    });
  }
});

test("denies unverified, inactive and external principals on the internal context path", async (t) => {
  const cases = [
    ["unverified", { ...fixture().principal, emailVerified: false }, "INVALID_PRINCIPAL"],
    ["inactive", { ...fixture().principal, status: "SUSPENDED" }, "INVALID_PRINCIPAL"],
    ["external", { ...fixture().principal, type: "EXTERNAL_COLLABORATOR" }, "INTERNAL_PRINCIPAL_REQUIRED"],
  ];
  for (const [name, principal, reason] of cases) {
    await t.test(name, () => {
      const result = resolveInternalTenantContext(fixture({ principal }));
      assert.equal(result.allowed, false);
      assert.equal(result.reason, reason);
    });
  }
});

test("denies incomplete authoritative record collections", () => {
  const result = resolveInternalTenantContext(fixture({ workspaces: undefined }));
  assert.equal(result.allowed, false);
  assert.equal(result.reason, "AUTHORITATIVE_TENANT_RECORDS_REQUIRED");
});

test("denies an active membership with an unsupported role instead of ignoring it", () => {
  const result = resolveInternalTenantContext(fixture({
    memberships: [{
      ...fixture().memberships[0],
      role: "BILLING_OPERATOR",
    }],
  }));
  assert.equal(result.allowed, false);
  assert.equal(result.reason, "MEMBERSHIP_ROLE_NOT_SUPPORTED");
});
