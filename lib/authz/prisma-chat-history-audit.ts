import "server-only";

import { randomUUID } from "node:crypto";
import { writeAuthorizationAuditEvent } from "@/lib/authz/audit";
import type { PrismaClient } from "@/src/generated/prisma/client";
import type { Prisma } from "@/src/generated/prisma/client";

type Tx = Prisma.TransactionClient;

export type ChatHistoryAuditInput = {
  actorPrincipalId: string;
  organizationId: string | null;
  documentId: string;
  chatId: string | null;
  outcome: "ALLOW" | "DENY";
  reasonCode: string;
  lineageValidated: boolean;
  authorizationReason?: string;
};

/**
 * Persist a privacy-safe audit event for a derived chat-history read.
 * The route must await this before returning history; persistence failure
 * therefore fails closed. Parent-document authorization remains separate.
 */
export function createChatHistoryAuditService(database?: PrismaClient) {
  return async function auditChatHistory(input: ChatHistoryAuditInput) {
    const correlationId = randomUUID();

    const db = database ?? (await import("@/lib/prisma")).prisma;

    await db.$transaction(async (tx: Tx) => {
      await writeAuthorizationAuditEvent(tx, {
        actorPrincipalId: input.actorPrincipalId,
        organizationId: input.organizationId,
        resourceType: "DOCUMENT_CHAT_HISTORY",
        resourceId: input.chatId,
        action: "chat:history:read",
        outcome: input.outcome,
        reasonCode: input.reasonCode,
        correlationId,
        metadata: {
          policyVersion: "p1-f2-v1",
          parentDocumentId: input.documentId,
          lineageValidated: input.lineageValidated,
          ...(input.authorizationReason
            ? { authorizationReason: input.authorizationReason }
            : {}),
        },
      });
    }, { isolationLevel: "RepeatableRead" });

    return correlationId;
  };
}

export const auditChatHistory = createChatHistoryAuditService();
