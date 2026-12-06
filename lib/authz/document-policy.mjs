/**
 * Pure, fail-closed document authorization policy for P1-F2.
 *
 * All supplied membership, workspace, resource, grant, assignment and assurance
 * records must be resolved by trusted server-side services. Never pass request
 * body, query-string or header claims as these records.
 */

const INTERNAL_ROLES = new Set(["OWNER", "ADMIN", "MEMBER", "REVIEWER"]);
const DOCUMENT_ACTIONS = new Set([
  "document:read",
  "document:review",
  "document:delete",
  "document:share",
  "document:export",
]);

const REQUIRED_ASSURANCE = Object.freeze({
  "document:review": "A1",
  "document:delete": "A2",
  "document:export": "A2",
  "document:share": "A3",
});

const ASSURANCE_RANK = Object.freeze({
  A0: 0,
  A1: 1,
  A2: 2,
  A3: 3,
});

function deny(reason) {
  return Object.freeze({ allowed: false, reason });
}

function validDate(value) {
  if (value === null || value === undefined) return null;
  const time = new Date(value).getTime();
  return Number.isFinite(time) ? time : Number.NaN;
}

function isWithinWindow(record, now) {
  const startsAt = validDate(record?.startsAt);
  const expiresAt = validDate(record?.expiresAt);
  const revokedAt = validDate(record?.revokedAt);

  if ([startsAt, expiresAt, revokedAt].some(Number.isNaN)) {
    return false;
  }
  if (startsAt !== null && startsAt > now) return false;
  if (expiresAt !== null && expiresAt <= now) return false;
  if (revokedAt !== null) return false;
  return true;
}

function hasAction(actions, action) {
  return Array.isArray(actions) && actions.includes(action);
}

function assuranceSatisfied(assurance, action, now) {
  const required = REQUIRED_ASSURANCE[action];
  if (!required) return true;

  const rank = ASSURANCE_RANK[assurance?.level];
  const expiresAt = validDate(assurance?.expiresAt);
  if (typeof rank !== "number" || rank < ASSURANCE_RANK[required]) return false;
  if (Number.isNaN(expiresAt) || expiresAt === null || expiresAt <= now) return false;
  return assurance.verified === true;
}

function grantMatches(grant, principal, resource, action, now) {
  return Boolean(
    grant &&
      grant.status === "ACTIVE" &&
      grant.organizationId === resource.organizationId &&
      grant.workspaceId === resource.workspaceId &&
      grant.documentId === resource.id &&
      grant.recipientPrincipalId === principal.id &&
      grant.grantorAuthorityValid === true &&
      hasAction(grant.actions, action) &&
      isWithinWindow(grant, now),
  );
}

function assignmentMatches(assignment, principal, resource, action, now) {
  return Boolean(
    assignment &&
      assignment.status === "ACTIVE" &&
      assignment.organizationId === resource.organizationId &&
      assignment.workspaceId === resource.workspaceId &&
      assignment.documentId === resource.id &&
      assignment.assigneePrincipalId === principal.id &&
      hasAction(assignment.actions, action) &&
      isWithinWindow(assignment, now),
  );
}

function shareGrantMatches(shareGrant, principal, resource, action, now) {
  return Boolean(
    shareGrant &&
      shareGrant.status === "ACTIVE" &&
      shareGrant.organizationId === resource.organizationId &&
      shareGrant.workspaceId === resource.workspaceId &&
      shareGrant.documentId === resource.id &&
      shareGrant.recipientPrincipalId === principal.id &&
      action === "document:read" &&
      hasAction(shareGrant.actions, "document:read") &&
      shareGrant.grantorAuthorityValid === true &&
      isWithinWindow(shareGrant, now),
  );
}

/**
 * @param {object} input Trusted, server-resolved authorization facts.
 * @param {object} input.principal Verified F1 principal.
 * @param {object} input.membership Active tenant membership, absent for external collaborators.
 * @param {object} input.workspace Persisted default workspace.
 * @param {object} input.resource Exact document metadata, without content.
 * @param {string} input.action Requested action.
 * @param {object} [input.internalGrant] One exact internal resource grant.
 * @param {object} [input.assignment] One exact reviewer assignment.
 * @param {object} [input.shareGrant] One exact external ShareGrant.
 * @param {object} [input.assurance] Server-verified assurance result.
 * @param {number} [input.now] Unix time in milliseconds, injectable for deterministic tests.
 * @returns {{allowed: boolean, reason: string}}
 */
