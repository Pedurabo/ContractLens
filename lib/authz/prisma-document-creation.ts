import "server-only";

import { randomUUID } from "node:crypto";
import { writeAuthorizationAuditEvent } from "@/lib/authz/audit";
import { prisma } from "@/lib/prisma";
import { resolveInternalTenantContext } from "@/lib/authz/tenant-context.mjs";
import { evaluateDocumentCreation } from "@/lib/authz/document-creation-policy.mjs";
import { createMfaAssuranceService } from "@/lib/auth/mfa-totp.mjs";
import type { Prisma } from "@/src/generated/prisma/client";
import type { F1Principal } from "@/lib/authz/prisma-document-access";

type Tx = Prisma.TransactionClient;

export type DocumentCreationAssurance = {
  level: "A1" | "A2" | "A3";
  verified: true;
  expiresAt: Date;
  evidenceId: string;
};

export type DocumentCreationAssuranceResolver = (input: {
  principalId: string;
  sessionId: string;
  organizationId: string;
  action: "document:create";
}, transaction?: Tx) => Promise<DocumentCreationAssurance | null>;

function denied(reason: string) {
  return { allowed: false as const, reason, context: null };
}

/**
 * F2 authorization boundary for document creation.
 *
 * The default resolver accepts only persisted, current A1 evidence. Assurance
 * is read through the same transaction as authorization and any creation.
 */
export type AuthorizedDocumentCreationAction = (
  tx: Tx,
  context: Record<string, unknown>,
) => Promise<{ resourceId?: string | null; value?: unknown }>;

export function createDocumentCreationAuthorizationService(
  database: typeof prisma = prisma,
  resolveAssurance: DocumentCreationAssuranceResolver = async (input, transaction) => {
    const evidence = await createMfaAssuranceService(transaction ?? database).resolveA1(input);
    return evidence ? { level: "A1" as const, verified: true as const, expiresAt: evidence.expiresAt, evidenceId: evidence.evidenceId } : null;
  },
) {
  return async function authorizeDocumentCreation(
    principal: F1Principal,
    correlationId: string = randomUUID(),
    onAuthorized?: AuthorizedDocumentCreationAction,
    retryCount = 0,
  ) {
    if (!principal?.id || !principal.authUserId || !principal.sessionId) {
      return denied("INVALID_REQUEST_CONTEXT");
    }
    if (!correlationId || correlationId.length > 128) {
      return denied("INVALID_CORRELATION_ID");
    }

    try {
      return await database.$transaction(async (tx: Tx) => {
        const now = new Date();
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
                  where: { id: principal.sessionId, expiresAt: { gt: now } },
                  select: { id: true },
                  take: 1,
                },
              },
            },
          },
        });

        let actorPrincipalId: string | null = null;
        let organizationId: string | null = null;
        let decision: { allowed: boolean; reason: string } = {
          allowed: false,
          reason: "INVALID_PRINCIPAL_OR_SESSION",
        };
        let context: Record<string, unknown> | null = null;
        let assuranceEvidenceId: string | null = null;

        if (
          verifiedPrincipal &&
          verifiedPrincipal.authUser.emailVerified &&
          verifiedPrincipal.authUser.sessions.length === 1
        ) {
          actorPrincipalId = verifiedPrincipal.id;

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

          if (verifiedPrincipal.principalType === "INTERNAL") {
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
            organizations: memberships.map((item) => item.organization),
            workspaces: memberships
              .map((item) => item.organization.defaultWorkspace)
              .filter((item) => item !== null),
          });

          if (tenant.allowed && tenant.context) {
            const membership = memberships.find(
              (item) => item.id === tenant.context?.membershipId,
            );
            const organization = membership?.organization;
            const workspace = organization?.defaultWorkspace;
            if (membership && organization && workspace) {
              organizationId = organization.id;
              let assurance: DocumentCreationAssurance | null = null;
              try {
                assurance = await resolveAssurance({
                  principalId: principal.id,
                  sessionId: principal.sessionId,
                  organizationId,
                  action: "document:create",
                }, tx);
                // A1 assurance without persisted evidence must fail closed.
                if (
                    assurance &&
                    (typeof assurance.evidenceId !== "string" ||
                        assurance.evidenceId.trim().length === 0)
                ) {
                    assurance = null;
                }

                assuranceEvidenceId = assurance?.evidenceId ?? null;
              } catch {
                // Treat assurance-provider failure as a distinct denial and
                // continue to the audit write; never skip the denial event.
                decision = { allowed: false, reason: "ASSURANCE_PROVIDER_UNAVAILABLE" };
              }

              if (decision.reason !== "ASSURANCE_PROVIDER_UNAVAILABLE") {
                decision = evaluateDocumentCreation({
                  principal: {
                    id: verifiedPrincipal.id,
                    type: verifiedPrincipal.principalType,
                    status: "ACTIVE",
                    emailVerified: true,
                  },
                  membership,
                  organization,
                  workspace,
                  assurance,
                  now: now.getTime(),
                });
              }
              if (decision.allowed) context = tenant.context;
            } else {
              decision = { allowed: false, reason: "AUTHORITATIVE_TENANT_CONTEXT_UNAVAILABLE" };
            }
          } else {
            decision = { allowed: false, reason: tenant.reason };
            organizationId = memberships.length === 1 ? memberships[0]?.organizationId ?? null : null;
          }
          } else {
            decision = { allowed: false, reason: "PRINCIPAL_TYPE_NOT_SUPPORTED" };
          }
        }

        // Any authorized resource mutation and its audit event share this
        // transaction. A failed audit write rolls the resource mutation back.
        const actionResult = decision.allowed && context && onAuthorized
          ? await onAuthorized(tx, context)
          : null;

        // Require a resource identifier before committing an ALLOW audit.
        if (
          decision.allowed &&
          onAuthorized &&
          (!actionResult ||
            typeof actionResult.resourceId !== "string" ||
            actionResult.resourceId.trim().length === 0)
        ) {
          throw new Error("AUTHORIZED_DOCUMENT_ACTION_DID_NOT_CREATE_RESOURCE");
        }
        await writeAuthorizationAuditEvent(tx, {
          actorPrincipalId,
          systemActor: actorPrincipalId ? null : "AUTHORIZATION_SERVICE",
          organizationId,
          resourceType: "DOCUMENT",
          resourceId: actionResult?.resourceId ?? null,
          action: "document:create",
          outcome: decision.allowed ? "ALLOW" : "DENY",
          reasonCode: decision.reason,
          correlationId,
          metadata: { policyVersion: "p1-f2-v1", assuranceEvidenceId },
        });

        return decision.allowed
          ? {
              allowed: true as const,
              reason: decision.reason,
              context,
              ...(actionResult?.value !== undefined ? { value: actionResult.value } : {}),
            }
          : denied(decision.reason);
      }, { isolationLevel: "Serializable" });
    } catch (error) {
    console.error(
        "[ITEM2_DIAGNOSTIC] transaction failure:",
        error instanceof Error
            ? `${error.name}: ${error.message}`
            : "Non-Error exception",
    );
      const retryableSerializationConflict =
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        (error as { code?: unknown }).code === "P2034";

      if (retryableSerializationConflict && retryCount < 2) {
        return authorizeDocumentCreation(
          principal,
          correlationId,
          onAuthorized,
          retryCount + 1,
        );
      }

      return denied(
        onAuthorized
          ? "DOCUMENT_REGISTRATION_TRANSACTION_FAILED"
          : "AUTHORIZATION_AUDIT_PERSISTENCE_FAILED",
      );
    }
  };
}

export const authorizeDocumentCreation = createDocumentCreationAuthorizationService();

