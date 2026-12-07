import "server-only";

import type { Prisma } from "@/src/generated/prisma/client";

export type AuthorizationAuditEventInput = {
  actorPrincipalId?: string | null;
  systemActor?: string | null;
  organizationId?: string | null;
  resourceType: string;
  resourceId?: string | null;
  action: string;
  outcome: "ALLOW" | "DENY";
  reasonCode?: string | null;
  correlationId: string;
  metadata?: Prisma.InputJsonValue;
};

/**
 * Persist one privacy-safe authorization event in the caller's transaction.
 * Security-sensitive callers must not return an allow if this write fails.
 */
export async function writeAuthorizationAuditEvent(
  tx: Prisma.TransactionClient,
  event: AuthorizationAuditEventInput,
): Promise<void> {
  await tx.authorizationAuditEvent.create({
    data: {
      actorPrincipalId: event.actorPrincipalId ?? null,
      systemActor: event.systemActor ?? null,
      organizationId: event.organizationId ?? null,
      resourceType: event.resourceType,
      resourceId: event.resourceId ?? null,
      action: event.action,
      outcome: event.outcome,
      reasonCode: event.reasonCode ?? null,
      correlationId: event.correlationId,
      ...(event.metadata !== undefined ? { metadata: event.metadata } : {}),
    },
  });
}
