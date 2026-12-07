import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { createDocumentProcessingService } from "@/lib/documents/prisma-processing";

async function fixture() {
  const suffix = randomUUID();
  const user = await prisma.user.create({
    data: {
      id: `processing-user-${suffix}`,
      name: "Document processing test",
      email: `processing-${suffix}@example.test`,
      emailVerified: true,
    },
  });
  const principal = await prisma.contractLensPrincipal.create({
    data: { id: `processing-principal-${suffix}`, authUserId: user.id },
  });
  const organization = await prisma.organization.create({
    data: { name: `Processing organization ${suffix}` },
  });
  const workspace = await prisma.workspace.create({
    data: {
      organizationId: organization.id,
      name: `Default workspace ${suffix}`,
      isDefault: true,
    },
  });
  await prisma.organization.update({
    where: { id: organization.id },
    data: { defaultWorkspaceId: workspace.id },
  });
  const document = await prisma.document.create({
    data: {
      name: "processing.pdf",
      originalName: "processing.pdf",
      mimeType: "application/pdf",
      size: 100,
      extractedText: "",
      status: "PROCESSING",
      organizationId: organization.id,
      workspaceId: workspace.id,
      createdByPrincipalId: principal.id,
      quarantined: true,
    },
  });

  return {
    documentId: document.id,
    async cleanup() {
      await prisma.document.deleteMany({ where: { id: document.id } });
      await prisma.organization.updateMany({
        where: { id: organization.id },
        data: { defaultWorkspaceId: null },
      });
      await prisma.organization.deleteMany({ where: { id: organization.id } });
      await prisma.user.deleteMany({ where: { id: user.id } });
    },
  };
}

test("successful processing persists text and chunks before releasing quarantine", async () => {
  const data = await fixture();
  const service = createDocumentProcessingService(prisma);
  const extractedText = "First clause.";
  try {
    const result = await service.completeDocumentProcessing({
      documentId: data.documentId,
      extractedText,
      chunks: [{
        content: extractedText,
        chunkIndex: 0,
        startChar: 0,
        endChar: extractedText.length,
        pageNumber: 1,
      }],
    });
    assert.deepEqual(result, { completed: true, reason: "DOCUMENT_PROCESSED" });

    const document = await prisma.document.findUnique({
      where: { id: data.documentId },
      include: { chunks: true },
    });
    assert.equal(document?.status, "PROCESSED");
    assert.equal(document?.quarantined, false);
    assert.equal(document?.extractedText, extractedText);
    assert.equal(document?.chunks.length, 1);
    assert.equal(document?.chunks[0]?.content, extractedText);
  } finally {
    await data.cleanup();
  }
});

test("failed processing remains quarantined and does not expose extracted content", async () => {
  const data = await fixture();
  const service = createDocumentProcessingService(prisma);
  try {
    await prisma.documentChunk.create({
      data: {
        documentId: data.documentId,
        content: "must be removed",
        chunkIndex: 0,
        startChar: 0,
        endChar: 15,
      },
    });
    const result = await service.failDocumentProcessing({
      documentId: data.documentId,
      reason: "EXTRACTION_FAILED",
    });
    assert.deepEqual(result, { failed: true, reason: "DOCUMENT_PROCESSING_FAILED" });

    const document = await prisma.document.findUnique({
      where: { id: data.documentId },
      include: { chunks: true },
    });
    assert.equal(document?.status, "FAILED");
    assert.equal(document?.quarantined, true);
    assert.equal(document?.extractedText, "");
    assert.equal(document?.errorMessage, "Document text extraction failed.");
    assert.equal(document?.chunks.length, 0);
  } finally {
    await data.cleanup();
  }
});

test("processing cannot release a document without extracted text and chunks", async () => {
  const data = await fixture();
  const service = createDocumentProcessingService(prisma);
  try {
    const result = await service.completeDocumentProcessing({
      documentId: data.documentId,
      extractedText: " ",
      chunks: [],
    });
    assert.deepEqual(result, { completed: false, reason: "EXTRACTED_TEXT_REQUIRED" });

    const document = await prisma.document.findUnique({ where: { id: data.documentId } });
    assert.equal(document?.status, "PROCESSING");
    assert.equal(document?.quarantined, true);
  } finally {
    await data.cleanup();
  }
});

test("invalid chunk boundaries are rejected before database mutation", async () => {
  const data = await fixture();
  const service = createDocumentProcessingService(prisma);
  try {
    const result = await service.completeDocumentProcessing({
      documentId: data.documentId,
      extractedText: "First clause.",
      chunks: [{
        content: "First clause.",
        chunkIndex: 0,
        startChar: 0,
        endChar: 500,
      }],
    });
    assert.deepEqual(result, { completed: false, reason: "INVALID_DOCUMENT_CHUNK" });

    const document = await prisma.document.findUnique({ where: { id: data.documentId } });
    assert.equal(document?.status, "PROCESSING");
    assert.equal(document?.quarantined, true);
  } finally {
    await data.cleanup();
  }
});

test("terminal processing states cannot be transitioned a second time", async () => {
  const data = await fixture();
  const service = createDocumentProcessingService(prisma);
  try {
    const failed = await service.failDocumentProcessing({
      documentId: data.documentId,
      reason: "NO_READABLE_TEXT",
    });
    assert.equal(failed.failed, true);

    const completed = await service.completeDocumentProcessing({
      documentId: data.documentId,
      extractedText: "Not allowed after failure.",
      chunks: [{
        content: "Not allowed after failure.",
        chunkIndex: 0,
        startChar: 0,
        endChar: 26,
      }],
    });
    assert.deepEqual(completed, {
      completed: false,
      reason: "DOCUMENT_NOT_PROCESSABLE",
    });
  } finally {
    await data.cleanup();
  }
});

test("chunk content must exactly match its extracted-text character range", async () => {
  const data = await fixture();
  const service = createDocumentProcessingService(prisma);
  try {
    const result = await service.completeDocumentProcessing({
      documentId: data.documentId,
      extractedText: "First clause.",
      chunks: [{
        content: "Other clause.",
        chunkIndex: 0,
        startChar: 0,
        endChar: 13,
      }],
    });
    assert.deepEqual(result, { completed: false, reason: "INVALID_DOCUMENT_CHUNK" });
    const document = await prisma.document.findUnique({ where: { id: data.documentId } });
    assert.equal(document?.status, "PROCESSING");
    assert.equal(document?.quarantined, true);
  } finally {
    await data.cleanup();
  }
});
