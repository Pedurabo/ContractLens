import "server-only";

import { randomUUID } from "node:crypto";
import {
  evaluateDocumentUploadMetadata,
} from "@/lib/documents/upload-policy.mjs";
import { prisma } from "@/lib/prisma";
import {
  createDocumentCreationAuthorizationService,
  type DocumentCreationAssuranceResolver,
} from "@/lib/authz/prisma-document-creation";
import type { F1Principal } from "@/lib/authz/prisma-document-access";

export type DocumentRegistrationMetadata = {
  fileName: string;
  mimeType: string;
  size: number;
};

function invalid(reason: string) {
  return { allowed: false as const, reason, context: null };
}

/**
 * Atomically registers an authorized document in the trusted tenant.
 *
 * This creates metadata only: no upload bytes are accepted or stored here.
 * Every new record starts PROCESSING and quarantined. The upload endpoint
 * remains separately gated until a compatible transfer and processing path
 * is implemented and accepted.
 */
export function createDocumentRegistrationService(
  database: typeof prisma = prisma,
  resolveAssurance: DocumentCreationAssuranceResolver = async () => null,
) {
  const authorize = createDocumentCreationAuthorizationService(
    database,
    resolveAssurance,
  );

  return async function registerDocument(
    principal: F1Principal,
    metadata: DocumentRegistrationMetadata,
    correlationId = randomUUID(),
  ) {
    const metadataDecision = evaluateDocumentUploadMetadata(metadata);
    if (!metadataDecision.allowed) return invalid(metadataDecision.reason);

    const result = await authorize(principal, correlationId, async (tx, context) => {
      const document = await tx.document.create({
        data: {
          name: metadata.fileName,
          originalName: metadata.fileName,
          mimeType: metadata.mimeType,
          size: metadata.size,
          extractedText: "",
          status: "PROCESSING",
          organizationId: context.organizationId as string,
          workspaceId: context.workspaceId as string,
          createdByPrincipalId: context.principalId as string,
          quarantined: true,
        },
        select: {
          id: true,
          name: true,
          originalName: true,
          mimeType: true,
          size: true,
          status: true,
          organizationId: true,
          workspaceId: true,
          createdByPrincipalId: true,
          quarantined: true,
          createdAt: true,
        },
      });

      return {
        resourceId: document.id,
        value: {
          id: document.id,
          name: document.name,
          mimeType: document.mimeType,
          size: document.size,
          status: document.status,
          quarantined: document.quarantined,
          createdAt: document.createdAt,
        },
      };
    });

    if (!result.allowed) return result;
    return {
      allowed: true as const,
      reason: result.reason,
      context: result.context,
      document: result.value,
    };
  };
}

export const registerDocument = createDocumentRegistrationService();
