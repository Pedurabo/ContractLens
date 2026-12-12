import "server-only";

import { randomUUID } from "node:crypto";
import { writeAuthorizationAuditEvent } from "@/lib/authz/audit";
import type { PrismaClient } from "@/src/generated/prisma/client";
import { resolveInternalTenantContext } from "@/lib/authz/tenant-context.mjs";
import { evaluateDocumentAccess } from "@/lib/authz/document-policy.mjs";
import type { Prisma } from "@/src/generated/prisma/client";

export type DocumentListPrincipal = {
  id: string;
  authUserId: string;
  sessionId: string;
};

type Tx = Prisma.TransactionClient;

function denied(reason: string) {
  return { allowed: false as const, reason, documents: [] as const };
}

/**
 * Returns metadata for documents the principal may read in the resolved tenant.
 * No document text, chunks, chat content or citations are selected here.
 */
export function createDocumentListAccessService(database?: PrismaClient) {
  return async function listReadableDocumentsForPrincipal(principal: DocumentListPrincipal) {
    if (!principal?.id || !principal.authUserId || !principal.sessionId) {
      return denied("INVALID_REQUEST_CONTEXT");
    }

    const db = database ?? (await import("@/lib/prisma")).prisma;

    return db.$transaction(async (tx: Tx) => {
      const nowDate = new Date();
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
                where: { id: principal.sessionId, expiresAt: { gt: nowDate } },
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
      if (
        verifiedPrincipal.principalType !== "INTERNAL" &&
        verifiedPrincipal.principalType !== "EXTERNAL_COLLABORATOR"
      ) {
        return denied("PRINCIPAL_TYPE_NOT_SUPPORTED");
      }
      const principalType = verifiedPrincipal.principalType;
      const correlationId = randomUUID();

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
        await writeAuthorizationAuditEvent(tx, {
          actorPrincipalId: verifiedPrincipal.id,
          organizationId: memberships.length === 1 ? memberships[0]?.organizationId ?? null : null,
          resourceType: "DOCUMENT_COLLECTION",
          resourceId: null,
          action: "document:list",
          outcome: "DENY",
          reasonCode: tenant.reason,
          correlationId,
          metadata: { policyVersion: "p1-f2-v1", authorizationPath: "INTERNAL_TENANT" },
        });
        return denied(tenant.reason);
      }

      const context = tenant.context;
      const membership = memberships.find((item) => item.id === context.membershipId);
      const organization = membership?.organization;
      const workspace = organization?.defaultWorkspace;
      if (!membership || !organization || !workspace) {
        await writeAuthorizationAuditEvent(tx, {
          actorPrincipalId: verifiedPrincipal.id,
          organizationId: context.organizationId,
          resourceType: "DOCUMENT_COLLECTION",
          resourceId: null,
          action: "document:list",
          outcome: "DENY",
          reasonCode: "AUTHORITATIVE_TENANT_CONTEXT_UNAVAILABLE",
          correlationId,
          metadata: { policyVersion: "p1-f2-v1", authorizationPath: "INTERNAL_TENANT" },
        });
        return denied("AUTHORITATIVE_TENANT_CONTEXT_UNAVAILABLE");
      }

      const resources = await tx.document.findMany({
        where: {
          organizationId: context.organizationId,
          workspaceId: context.workspaceId,
          status: "PROCESSED",
          quarantined: false,
        },
        select: {
          id: true,
          name: true,
          originalName: true,
          mimeType: true,
          size: true,
          status: true,
          errorMessage: true,
          createdAt: true,
          updatedAt: true,
          organizationId: true,
          workspaceId: true,
          createdByPrincipalId: true,
          quarantined: true,
        },
        orderBy: { createdAt: "desc" },
      });

      if (resources.length === 0) {
        await writeAuthorizationAuditEvent(tx, {
          actorPrincipalId: verifiedPrincipal.id,
          organizationId: context.organizationId,
          resourceType: "DOCUMENT_COLLECTION",
          resourceId: null,
          action: "document:list",
          outcome: "ALLOW",
          reasonCode: "AUTHORIZED_TENANT_CONTEXT",
          correlationId,
          metadata: {
            policyVersion: "p1-f2-v1",
            authorizationPath: "INTERNAL_TENANT",
            visibleDocumentCount: 0,
          },
        });
        return { allowed: true as const, reason: "AUTHORIZED_TENANT_CONTEXT", documents: [] };
      }

      const documentIds = resources.map((resource) => resource.id);
      const [grants, assignments] = await Promise.all([
        context.role === "ADMIN" || context.role === "MEMBER"
          ? tx.resourceGrant.findMany({
              where: {
                organizationId: context.organizationId,
                workspaceId: context.workspaceId,
                documentId: { in: documentIds },
                recipientPrincipalId: principal.id,
                status: "ACTIVE",
                revokedAt: null,
                startsAt: { lte: nowDate },
                OR: [{ expiresAt: null }, { expiresAt: { gt: nowDate } }],
                permissions: { some: { action: "document:read" } },
              },
              include: { permissions: true },
            })
          : Promise.resolve([]),
        context.role === "REVIEWER"
          ? tx.reviewerAssignment.findMany({
              where: {
                organizationId: context.organizationId,
                workspaceId: context.workspaceId,
                documentId: { in: documentIds },
                assigneePrincipalId: principal.id,
                status: "ACTIVE",
                revokedAt: null,
                startsAt: { lte: nowDate },
                OR: [{ expiresAt: null }, { expiresAt: { gt: nowDate } }],
                permissions: { some: { action: "document:read" } },
              },
              include: { permissions: true },
            })
          : Promise.resolve([]),
      ]);

      const authorityMembershipIds = [
        ...grants.map((grant) => grant.grantorMembershipId),
        ...assignments.map((assignment) => assignment.assignorMembershipId),
      ];
      const authorityMemberships = authorityMembershipIds.length
        ? await tx.membership.findMany({
            where: {
              id: { in: authorityMembershipIds },
              organizationId: context.organizationId,
              status: "ACTIVE",
              role: { in: ["OWNER", "ADMIN"] },
            },
            select: { id: true, principalId: true },
          })
        : [];
      const authorityById = new Map(authorityMemberships.map((item) => [item.id, item]));
      const grantByDocument = new Map(grants.map((grant) => [grant.documentId, grant]));
      const assignmentByDocument = new Map(assignments.map((assignment) => [assignment.documentId, assignment]));

      const readable = resources.filter((resource) => {
        const grant = grantByDocument.get(resource.id);
        const grantAuthority = grant ? authorityById.get(grant.grantorMembershipId) : undefined;
        const assignment = assignmentByDocument.get(resource.id);
        const assignmentAuthority = assignment
          ? authorityById.get(assignment.assignorMembershipId)
          : undefined;

        const decision = evaluateDocumentAccess({
          principal: {
            id: principal.id,
            type: principalType,
            status: "ACTIVE",
            emailVerified: true,
          },
          membership,
          organization,
          workspace,
          resource,
          action: "document:read",
          internalGrant: grant
            ? {
                organizationId: grant.organizationId,
                workspaceId: grant.workspaceId,
                documentId: grant.documentId,
                recipientPrincipalId: grant.recipientPrincipalId,
                grantorAuthorityValid: Boolean(
                  grantAuthority && grantAuthority.principalId === grant.grantorPrincipalId,
                ),
                actions: grant.permissions.map((permission) => permission.action),
                status: grant.status,
                startsAt: grant.startsAt,
                expiresAt: grant.expiresAt,
                revokedAt: grant.revokedAt,
              }
            : undefined,
          assignment: assignment
            ? {
                organizationId: assignment.organizationId,
                workspaceId: assignment.workspaceId,
                documentId: assignment.documentId,
                assigneePrincipalId: assignment.assigneePrincipalId,
                actions: assignmentAuthority && assignmentAuthority.principalId === assignment.assignorPrincipalId
                  ? assignment.permissions.map((permission) => permission.action)
                  : [],
                status: assignment.status,
                startsAt: assignment.startsAt,
                expiresAt: assignment.expiresAt,
                revokedAt: assignment.revokedAt,
              }
            : undefined,
          now: nowDate.getTime(),
        });

        return decision.allowed;
      });

      await writeAuthorizationAuditEvent(tx, {
        actorPrincipalId: verifiedPrincipal.id,
        organizationId: context.organizationId,
        resourceType: "DOCUMENT_COLLECTION",
        resourceId: null,
        action: "document:list",
        outcome: "ALLOW",
        reasonCode: "AUTHORIZED_TENANT_CONTEXT",
        correlationId,
        metadata: {
          policyVersion: "p1-f2-v1",
          authorizationPath: "INTERNAL_TENANT",
          visibleDocumentCount: readable.length,
        },
      });

      return {
        allowed: true as const,
        reason: "AUTHORIZED_TENANT_CONTEXT",
        documents: readable.map((resource) => ({
          id: resource.id,
          name: resource.name,
          originalName: resource.originalName,
          mimeType: resource.mimeType,
          size: resource.size,
          status: resource.status,
          errorMessage: resource.errorMessage,
          createdAt: resource.createdAt,
          updatedAt: resource.updatedAt,
        })),
      };
    }, { isolationLevel: "RepeatableRead" });
  };
}

export const listReadableDocumentsForPrincipal = createDocumentListAccessService();
