export type InternalPrincipalContext = {
  id: string;
  authUserId: string;
  sessionId: string;
  type: "INTERNAL" | "EXTERNAL_COLLABORATOR";
  status: "ACTIVE";
  emailVerified: true;
};

export type MembershipRecord = {
  id: string;
  principalId: string;
  organizationId: string;
  role: string;
  status: string;
};

export type OrganizationRecord = {
  id: string;
  status: string;
  defaultWorkspaceId: string | null;
};

export type WorkspaceRecord = {
  id: string;
  organizationId: string;
  status: string;
  isDefault: boolean;
};

export type InternalTenantContext = {
  principalId: string;
  authUserId: string;
  sessionId: string;
  principalType: "INTERNAL";
  membershipId: string;
  role: string;
  organizationId: string;
  workspaceId: string;
  policyVersion: string;
};

export type TenantContextResult =
  | { allowed: true; reason: string; context: InternalTenantContext }
  | { allowed: false; reason: string; context: null };

export function resolveInternalTenantContext(input: {
  principal: InternalPrincipalContext;
  memberships: MembershipRecord[];
  organizations: OrganizationRecord[];
  workspaces: WorkspaceRecord[];
  requestedOrganizationId?: string;
  requestedWorkspaceId?: string;
}): TenantContextResult;
