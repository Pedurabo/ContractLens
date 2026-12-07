/**
 * Fail-closed policy for creating a tenant-owned document.
 *
 * All principal, membership, organization, workspace and assurance facts
 * must be resolved by trusted server-side services. Request fields are never
 * accepted as authority for tenant, workspace, creator or role.
 */

const CREATION_ROLES = new Set(["OWNER", "ADMIN", "MEMBER"]);
const ASSURANCE_RANK = Object.freeze({ A0: 0, A1: 1, A2: 2, A3: 3 });

function deny(reason) {
  return Object.freeze({ allowed: false, reason });
}

function hasCurrentA1(assurance, now) {
  const rank = ASSURANCE_RANK[assurance?.level];
  const expiresAt = new Date(assurance?.expiresAt).getTime();

  return assurance?.verified === true &&
    typeof rank === "number" &&
    rank >= ASSURANCE_RANK.A1 &&
    Number.isFinite(expiresAt) &&
    expiresAt > now;
}

/**
 * @param {object} input Trusted server-resolved authorization facts.
 * @param {object} input.principal Verified active F1 principal.
 * @param {object} input.membership Active membership for that principal.
 * @param {object} input.organization Active tenant organization.
 * @param {object} input.workspace Active persisted default workspace.
 * @param {object|null} input.assurance Fresh server-verified A1 evidence, or null when unavailable.
 * @param {number} [input.now] Unix time in milliseconds, injectable for tests.
 * @returns {{allowed: boolean, reason: string}}
 */
export function evaluateDocumentCreation(input) {
  const {
    principal,
    membership,
    organization,
    workspace,
    assurance,
    now = Date.now(),
  } = input ?? {};

  if (!Number.isFinite(now)) return deny("INVALID_DECISION_TIME");
  if (
    !principal ||
    principal.type !== "INTERNAL" ||
    principal.status !== "ACTIVE" ||
    principal.emailVerified !== true
  ) {
    return deny("INVALID_INTERNAL_PRINCIPAL");
  }
  if (
    !membership ||
    membership.status !== "ACTIVE" ||
    membership.principalId !== principal.id ||
    !CREATION_ROLES.has(membership.role)
  ) {
    return deny("DOCUMENT_CREATION_ROLE_NOT_PERMITTED");
  }
  if (
    !organization ||
    organization.status !== "ACTIVE" ||
    organization.id !== membership.organizationId
  ) {
    return deny("ACTIVE_ORGANIZATION_REQUIRED");
  }
  if (
    !workspace ||
    workspace.status !== "ACTIVE" ||
    workspace.isDefault !== true ||
    workspace.organizationId !== organization.id ||
    organization.defaultWorkspaceId !== workspace.id
  ) {
    return deny("ACTIVE_DEFAULT_WORKSPACE_REQUIRED");
  }
  if (!hasCurrentA1(assurance, now)) {
    return deny("A1_ASSURANCE_REQUIRED");
  }

  return Object.freeze({ allowed: true, reason: "AUTHORIZED_DOCUMENT_CREATION" });
}