export function evaluateDocumentAccess(input) {
  const {
    principal,
    membership,
    organization,
    workspace,
    resource,
    action,
    internalGrant,
    assignment,
    shareGrant,
    assurance,
    now = Date.now(),
  } = input ?? {};

  if (!Number.isFinite(now)) return deny("INVALID_DECISION_TIME");
  if (!principal || principal.status !== "ACTIVE" || principal.emailVerified !== true) {
    return deny("INVALID_PRINCIPAL");
  }
  if (!resource || typeof resource.id !== "string" || !resource.id) {
    return deny("INVALID_RESOURCE");
  }
  if (!DOCUMENT_ACTIONS.has(action)) return deny("ACTION_NOT_SUPPORTED");
  if (resource.status !== "PROCESSED" || resource.quarantined === true) {
    return deny("RESOURCE_NOT_ELIGIBLE");
  }
  if (!assuranceSatisfied(assurance, action, now)) {
    return deny("ASSURANCE_REQUIRED");
  }

  if (principal.type === "EXTERNAL_COLLABORATOR") {
    if (membership) return deny("EXTERNAL_PRINCIPAL_HAS_MEMBERSHIP");
    if (
      !organization ||
      organization.status !== "ACTIVE" ||
      organization.id !== resource.organizationId ||
      !workspace ||
      workspace.status !== "ACTIVE" ||
      workspace.isDefault !== true ||
      workspace.organizationId !== organization.id ||
      organization.defaultWorkspaceId !== workspace.id ||
      workspace.id !== resource.workspaceId
    ) {
      return deny("ACTIVE_DEFAULT_WORKSPACE_REQUIRED");
    }
    if (!shareGrantMatches(shareGrant, principal, resource, action, now)) {
      return deny("EXACT_SHARE_GRANT_REQUIRED");
    }
    return Object.freeze({ allowed: true, reason: "EXACT_SHARE_GRANT" });
  }

  if (principal.type !== "INTERNAL") return deny("PRINCIPAL_TYPE_NOT_SUPPORTED");
  if (!membership || membership.status !== "ACTIVE" || !INTERNAL_ROLES.has(membership.role)) {
    return deny("ACTIVE_MEMBERSHIP_REQUIRED");
  }
  if (membership.principalId !== principal.id) return deny("MEMBERSHIP_PRINCIPAL_MISMATCH");
  if (membership.organizationId !== resource.organizationId) return deny("TENANT_MISMATCH");
  if (!workspace || workspace.status !== "ACTIVE" || workspace.isDefault !== true) {
    return deny("ACTIVE_DEFAULT_WORKSPACE_REQUIRED");
  }
  if (
    !organization ||
    organization.status !== "ACTIVE" ||
    organization.id !== membership.organizationId ||
    organization.id !== resource.organizationId ||
    workspace.organizationId !== organization.id ||
    organization.defaultWorkspaceId !== workspace.id ||
    workspace.id !== resource.workspaceId
  ) {
    return deny("WORKSPACE_MISMATCH");
  }

  // The initial Owner and creator permissions are deliberately read-only.
  if (action === "document:read" && membership.role === "OWNER") {
    return Object.freeze({ allowed: true, reason: "ORGANIZATION_OWNER_READ" });
  }
  if (action === "document:read" && resource.createdByPrincipalId === principal.id) {
    return Object.freeze({ allowed: true, reason: "CREATOR_READ" });
  }

  // Each permission must come from one exact, valid authorization path.
  if (membership.role === "REVIEWER") {
    if (assignmentMatches(assignment, principal, resource, action, now)) {
      return Object.freeze({ allowed: true, reason: "EXACT_REVIEW_ASSIGNMENT" });
    }
    return deny("EXACT_REVIEW_ASSIGNMENT_REQUIRED");
  }

  if (
    (membership.role === "ADMIN" || membership.role === "MEMBER") &&
    grantMatches(internalGrant, principal, resource, action, now)
  ) {
    return Object.freeze({ allowed: true, reason: "EXACT_INTERNAL_RESOURCE_GRANT" });
  }

  return deny("EXPLICIT_RESOURCE_PERMISSION_REQUIRED");
}
