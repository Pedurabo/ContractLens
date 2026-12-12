import "server-only";

import { randomUUID } from "node:crypto";
import { writeAuthorizationAuditEvent } from "@/lib/authz/audit";
import { resolveInternalTenantContext } from "@/lib/authz/tenant-context.mjs";
import { evaluateDocumentAccess } from "@/lib/authz/document-policy.mjs";
import type { Prisma, PrismaClient } from "@/src/generated/prisma/client";

export type F1Principal = {
  id: string;
  authUserId: string;
  sessionId: string;
};

type Tx = Prisma.TransactionClient;

type DocumentChunkAccess = {
  id: string;
  content: string;
  chunkIndex: number;
  startChar: number;
  endChar: number;
  pageNumber: number | null;
};
type FullReadableDocument = {
  id: string;
  organizationId: string | null;
  workspaceId: string | null;
  name: string;
  originalName: string;
  mimeType: string;
  size: number;
  status: string;
  extractedText: string;
  createdAt: Date;
  updatedAt: Date;
  chunks: DocumentChunkAccess[];
};
type MetadataReadableDocument = {
  id: string;
  organizationId: string | null;
  workspaceId: string | null;
  status: string;
  quarantined: boolean;
};
type DeniedDocumentAccess = { allowed: false; reason: string; document: null };
type FullDocumentAccess =
  | { allowed: true; reason: string; document: FullReadableDocument }
  | DeniedDocumentAccess;
type MetadataDocumentAccess =
  | { allowed: true; reason: string; document: MetadataReadableDocument }
  | DeniedDocumentAccess;
export type DocumentAccessService = {
  (principal: F1Principal, documentId: string): Promise<FullDocumentAccess>;
  (principal: F1Principal, documentId: string, options: { metadataOnly: true }): Promise<MetadataDocumentAccess>;
};

async function auditDocumentRead(
  tx: Tx,
  input: {
    actorPrincipalId: string;
    organizationId: string | null;
    documentId: string;
    outcome: "ALLOW" | "DENY";
    reasonCode: string;
    correlationId: string;
    authorizationPath: "SHARE_GRANT" | "INTERNAL_TENANT" | "UNSUPPORTED_PRINCIPAL";
  },
) {
  await writeAuthorizationAuditEvent(tx, {
    actorPrincipalId: input.actorPrincipalId,
    organizationId: input.organizationId,
    resourceType: "DOCUMENT",
    resourceId: input.documentId,
    action: "document:read",
    outcome: input.outcome,
    reasonCode: input.reasonCode,
    correlationId: input.correlationId,
    metadata: {
      policyVersion: "p1-f2-v1",
      authorizationPath: input.authorizationPath,
    },
  });
}

function denied(reason: string) {
  return { allowed: false as const, reason, document: null };
}

/**
 * Resolve and authorize one document read in a single repeatable-read
 * transaction. The F1 principal is the only identity input; all tenant,
 * resource, grant and assignment facts are loaded from PostgreSQL.
 *
 * Internal members use tenant membership plus exact resource grants or
 * assignments. External collaborators use only an exact recipient-bound
 * ShareGrant and receive the RA-04 in-app document content envelope.
 */
