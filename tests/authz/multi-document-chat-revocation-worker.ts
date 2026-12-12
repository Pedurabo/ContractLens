import { PrismaClient } from "../../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { createDocumentAccessService } from "../../lib/authz/prisma-document-access";
import { createMultiDocumentChatService } from "../../lib/chat/multi-document-chat";

const databaseUrl = process.env.CONTRACTLENS_W3_TEST_DATABASE_URL;
if (!databaseUrl) throw new Error("W3 subprocess requires CONTRACTLENS_W3_TEST_DATABASE_URL.");
const parsed = new URL(databaseUrl);
if (!["postgres:", "postgresql:"].includes(parsed.protocol) ||
    parsed.hostname !== "127.0.0.1" || parsed.port !== "5433" ||
    parsed.pathname !== "/contractlens_w3_acceptance_20261212") {
  throw new Error("W3 subprocess database guard rejected the database target.");
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });
const input = JSON.parse(process.argv[2] ?? "{}") as {
  principal: { id: string; authUserId: string; sessionId: string };
  documentIds: string[];
};
try {
  await prisma.$connect();
  const service = createMultiDocumentChatService({
    database: prisma,
    authorizeDocument: createDocumentAccessService(prisma),
    generateAnswer: async () => {
      throw new Error("Provider must not be called after committed grant revocation.");
    },
  });
  const result = await service({
    principal: input.principal,
    documentIds: input.documentIds,
    question: "Check access after grant revocation.",
  });
  process.stdout.write("W3_RESULT:" + JSON.stringify(result) + "\n");
} finally {
  await prisma.$disconnect();
}
