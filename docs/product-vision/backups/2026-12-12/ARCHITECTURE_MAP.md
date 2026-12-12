# ContractLens — Source-Backed Architecture Map

**Baseline:** original repository `Pedurabo/ContractLens`, branch `main`, reviewed 2026-12-05.  
**Purpose:** describe the currently inspected application, not the future target architecture.

## 1. Runtime shape

- Next.js App Router application with React and TypeScript.
- API route handlers under `app/api`.
- Prisma client with PostgreSQL adapter configured in `lib/prisma.ts`.
- Google Gemini provider configured in `lib/gemini.ts`.
- PDF/DOCX extraction through `lib/extract.ts`; chunking through `lib/chunking.ts`.
- Relational persistence for documents, chunks, chats, messages and citations.

## 2. User-facing route map

| Route | Current responsibility |
|---|---|
| `/` | Document library, upload and deletion |
| `/documents/[id]` | Single-document workspace, chat history, streaming Q&A and citation navigation |
| `/chat/multi` | Multi-document question and answer |
| `/compare` | Two-document clause/paragraph comparison |
| `/research` | Multi-round document research and evidence display |

## 3. API map

| API | Responsibility |
|---|---|
| `GET/POST /api/documents` | List and upload/process documents |
| `GET/DELETE /api/documents/[id]` | Retrieve processed document and delete document |
| `GET /api/documents/[id]/chats` | Retrieve saved chat history |
| `POST /api/chat` | Single-document streaming chat |
| `POST /api/chat/multi` | Multi-document streaming chat |
| `POST /api/chat/stop` | Stop an in-progress assistant message |
| `POST /api/compare` | Compare two processed documents |
| `POST /api/research` | Bounded multi-round document research |

## 4. Shared code

- `lib/prisma.ts`: database client and adapter.
- `lib/extract.ts`: PDF/DOCX text extraction.
- `lib/chunking.ts`: chunk creation and character offsets.
- `lib/gemini.ts`: Gemini client/model configuration.

## 5. Current data model

- `Document`: file metadata, extracted text, processing status.
- `DocumentChunk`: chunk content, index, character offsets, optional page number.
- `Chat`: chat anchored to one document.
- `Message`: user/assistant content and stopped status.
- `Citation`: message/document links, quote, verification flag, offsets and optional page.

No user, organisation, tenant, membership, role, permission, audit-event, file-object, job or entitlement model was found in the inspected Prisma schema.

## 6. Key trust and data flows

1. Browser uploads PDF/DOCX to `POST /api/documents`.
2. Server validates presence, non-zero size and declared MIME type; creates PROCESSING record.
3. Server extracts text, chunks it, and persists extracted text/chunks.
4. Chat, comparison and research routes load document content from Prisma and call Gemini as required.
5. Candidate quotations are checked against extracted source text; verified citations carry character offsets.
6. Browser uses offsets to navigate to source text.

## 7. Trust boundaries and known gaps

- **Browser/API:** no application-level authenticated principal or ownership enforcement evidenced in inspected routes.
- **API/database:** records are addressed by IDs; visible queries lack owner/tenant scoping.
- **Document/AI:** uploaded contract text is untrusted; research history contains retrieved document text.
- **AI/evidence:** quotation presence is verified, but semantic correctness of legal analysis is not independently proven.
- **Database/migrations:** PostgreSQL schema/runtime configuration conflicts with SQLite migration lock/initial migration.
- **Operations:** README claims Vercel/PostgreSQL deployment, but live deployment, backups, monitoring and restore are not independently verified.

## 8. Architecture interpretation

The present application is a compact single Next.js application with server-side route handlers, Prisma persistence and Gemini orchestration. The enterprise target should evolve through shared identity, tenant context, authorisation, document/evidence services, workflow, audit and observability foundations rather than creating disconnected module silos.

This map is source-derived and does not assert live production topology or runtime health.