export function createDocumentAccessService(database?: PrismaClient) {
  const service = async function getReadableDocumentForPrincipal(
    principal: F1Principal,
    documentId: string,
    options: { metadataOnly?: boolean } = {},
  ) {
  if (!principal?.id || !principal.authUserId || !principal.sessionId || !documentId) {
    return denied("INVALID_REQUEST_CONTEXT");
  }

  const db = database ?? (await import("@/lib/prisma")).prisma;

  return db.$transaction(async (tx: Tx) => {
    const now = Date.now();
    const nowDate = new Date(now);

    // Re-resolve the supplied F1 identifiers against persisted principal,
    // verified-user and live-session records. Never manufacture trusted
    // principal status or email-verification claims from caller input.
    const verifiedPrincipal = await tx.contractLensPrincipal.findFirst({
      where: {
        id: principal.id,
        authUserId: principal.authUserId,
        status: "ACTIVE",
      },
      select: {
        id: true,
        authUserId: true,
        principalType: true,
        authUser: {
          select: {
            emailVerified: true,
            sessions: {
              where: {
                id: principal.sessionId,
                expiresAt: { gt: nowDate },
              },
              select: { id: true },
              take: 1,
            },
          },
        },
      },
    });

    if (
      !verifiedPrincipal ||
      !verifiedPrincipal.authUser.emailVerified ||
      verifiedPrincipal.authUser.sessions.length !== 1
    ) {
      return denied("INVALID_PRINCIPAL_OR_SESSION");
    }

    const correlationId = randomUUID();

    if (verifiedPrincipal.principalType === "EXTERNAL_COLLABORATOR") {

      // External identities are never tenant members. Even a historical or
      // suspended Membership row is a contract violation and denies access.
      const anyMembership = await tx.membership.findFirst({
        where: { principalId: verifiedPrincipal.id },
        select: { id: true },
      });
      if (anyMembership) {
        await auditDocumentRead(tx, {
          actorPrincipalId: verifiedPrincipal.id,
          organizationId: null,
          documentId,
          outcome: "DENY",
          reasonCode: "EXTERNAL_PRINCIPAL_HAS_MEMBERSHIP",
          correlationId,
          authorizationPath: "SHARE_GRANT",
        });
        return denied("EXTERNAL_PRINCIPAL_HAS_MEMBERSHIP");
      }

      // Resolve only the exact recipient/document/action grant. No tenant
      // listing, email matching, invitation-token, or client grant selector
      // participates in this read path.
      const shareGrant = await tx.shareGrant.findFirst({
        where: {
          documentId,
          recipientPrincipalId: verifiedPrincipal.id,
          status: "ACTIVE",
          revokedAt: null,
          startsAt: { lte: nowDate },
          OR: [{ expiresAt: null }, { expiresAt: { gt: nowDate } }],
          permissions: { some: { action: "document:read" } },
        },
        select: {
          organizationId: true,
          workspaceId: true,
          documentId: true,
          recipientPrincipalId: true,
          grantorPrincipalId: true,
          grantorMembershipId: true,
          grantorPolicyVersion: true,
          status: true,
          startsAt: true,
          expiresAt: true,
          revokedAt: true,
          organization: {
            select: { id: true, status: true, defaultWorkspaceId: true },
          },
          workspace: {
            select: { id: true, organizationId: true, status: true, isDefault: true },
          },
          document: {
            select: {
              id: true,
              organizationId: true,
              workspaceId: true,
              createdByPrincipalId: true,
              status: true,
              quarantined: true,
            },
          },
          grantor: {
            select: {
              id: true,
              status: true,
              principalType: true,
              authUser: { select: { emailVerified: true } },
            },
          },
          permissions: { select: { action: true } },
        },
      });

      // A missing, expired, revoked, wrong-recipient or wrong-action grant is
      // indistinguishable from a missing resource to the external caller.
      if (!shareGrant) {
        await auditDocumentRead(tx, {
          actorPrincipalId: verifiedPrincipal.id,
          organizationId: null,
          documentId,
          outcome: "DENY",
          reasonCode: "RESOURCE_NOT_FOUND",
          correlationId,
          authorizationPath: "SHARE_GRANT",
        });
        return denied("RESOURCE_NOT_FOUND");
      }

      // The approved delegation model is not yet persisted in F2. Until it is,
      // only the active Owner grantor path is accepted; Admin grants fail
      // closed rather than assuming delegated authority.
      const grantorMembership = await tx.membership.findFirst({
        where: {
          id: shareGrant.grantorMembershipId,
          principalId: shareGrant.grantorPrincipalId,
          organizationId: shareGrant.organizationId,
          status: "ACTIVE",
          role: "OWNER",
        },
        select: { id: true },
      });
      const grantorAuthorityValid = Boolean(
        grantorMembership &&
        shareGrant.grantor.status === "ACTIVE" &&
        shareGrant.grantor.principalType === "INTERNAL" &&
        shareGrant.grantor.authUser.emailVerified &&
        shareGrant.grantorPolicyVersion === "p1-f2-v1",
      );

      const decision = evaluateDocumentAccess({
        principal: {
          id: verifiedPrincipal.id,
          type: verifiedPrincipal.principalType,
          status: "ACTIVE",
          emailVerified: true,
        },
        membership: undefined,
        organization: shareGrant.organization,
        workspace: shareGrant.workspace,
        resource: shareGrant.document,
        action: "document:read",
        shareGrant: {
          organizationId: shareGrant.organizationId,
          workspaceId: shareGrant.workspaceId,
          documentId: shareGrant.documentId,
          recipientPrincipalId: shareGrant.recipientPrincipalId,
          actions: shareGrant.permissions.map((permission) => permission.action),
          status: shareGrant.status,
          startsAt: shareGrant.startsAt,
          expiresAt: shareGrant.expiresAt,
          revokedAt: shareGrant.revokedAt,
          grantorAuthorityValid,
        },
        now,
      });

      if (!decision.allowed) {
        await auditDocumentRead(tx, {
          actorPrincipalId: verifiedPrincipal.id,
          organizationId: shareGrant.organizationId,
          documentId: shareGrant.documentId,
          outcome: "DENY",
          reasonCode: decision.reason,
          correlationId,
          authorizationPath: "SHARE_GRANT",
        });
        return denied(decision.reason);
      }

      // RA-04 permits in-app content viewing, but not the original binary,
      // download, export, print-to-file, chat, citation or derived resources.
      if (options.metadataOnly) {
        await auditDocumentRead(tx, {
          actorPrincipalId: verifiedPrincipal.id,
          organizationId: shareGrant.organizationId,
          documentId: shareGrant.documentId,
          outcome: "ALLOW",
          reasonCode: decision.reason,
          correlationId,
          authorizationPath: "SHARE_GRANT",
        });
        return {
          allowed: true as const,
          reason: decision.reason,
          document: {
            id: shareGrant.document.id,
            organizationId: shareGrant.document.organizationId,
            workspaceId: shareGrant.document.workspaceId,
            status: shareGrant.document.status,
            quarantined: shareGrant.document.quarantined,
          },
        };
      }

      const document = await tx.document.findFirst({
        where: {
          id: shareGrant.documentId,
          organizationId: shareGrant.organizationId,
          workspaceId: shareGrant.workspaceId,
          status: "PROCESSED",
          quarantined: false,
        },
        select: {
          id: true,
          organizationId: true,
          workspaceId: true,
          name: true,
          originalName: true,
          mimeType: true,
          size: true,
          status: true,
          extractedText: true,
          createdAt: true,
          updatedAt: true,
          chunks: {
            orderBy: { chunkIndex: "asc" },
            select: {
              id: true,
              content: true,
              chunkIndex: true,
              startChar: true,
              endChar: true,
              pageNumber: true,
            },
          },
        },
      });

      if (!document) {
        await auditDocumentRead(tx, {
          actorPrincipalId: verifiedPrincipal.id,
          organizationId: shareGrant.organizationId,
          documentId: shareGrant.documentId,
          outcome: "DENY",
          reasonCode: "RESOURCE_NOT_ELIGIBLE",
          correlationId,
          authorizationPath: "SHARE_GRANT",
        });
        return denied("RESOURCE_NOT_ELIGIBLE");
      }

      // Audit and content disclosure commit together. If audit persistence
      // fails, the transaction aborts and the document is not returned.
      await auditDocumentRead(tx, {
        actorPrincipalId: verifiedPrincipal.id,
        organizationId: shareGrant.organizationId,
        documentId: shareGrant.documentId,
        outcome: "ALLOW",
        reasonCode: decision.reason,
        correlationId,
        authorizationPath: "SHARE_GRANT",
      });

      return {
        allowed: true as const,
        reason: decision.reason,
        document,
      };
    }

    if (verifiedPrincipal.principalType !== "INTERNAL") {
      await auditDocumentRead(tx, {
        actorPrincipalId: verifiedPrincipal.id,
        organizationId: null,
        documentId,
        outcome: "DENY",
        reasonCode: "PRINCIPAL_TYPE_NOT_SUPPORTED",
        correlationId,
        authorizationPath: "UNSUPPORTED_PRINCIPAL",
      });
      return denied("PRINCIPAL_TYPE_NOT_SUPPORTED");
    }

    const memberships = await tx.membership.findMany({
      where: { principalId: principal.id, status: "ACTIVE" },
      select: {
        id: true,
        principalId: true,
        organizationId: true,
        role: true,
        status: true,
        organization: {
          select: {
            id: true,
            status: true,
            defaultWorkspaceId: true,
            defaultWorkspace: {
              select: {
                id: true,
                organizationId: true,
                status: true,
                isDefault: true,
              },
            },
          },
        },
      },
    });

    const tenant = resolveInternalTenantContext({
      principal: {
        id: verifiedPrincipal.id,
        authUserId: verifiedPrincipal.authUserId,
        sessionId: principal.sessionId,
        type: verifiedPrincipal.principalType,
        status: "ACTIVE",
        emailVerified: true,
      },
      memberships,
      organizations: memberships.map((membership) => membership.organization),
      workspaces: memberships
        .map((membership) => membership.organization.defaultWorkspace)
        .filter((workspace) => workspace !== null),
    });

    if (!tenant.allowed || !tenant.context) {
      await auditDocumentRead(tx, {
        actorPrincipalId: verifiedPrincipal.id,
        organizationId: memberships.length === 1 ? memberships[0]?.organizationId ?? null : null,
        documentId,
        outcome: "DENY",
        reasonCode: tenant.reason,
        correlationId,
        authorizationPath: "INTERNAL_TENANT",
      });
      return denied(tenant.reason);
    }

    const context = tenant.context;
    const organization = memberships[0]?.organization;
    const workspace = organization?.defaultWorkspace;
    const membership = memberships.find((item) => item.id === context.membershipId);

    if (!organization || !workspace || !membership) {
      await auditDocumentRead(tx, {
        actorPrincipalId: verifiedPrincipal.id,
        organizationId: context.organizationId,
        documentId,
        outcome: "DENY",
        reasonCode: "AUTHORITATIVE_TENANT_CONTEXT_UNAVAILABLE",
        correlationId,
        authorizationPath: "INTERNAL_TENANT",
      });
      return denied("AUTHORITATIVE_TENANT_CONTEXT_UNAVAILABLE");
    }

    // Metadata only: no extracted text or chunks are read before policy passes.
    const resource = await tx.document.findFirst({
      where: {
        id: documentId,
        organizationId: context.organizationId,
        workspaceId: context.workspaceId,
      },
      select: {
        id: true,
        organizationId: true,
        workspaceId: true,
        createdByPrincipalId: true,
        status: true,
        quarantined: true,
      },
    });

    // A foreign-tenant ID and a nonexistent ID are intentionally indistinguishable.
    if (!resource) {
      await auditDocumentRead(tx, {
        actorPrincipalId: verifiedPrincipal.id,
        organizationId: context.organizationId,
        documentId,
        outcome: "DENY",
        reasonCode: "RESOURCE_NOT_FOUND",
        correlationId,
        authorizationPath: "INTERNAL_TENANT",
      });
      return denied("RESOURCE_NOT_FOUND");
    }

    let internalGrant: {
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
    } | undefined;
    let assignment: {
      organizationId: string;
      workspaceId: string;
      documentId: string;
      assigneePrincipalId: string;
      actions: string[];
      status: string;
      startsAt: Date;
      expiresAt: Date | null;
      revokedAt: Date | null;
    } | undefined;

    if (context.role === "ADMIN" || context.role === "MEMBER") {
      const grant = await tx.resourceGrant.findFirst({
        where: {
          organizationId: context.organizationId,
          workspaceId: context.workspaceId,
          documentId: resource.id,
          recipientPrincipalId: principal.id,
          status: "ACTIVE",
          revokedAt: null,
          startsAt: { lte: new Date(now) },
          OR: [{ expiresAt: null }, { expiresAt: { gt: new Date(now) } }],
          permissions: { some: { action: "document:read" } },
        },
        include: { permissions: true },
      });

      if (grant) {
        const grantorMembership = await tx.membership.findFirst({
          where: {
            id: grant.grantorMembershipId,
            principalId: grant.grantorPrincipalId,
            organizationId: context.organizationId,
            status: "ACTIVE",
            role: { in: ["OWNER", "ADMIN"] },
          },
          select: { id: true },
        });

        internalGrant = {
          organizationId: grant.organizationId,
          workspaceId: grant.workspaceId,
          documentId: grant.documentId,
          recipientPrincipalId: grant.recipientPrincipalId,
          grantorAuthorityValid: Boolean(grantorMembership),
          actions: grant.permissions.map((permission) => permission.action),
          status: grant.status,
          startsAt: grant.startsAt,
          expiresAt: grant.expiresAt,
          revokedAt: grant.revokedAt,
        };
      }
    }

    if (context.role === "REVIEWER") {
      const review = await tx.reviewerAssignment.findFirst({
        where: {
          organizationId: context.organizationId,
          workspaceId: context.workspaceId,
          documentId: resource.id,
          assigneePrincipalId: principal.id,
          status: "ACTIVE",
          revokedAt: null,
          startsAt: { lte: new Date(now) },
          OR: [{ expiresAt: null }, { expiresAt: { gt: new Date(now) } }],
          permissions: { some: { action: "document:read" } },
        },
        include: { permissions: true },
      });

      if (review) {
        const assignorMembership = await tx.membership.findFirst({
          where: {
            id: review.assignorMembershipId,
            principalId: review.assignorPrincipalId,
            organizationId: context.organizationId,
            status: "ACTIVE",
            role: { in: ["OWNER", "ADMIN"] },
          },
          select: { id: true },
        });

        assignment = {
          organizationId: review.organizationId,
          workspaceId: review.workspaceId,
          documentId: review.documentId,
          assigneePrincipalId: review.assigneePrincipalId,
          actions: assignorMembership
            ? review.permissions.map((permission) => permission.action)
            : [],
          status: review.status,
          startsAt: review.startsAt,
          expiresAt: review.expiresAt,
          revokedAt: review.revokedAt,
        };
      }
    }

    const decision = evaluateDocumentAccess({
      principal: {
        id: principal.id,
        type: "INTERNAL",
        status: "ACTIVE",
        emailVerified: true,
      },
      membership,
      organization,
      workspace,
      resource,
      action: "document:read",
      internalGrant,
      assignment,
      now,
    });

    if (!decision.allowed) {
      await auditDocumentRead(tx, {
        actorPrincipalId: verifiedPrincipal.id,
        organizationId: context.organizationId,
        documentId: resource.id,
        outcome: "DENY",
        reasonCode: decision.reason,
        correlationId,
        authorizationPath: "INTERNAL_TENANT",
      });
      return denied(decision.reason);
    }

    // W3 uses this metadata-only pass to authorize the complete source set
    // before any document text or chunks are selected.
    if (options.metadataOnly) {
      await auditDocumentRead(tx, {
        actorPrincipalId: verifiedPrincipal.id,
        organizationId: context.organizationId,
        documentId: resource.id,
        outcome: "ALLOW",
        reasonCode: decision.reason,
        correlationId,
        authorizationPath: "INTERNAL_TENANT",
      });
      return {
        allowed: true as const,
        reason: decision.reason,
        document: resource,
      };
    }

    // Content is fetched only after the exact-resource decision succeeds.
    const document = await tx.document.findFirst({
      where: {
        id: resource.id,
        organizationId: context.organizationId,
        workspaceId: context.workspaceId,
        status: "PROCESSED",
        quarantined: false,
      },
      select: {
        id: true,
        organizationId: true,
        workspaceId: true,
        name: true,
        originalName: true,
        mimeType: true,
        size: true,
        status: true,
        extractedText: true,
        createdAt: true,
        updatedAt: true,
        chunks: {
          orderBy: { chunkIndex: "asc" },
          select: {
            id: true,
            content: true,
            chunkIndex: true,
            startChar: true,
            endChar: true,
            pageNumber: true,
          },
        },
      },
    });

    if (!document) {
      await auditDocumentRead(tx, {
        actorPrincipalId: verifiedPrincipal.id,
        organizationId: context.organizationId,
        documentId: resource.id,
        outcome: "DENY",
        reasonCode: "RESOURCE_NOT_ELIGIBLE",
        correlationId,
        authorizationPath: "INTERNAL_TENANT",
      });
      return denied("RESOURCE_NOT_ELIGIBLE");
    }

    await auditDocumentRead(tx, {
      actorPrincipalId: verifiedPrincipal.id,
      organizationId: context.organizationId,
      documentId: resource.id,
      outcome: "ALLOW",
      reasonCode: decision.reason,
      correlationId,
      authorizationPath: "INTERNAL_TENANT",
    });

    return {
      allowed: true as const,
      reason: decision.reason,
      document,
    };
  }, { isolationLevel: "RepeatableRead" });
  };
  return service as unknown as DocumentAccessService;
}

export const getReadableDocumentForPrincipal = createDocumentAccessService();
