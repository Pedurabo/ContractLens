/**
 * Server-side tenant-context selection from authoritative records.
 * Callers must fetch these records from the database; client-provided IDs
 * are selectors only and can never establish membership or workspace access.
 */

const ALLOWED_ROLES = new Set(["OWNER", "ADMIN", "MEMBER", "REVIEWER"]);

function denied(reason) {
  return Object.freeze({ allowed: false, reason, context: null });
}

/**
 * @param {object} input
 * @param {object} input.principal F1-validated principal.
 * @param {object[]} input.memberships Authoritative memberships for this principal.
 * @param {object[]} input.organizations Authoritative organizations.
 * @param {object[]} input.workspaces Authoritative workspaces.
 * @param {string} [input.requestedOrganizationId] Optional untrusted selector.
 * @param {string} [input.requestedWorkspaceId] Optional untrusted selector.
 * @returns {{allowed: boolean, reason: string, context: object|null}}
 */
export function resolveInternalTenantContext(input) {
  const {
    principal,
    memberships,
    organizations,
    workspaces,
    requestedOrganizationId,
    requestedWorkspaceId,
  } = input ?? {};

  if (!principal || principal.status !== "ACTIVE" || principal.emailVerified !== true) {
    return denied("INVALID_PRINCIPAL");
  }
  if (principal.type !== "INTERNAL") return denied("INTERNAL_PRINCIPAL_REQUIRED");
  if (!Array.isArray(memberships) || !Array.isArray(organizations) || !Array.isArray(workspaces)) {
    return denied("AUTHORITATIVE_TENANT_RECORDS_REQUIRED");
  }

  const activeMemberships = memberships.filter(
    (membership) =>
      membership &&
      membership.principalId === principal.id &&
      membership.status === "ACTIVE",
  );

  if (activeMemberships.length === 0) return denied("ACTIVE_MEMBERSHIP_REQUIRED");
  if (activeMemberships.length !== 1) return denied("AMBIGUOUS_ORGANIZATION_CONTEXT");

  const membership = activeMemberships[0];
  if (!ALLOWED_ROLES.has(membership.role)) return denied("MEMBERSHIP_ROLE_NOT_SUPPORTED");
  if (requestedOrganizationId && requestedOrganizationId !== membership.organizationId) {
    return denied("ORGANIZATION_SELECTOR_MISMATCH");
  }

  const organization = organizations.find(
    (item) => item && item.id === membership.organizationId,
  );
  if (!organization || organization.status !== "ACTIVE") {
    return denied("ACTIVE_ORGANIZATION_REQUIRED");
  }
  if (typeof organization.defaultWorkspaceId !== "string" || !organization.defaultWorkspaceId) {
    return denied("DEFAULT_WORKSPACE_NOT_CONFIGURED");
  }

  const workspace = workspaces.find(
    (item) => item && item.id === organization.defaultWorkspaceId,
  );
  if (
    !workspace ||
    workspace.status !== "ACTIVE" ||
    workspace.isDefault !== true ||
    workspace.organizationId !== organization.id
  ) {
    return denied("ACTIVE_DEFAULT_WORKSPACE_REQUIRED");
  }
  if (requestedWorkspaceId && requestedWorkspaceId !== workspace.id) {
    return denied("WORKSPACE_SELECTOR_MISMATCH");
  }

  const context = Object.freeze({
    principalId: principal.id,
    authUserId: principal.authUserId,
    sessionId: principal.sessionId,
    principalType: "INTERNAL",
    membershipId: membership.id,
    role: membership.role,
    organizationId: organization.id,
    workspaceId: workspace.id,
    policyVersion: "p1-f2-v1",
  });

  return Object.freeze({
    allowed: true,
    reason: "ACTIVE_DEFAULT_TENANT_CONTEXT",
    context,
  });
}
