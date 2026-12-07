export type PolicyPrincipal = {
  id: string;
  type: "INTERNAL" | "EXTERNAL_COLLABORATOR";
  status: string;
  emailVerified: boolean;
};

export type PolicyMembership = {
  id: string;
  principalId: string;
  organizationId: string;
  role: string;
  status: string;
};

export type PolicyOrganization = {
  id: string;
  status: string;
  defaultWorkspaceId: string | null;
};

export type PolicyWorkspace = {
  id: string;
  organizationId: string;
  status: string;
  isDefault: boolean;
};

export type PolicyResource = {
  id: string;
  organizationId: string | null;
  workspaceId: string | null;
  createdByPrincipalId: string | null;
  status: string;
  quarantined: boolean;
};

export type PolicyGrant = {
  organizationId: string;
  workspaceId: string;
  documentId: string;
  recipientPrincipalId: string;
  grantorAuthorityValid: boolean;
  actions: string[];
  status: string;
  startsAt: Date;
  expiresAt: Date | null;
  revokedAt: Date | null;
};

export type PolicyAssignment = {
  organizationId: string;
  workspaceId: string;
  documentId: string;
  assigneePrincipalId: string;
  actions: string[];
  status: string;
  startsAt: Date;
  expiresAt: Date | null;
  revokedAt: Date | null;
};

export type PolicyAssurance = {
  level: "A0" | "A1" | "A2" | "A3";
  expiresAt: Date;
  verified: boolean;
};

export type DocumentAccessInput = {
  principal: PolicyPrincipal;
  membership?: PolicyMembership | null;
  organization?: PolicyOrganization | null;
  workspace?: PolicyWorkspace | null;
  resource: PolicyResource;
  action: string;
  internalGrant?: PolicyGrant;
  assignment?: PolicyAssignment;
  shareGrant?: PolicyGrant;
  assurance?: PolicyAssurance;
  now?: number;
};

export type DocumentAccessDecision = {
  allowed: boolean;
  reason: string;
};

export function evaluateDocumentAccess(
  input: DocumentAccessInput,
): DocumentAccessDecision;
