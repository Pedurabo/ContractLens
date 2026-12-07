import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { PrismaClient } from "../../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
type Fixture = {
  userIds: string[];
  principalIds: string[];
  organizationId: string | null;
  workspaceId: string | null;
  documentIds: string[];
  chatIds: string[];
};

type RequestOptions = {
  method?: string;
  cookie?: string;
  body?: unknown;
  origin?: string;
};

type AuthenticatedUser = {
  email: string;
  userId: string;
  principalId: string;
  cookie: string;
};

const databaseUrl = process.env.DATABASE_URL;
assert.ok(databaseUrl, "DATABASE_URL must be configured for HTTP acceptance");

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: databaseUrl }),
});

const baseUrl = process.env.CONTRACTLENS_BASE_URL ?? "http://127.0.0.1:3000";
const secondaryBaseUrl =
  process.env.CONTRACTLENS_SECONDARY_BASE_URL ?? "http://127.0.0.1:3001";
const resendEndpoint =
  process.env.RESEND_MOCK_ENDPOINT ?? "http://127.0.0.1:4010";

const password = "ContractLens-F2-HTTP-Test-Password-2026!";
const confidentialDocumentText = "F2-HTTP-CONFIDENTIAL-DOCUMENT-TEXT";
const confidentialChunkText = "F2-HTTP-CONFIDENTIAL-CHUNK-TEXT";
const confidentialChatText = "F2-HTTP-CONFIDENTIAL-CHAT-TEXT";
const confidentialCitationText = "F2-HTTP-CONFIDENTIAL-CITATION-TEXT";

const documentId = `f2-http-document-${randomUUID()}`;
const chatId = `f2-http-chat-${randomUUID()}`;
const noHistoryDocumentId = `f2-http-no-history-${randomUUID()}`;
const invalidLineageDocumentId = `f2-http-invalid-lineage-${randomUUID()}`;
const invalidLineageChatId = `f2-http-invalid-chat-${randomUUID()}`;

const fixture: Fixture = {
  userIds: [],
  principalIds: [],
  organizationId: null,
  workspaceId: null,
  documentIds: [],
  chatIds: [],
};

function requestAt(
  url: string,
  path: string,
  {
    method = "GET",
    cookie,
    body,
    origin = baseUrl,
  }: RequestOptions = {},
): Promise<Response> {
  const headers = new Headers({ Origin: origin });
  if (cookie) headers.set("Cookie", cookie);
  if (body !== undefined) headers.set("Content-Type", "application/json");

  return fetch(new URL(path, url), {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    redirect: "manual",
  });
}

async function waitForResendMock(): Promise<void> {
  const deadline = Date.now() + 30000;
  let lastError;

  while (Date.now() < deadline) {
    try {
      const response = await fetch(
        `${resendEndpoint}/messages/latest?to=${encodeURIComponent("f2-readiness@contractlens.invalid")}`,
      );

      // An empty mailbox may return 404; that still proves the mock is listening.
      if (response.status === 200 || response.status === 404) return;
      lastError = new Error(`Resend mock returned HTTP ${response.status}`);
    } catch (error) {
      lastError = error;
    }

    await new Promise((resolve) => setTimeout(resolve, 500));
  }

  throw new Error(`Resend mock did not become ready: ${lastError}`);
}
async function waitForApplication(url: string): Promise<void> {
  const deadline = Date.now() + 90000;
  let lastError;

  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${url}/api/auth/get-session`);
      if (response.status === 200) return;
      lastError = new Error(`Readiness returned HTTP ${response.status}`);
    } catch (error) {
      lastError = error;
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }

  throw new Error(`Application did not become ready at ${url}: ${lastError}`);
}

async function latestVerificationUrl(email: string): Promise<string> {
  const response = await fetch(
    `${resendEndpoint}/messages/latest?to=${encodeURIComponent(email)}`,
  );
  const text = await response.text();

  assert.equal(response.status, 200, `Resend mock lookup failed: ${text}`);

  const match = text.match(/https?:\/\/[^\s"'<>]+/);
  assert.ok(match, `No verification URL found in mocked email: ${text}`);

  return match[0];
}

function sessionCookie(response: Response): string {
  const setCookies =
    typeof response.headers.getSetCookie === "function"
      ? response.headers.getSetCookie()
      : [response.headers.get("set-cookie") ?? ""];

  const combined = setCookies.join("; ");
  const match = combined.match(/(?:^|;\s*)((?:__Secure-)?better-auth\.session_token=[^;]+)/i);

  assert.ok(match, `Sign-in did not issue a session cookie: ${combined}`);
  assert.match(combined, /httponly/i, "Session cookie must be HttpOnly");
  assert.match(combined, /samesite=lax/i, "Session cookie must use SameSite=Lax");

  return match[1];
}

async function createAuthenticatedUser(label: string): Promise<AuthenticatedUser> {
  const email = `f2-http-${label}-${randomUUID()}@contractlens.invalid`;

  const signup = await requestAt(baseUrl, "/api/auth/sign-up/email", {
    method: "POST",
    body: {
      name: `F2 HTTP ${label}`,
      email,
      password,
      callbackURL: `${baseUrl}/`,
    },
  });

  const signupText = await signup.text();
  assert.equal(signup.status, 200, `${label} signup failed: ${signupText}`);

  const signupPayload = JSON.parse(signupText);
  const userId = signupPayload.user?.id;
  assert.ok(userId, `${label} signup did not return a user ID`);
  fixture.userIds.push(userId);

  const signupCookies =
    typeof signup.headers.getSetCookie === "function"
      ? signup.headers.getSetCookie()
      : [signup.headers.get("set-cookie") ?? ""];

  assert.equal(
    signupCookies.some((value) => /(?:__Secure-)?better-auth\.session_token=/i.test(value)),
    false,
    "Signup must not issue a session when autoSignIn is disabled",
  );

  const principal = await prisma.contractLensPrincipal.findUnique({
    where: { authUserId: userId },
  });

  assert.ok(principal, `${label} signup did not create a ContractLens principal`);
  fixture.principalIds.push(principal.id);
  assert.equal(principal.status, "PENDING_EMAIL_VERIFICATION");

  const verificationUrl = await latestVerificationUrl(email);
  const verification = await fetch(verificationUrl, {
    headers: { Origin: baseUrl },
    redirect: "manual",
  });

  assert.ok(
    verification.status >= 200 && verification.status < 400,
    `${label} email verification failed: HTTP ${verification.status}`,
  );

  const verifiedPrincipal =
    await prisma.contractLensPrincipal.findUnique({
      where: { authUserId: userId },
    });

  assert.ok(
    verifiedPrincipal,
    `${label} email verification did not preserve the ContractLens principal`,
  );
  assert.equal(verifiedPrincipal.status, "ACTIVE");

  const signin = await requestAt(baseUrl, "/api/auth/sign-in/email", {
    method: "POST",
    body: { email, password },
  });

  const signinText = await signin.text();
  assert.equal(signin.status, 200, `${label} signin failed: ${signinText}`);

  return {
    email,
    userId,
    principalId: verifiedPrincipal.id,
    cookie: sessionCookie(signin),
  };
}

async function assertNoConfidentialContent(response: Response, label: string): Promise<string> {
  const body = await response.text();

  for (const secret of [
    confidentialDocumentText,
    confidentialChunkText,
    confidentialChatText,
    confidentialCitationText,
  ]) {
    assert.equal(
      body.includes(secret),
      false,
      `${label} exposed confidential content: ${secret}`,
    );
  }

  return body;
}

async function assertDocumentAllowed(url: string, cookie: string, label: string): Promise<void> {
  const response = await requestAt(url, `/api/documents/${documentId}`, {
    cookie,
  });

  const body = await response.text();
  assert.equal(response.status, 200, `${label} document read failed: ${body}`);

  const payload = JSON.parse(body);
  assert.equal(payload.id, documentId);
  assert.equal(payload.extractedText, confidentialDocumentText);
  assert.equal(payload.chunks.length, 1);
  assert.equal(payload.chunks[0].content, confidentialChunkText);
}

async function assertDocumentDenied(url: string, cookie: string, label: string): Promise<void> {
  const response = await requestAt(url, `/api/documents/${documentId}`, {
    cookie,
  });

  assert.equal(response.status, 404, `${label} must receive document 404`);
  await assertNoConfidentialContent(response, label);
}

async function assertChatAllowed(url: string, cookie: string, label: string): Promise<void> {
  const response = await requestAt(
    url,
    `/api/documents/${documentId}/chats`,
    { cookie },
  );

  const body = await response.text();
  assert.equal(response.status, 200, `${label} chat history failed: ${body}`);

  const payload = JSON.parse(body);
  assert.equal(payload.chatId, chatId);
  assert.equal(payload.messages.length, 1);
  assert.equal(payload.messages[0].content, confidentialChatText);
  assert.equal(
    payload.messages[0].citations[0].quote,
    confidentialCitationText,
  );
}

async function assertChatDenied(url: string, cookie: string, label: string): Promise<void> {
  const response = await requestAt(
    url,
    `/api/documents/${documentId}/chats`,
    { cookie },
  );

  assert.equal(response.status, 404, `${label} must receive chat-history 404`);
  await assertNoConfidentialContent(response, label);
}

async function cleanupFixture(): Promise<void> {
  const documentIds = fixture.documentIds;
  const chatIds = fixture.chatIds;

  if (fixture.principalIds.length || documentIds.length || chatIds.length) {
    await prisma.authorizationAuditEvent.deleteMany({
      where: {
        OR: [
          ...(fixture.principalIds.length
            ? [{ actorPrincipalId: { in: fixture.principalIds } }]
            : []),
          ...([...documentIds, ...chatIds].length
            ? [{ resourceId: { in: [...documentIds, ...chatIds] } }]
            : []),
        ],
      },
    });
  }

  // Citations must be removed before their source records.
  if (documentIds.length) {
    await prisma.citation.deleteMany({
      where: { documentId: { in: documentIds } },
    });
  }

  if (chatIds.length) {
    await prisma.message.deleteMany({
      where: { chatId: { in: chatIds } },
    });
    await prisma.chatDocumentSource.deleteMany({
      where: { chatId: { in: chatIds } },
    });
    await prisma.chat.deleteMany({
      where: { id: { in: chatIds } },
    });
  }

  if (documentIds.length) {
    await prisma.documentChunk.deleteMany({
      where: { documentId: { in: documentIds } },
    });
    await prisma.resourceGrant.deleteMany({
      where: { documentId: { in: documentIds } },
    });
    await prisma.document.deleteMany({
      where: { id: { in: documentIds } },
    });
  }

  if (fixture.organizationId) {
    await prisma.membership.deleteMany({
      where: { organizationId: fixture.organizationId },
    });

    await prisma.organization.updateMany({
      where: { id: fixture.organizationId },
      data: { defaultWorkspaceId: null },
    });
  }

  if (fixture.workspaceId) {
    await prisma.workspace.deleteMany({
      where: { id: fixture.workspaceId },
    });
  }

  if (fixture.organizationId) {
    await prisma.organization.deleteMany({
      where: { id: fixture.organizationId },
    });
  }

  if (fixture.userIds.length) {
    await prisma.user.deleteMany({
      where: { id: { in: fixture.userIds } },
    });
  }
}

async function main(): Promise<void> {
  await prisma.$connect();

  try {
    await waitForResendMock();
    await waitForApplication(baseUrl);
    await waitForApplication(secondaryBaseUrl);

    console.log("PASS both application instances are ready");

    const owner = await createAuthenticatedUser("owner");
    const recipient = await createAuthenticatedUser("recipient");
    const unrelated = await createAuthenticatedUser("unrelated");

    console.log("PASS three independent users registered, verified and signed in");

    const organization = await prisma.organization.create({
      data: {
        name: `F2 HTTP Acceptance ${randomUUID()}`,
      },
    });

    fixture.organizationId = organization.id;

    const workspace = await prisma.workspace.create({
      data: {
        organizationId: organization.id,
        name: "F2 HTTP Acceptance Workspace",
        isDefault: true,
      },
    });

    fixture.workspaceId = workspace.id;

    await prisma.organization.update({
      where: { id: organization.id },
      data: { defaultWorkspaceId: workspace.id },
    });

    const ownerMembership = await prisma.membership.create({
      data: {
        principalId: owner.principalId,
        organizationId: organization.id,
        role: "OWNER",
        status: "ACTIVE",
      },
    });

    await prisma.membership.create({
      data: {
        principalId: recipient.principalId,
        organizationId: organization.id,
        role: "MEMBER",
        status: "ACTIVE",
      },
    });

    const document = await prisma.document.create({
      data: {
        id: documentId,
        name: "F2 HTTP Confidential Agreement",
        originalName: "f2-http-agreement.pdf",
        mimeType: "application/pdf",
        size: 128,
        extractedText: confidentialDocumentText,
        status: "PROCESSED",
        organizationId: organization.id,
        workspaceId: workspace.id,
        createdByPrincipalId: owner.principalId,
        quarantined: false,
      },
    });

    fixture.documentIds.push(document.id);

    await prisma.documentChunk.create({
      data: {
        documentId: document.id,
        content: confidentialChunkText,
        chunkIndex: 0,
        startChar: 0,
        endChar: confidentialChunkText.length,
        pageNumber: 1,
      },
    });

    const grant = await prisma.resourceGrant.create({
      data: {
        organizationId: organization.id,
        workspaceId: workspace.id,
        documentId: document.id,
        recipientPrincipalId: recipient.principalId,
        grantorPrincipalId: owner.principalId,
        grantorMembershipId: ownerMembership.id,
        grantorPolicyVersion: "p1-f2-v1",
        permissions: {
          create: [{ action: "document:read" }],
        },
      },
    });

    const chat = await prisma.chat.create({
      data: {
        id: chatId,
        documentId: document.id,
        organizationId: organization.id,
        workspaceId: workspace.id,
        title: "F2 HTTP Acceptance Chat",
      },
    });

    fixture.chatIds.push(chat.id);

    const source = await prisma.chatDocumentSource.create({
      data: {
        chatId: chat.id,
        documentId: document.id,
        organizationId: organization.id,
        workspaceId: workspace.id,
        sourceOrder: 1,
        sourceKind: "PRIMARY",
      },
    });

    const message = await prisma.message.create({
      data: {
        chatId: chat.id,
        role: "assistant",
        content: confidentialChatText,
      },
    });

    await prisma.citation.create({
      data: {
        messageId: message.id,
        documentId: document.id,
        sourceId: source.id,
        quote: confidentialCitationText,
        verified: true,
        startChar: 0,
        endChar: confidentialCitationText.length,
        pageNumber: 1,
      },
    });

    // Isolated authorized document with no chat history.
    const noHistoryDocument = await prisma.document.create({
      data: {
        id: noHistoryDocumentId,
        name: "F2 HTTP No Chat History",
        originalName: "f2-http-no-history.pdf",
        mimeType: "application/pdf",
        size: 64,
        extractedText: confidentialDocumentText,
        status: "PROCESSED",
        organizationId: organization.id,
        workspaceId: workspace.id,
        createdByPrincipalId: owner.principalId,
        quarantined: false,
      },
    });
    fixture.documentIds.push(noHistoryDocument.id);

    await prisma.resourceGrant.create({
      data: {
        organizationId: organization.id,
        workspaceId: workspace.id,
        documentId: noHistoryDocument.id,
        recipientPrincipalId: recipient.principalId,
        grantorPrincipalId: owner.principalId,
        grantorMembershipId: ownerMembership.id,
        grantorPolicyVersion: "p1-f2-v1",
        permissions: {
          create: [{ action: "document:read" }],
        },
      },
    });

    // Isolated authorized document whose only chat deliberately has no
    // ChatDocumentSource row. The route query retrieves it, and the
    // single-document lineage validator must reject its zero-source lineage.
    const invalidLineageDocument = await prisma.document.create({
      data: {
        id: invalidLineageDocumentId,
        name: "F2 HTTP Invalid Chat Lineage",
        originalName: "f2-http-invalid-lineage.pdf",
        mimeType: "application/pdf",
        size: 64,
        extractedText: confidentialDocumentText,
        status: "PROCESSED",
        organizationId: organization.id,
        workspaceId: workspace.id,
        createdByPrincipalId: owner.principalId,
        quarantined: false,
      },
    });
    fixture.documentIds.push(invalidLineageDocument.id);

    await prisma.resourceGrant.create({
      data: {
        organizationId: organization.id,
        workspaceId: workspace.id,
        documentId: invalidLineageDocument.id,
        recipientPrincipalId: recipient.principalId,
        grantorPrincipalId: owner.principalId,
        grantorMembershipId: ownerMembership.id,
        grantorPolicyVersion: "p1-f2-v1",
        permissions: {
          create: [{ action: "document:read" }],
        },
      },
    });

    const invalidLineageChat = await prisma.chat.create({
      data: {
        id: invalidLineageChatId,
        documentId: invalidLineageDocument.id,
        organizationId: organization.id,
        workspaceId: workspace.id,
        title: "F2 HTTP Invalid Lineage Chat",
      },
    });
    fixture.chatIds.push(invalidLineageChat.id);

    console.log("PASS isolated no-history and invalid-lineage fixtures created");
    console.log("PASS tenant, document, chunk, grant and valid chat lineage created");

    await assertDocumentAllowed(baseUrl, recipient.cookie, "recipient / primary");
    await assertChatAllowed(baseUrl, recipient.cookie, "recipient / primary");
    console.log("PASS granted recipient reads document, chunk and valid chat history on primary");

    await assertDocumentDenied(baseUrl, unrelated.cookie, "unrelated / primary");
    await assertChatDenied(baseUrl, unrelated.cookie, "unrelated / primary");
    console.log("PASS unrelated principal receives indistinguishable 404 denials on primary");

    await assertDocumentAllowed(
      secondaryBaseUrl,
      recipient.cookie,
      "recipient / secondary",
    );
    await assertChatAllowed(
      secondaryBaseUrl,
      recipient.cookie,
      "recipient / secondary",
    );
    await assertDocumentDenied(
      secondaryBaseUrl,
      unrelated.cookie,
      "unrelated / secondary",
    );
    await assertChatDenied(
      secondaryBaseUrl,
      unrelated.cookie,
      "unrelated / secondary",
    );
    console.log("PASS allow and deny decisions reproduced on secondary instance");

    const allowedAudit =
      await prisma.authorizationAuditEvent.findFirst({
        where: {
          actorPrincipalId: recipient.principalId,
          resourceType: "DOCUMENT_CHAT_HISTORY",
          resourceId: chat.id,
          action: "chat:history:read",
          reasonCode: "AUTHORIZED_SINGLE_DOCUMENT_LINEAGE",
          outcome: "ALLOW",
        },
      });

    assert.ok(
      allowedAudit,
      "Authorized chat-history access must persist an ALLOW audit event",
    );
    assert.equal(
      (allowedAudit.metadata as { parentDocumentId?: string } | null)?.parentDocumentId,
      document.id,
      "ALLOW audit must identify the parent document in metadata",
    );

    const deniedAudit =
      await prisma.authorizationAuditEvent.findFirst({
        where: {
          actorPrincipalId: unrelated.principalId,
          resourceType: "DOCUMENT_CHAT_HISTORY",
          resourceId: null,
          action: "chat:history:read",
          reasonCode: "PARENT_DOCUMENT_ACCESS_DENIED",
          outcome: "DENY",
        },
      });

    assert.ok(
      deniedAudit,
      "Unauthorized chat-history access must persist a DENY audit event",
    );
    assert.equal(
      (deniedAudit.metadata as { parentDocumentId?: string } | null)?.parentDocumentId,
      document.id,
      "DENY audit must identify the parent document in metadata",
    );


    // NO_CHAT_HISTORY: parent document access is allowed, but no chat exists.
    const noHistoryResponse = await requestAt(
      baseUrl,
      `/api/documents/${noHistoryDocument.id}/chats`,
      { cookie: recipient.cookie },
    );

    const noHistoryBody = await noHistoryResponse.text();
    assert.equal(
      noHistoryResponse.status,
      200,
      `Authorized document without chat history must return 200: ${noHistoryBody}`,
    );

    const noHistoryPayload = JSON.parse(noHistoryBody);
    assert.equal(noHistoryPayload.chatId, null);
    assert.deepEqual(noHistoryPayload.messages, []);

    const noHistoryAudit = await prisma.authorizationAuditEvent.findFirst({
      where: {
        actorPrincipalId: recipient.principalId,
        resourceType: "DOCUMENT_CHAT_HISTORY",
        resourceId: null,
        action: "chat:history:read",
        reasonCode: "NO_CHAT_HISTORY",
        outcome: "ALLOW",
      },
    });

    assert.ok(
      noHistoryAudit,
      "No-chat-history response must persist an ALLOW audit event",
    );
    assert.equal(
      (noHistoryAudit.metadata as { lineageValidated?: boolean } | null)
        ?.lineageValidated,
      true,
    );
    assert.equal(
      (noHistoryAudit.metadata as { parentDocumentId?: string } | null)?.parentDocumentId,
      noHistoryDocument.id,
      "NO_CHAT_HISTORY audit must identify the parent document",
    );

    console.log("PASS NO_CHAT_HISTORY returns empty history and persists ALLOW audit");

    // SOURCE_LINEAGE_INVALID: the chat exists, but has zero source rows.
    const invalidLineageResponse = await requestAt(
      baseUrl,
      `/api/documents/${invalidLineageDocument.id}/chats`,
      { cookie: recipient.cookie },
    );

    assert.equal(
      invalidLineageResponse.status,
      404,
      "A chat with invalid source lineage must return indistinguishable 404",
    );
    await assertNoConfidentialContent(
      invalidLineageResponse,
      "invalid chat lineage",
    );

    const invalidLineageAudit =
      await prisma.authorizationAuditEvent.findFirst({
        where: {
          actorPrincipalId: recipient.principalId,
          resourceType: "DOCUMENT_CHAT_HISTORY",
          resourceId: invalidLineageChat.id,
          action: "chat:history:read",
          reasonCode: "SOURCE_LINEAGE_INVALID",
          outcome: "DENY",
        },
      });

    assert.ok(
      invalidLineageAudit,
      "Invalid chat lineage must persist a DENY audit event",
    );
    assert.equal(
      (invalidLineageAudit.metadata as { lineageValidated?: boolean } | null)
        ?.lineageValidated,
      false,
    );
    assert.equal(
      (invalidLineageAudit.metadata as { parentDocumentId?: string } | null)?.parentDocumentId,
      invalidLineageDocument.id,
      "SOURCE_LINEAGE_INVALID audit must identify the parent document",
    );

    console.log("PASS SOURCE_LINEAGE_INVALID returns 404 and persists DENY audit");
    console.log("PASS persisted authorization ALLOW and DENY audit events");

    await prisma.resourceGrant.update({
      where: { id: grant.id },
      data: {
        status: "REVOKED",
        revokedAt: new Date(),
      },
    });

    await assertDocumentDenied(
      baseUrl,
      recipient.cookie,
      "revoked recipient / primary",
    );
    await assertChatDenied(
      baseUrl,
      recipient.cookie,
      "revoked recipient / primary",
    );
    await assertDocumentDenied(
      secondaryBaseUrl,
      recipient.cookie,
      "revoked recipient / secondary",
    );
    await assertChatDenied(
      secondaryBaseUrl,
      recipient.cookie,
      "revoked recipient / secondary",
    );

    console.log("PASS grant revocation removes access on both instances");

    const deleteResponse = await requestAt(
      baseUrl,
      `/api/documents/${document.id}`,
      {
        method: "DELETE",
        cookie: recipient.cookie,
      },
    );

    assert.equal(
      deleteResponse.status,
      503,
      "Authenticated document DELETE must remain operation-gated",
    );

    const unchangedDocument = await prisma.document.findUnique({
      where: { id: document.id },
    });

    assert.ok(unchangedDocument, "Blocked DELETE must not remove the document");
    assert.equal(
      unchangedDocument.extractedText,
      confidentialDocumentText,
      "Blocked DELETE must not mutate document content",
    );

    console.log("PASS DELETE remains 503 and the document remains unchanged");

    const revokedAudit =
      await prisma.authorizationAuditEvent.findFirst({
        where: {
          actorPrincipalId: recipient.principalId,
          resourceType: "DOCUMENT_CHAT_HISTORY",
          resourceId: null,
          action: "chat:history:read",
          reasonCode: "PARENT_DOCUMENT_ACCESS_DENIED",
          outcome: "DENY",
        },
      });

    assert.ok(
      revokedAudit,
      "Post-revocation denial must persist an authorization audit event",
    );
    assert.equal(
      (revokedAudit.metadata as { parentDocumentId?: string } | null)?.parentDocumentId,
      document.id,
      "Post-revocation DENY audit must identify the parent document",
    );

    console.log("PASS post-revocation denial audit persisted");
    console.log("P1-F2 HTTP ACCEPTANCE TEST PASSED");
  } finally {
    try {
      await cleanupFixture();
    } finally {
      await prisma.$disconnect();
    }
  }
}

main().catch((error) => {
  console.error("P1-F2 HTTP ACCEPTANCE TEST FAILED:", error);
  process.exitCode = 1;
});
