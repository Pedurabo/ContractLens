# P1-F2 — Protected data-access source inventory

**Status:** Initial read-only source-path inventory completed 2026-12-07; update as implementation discovers additional paths.  
**Source branch:** `feature/p1-f1-core-identity-session`  
**Source commit inspected:** `a7373b0fdec7c0238875ecfe4e3221987b020a2f`  
**P1-F2 implementation branch:** `feature/p1-f2-tenant-resource-authorization`

## 1. Repository inventory

The recursive Git tree at the inspected source commit contained 79 tracked files. Relevant application and persistence areas:

- 9 API route files: one Better Auth route and eight protected application API route files.
- 7 application pages/layout/style files.
- 10 application/library service modules, including auth, Prisma, extraction, chunking and Gemini integration.
- Prisma schema, one legacy initial migration and migration lock.
- 11 generated Prisma client/model files.
- Authentication unit/runtime tests and three CI workflows.

No additional API route file, Server Action file, scheduled job, queue worker or separate object-storage/search adapter was present in the tracked tree at this source commit. This statement is limited to the inspected tree and does not establish hosting-side or untracked runtime behaviour.

## 2. Protected entry points

| Entry point | Existing data path | F2 requirement |
|---|---|---|
| `GET /api/documents` | Global `document.findMany` | Tenant/visibility predicate on list, count, ordering and pagination. |
| `POST /api/documents` | Creates Document before extraction; then updates Document and creates chunks | Resolve context first; stamp tenant/workspace/creator from context; no client ownership fields; atomic source metadata and chunk lineage. |
| `GET /api/documents/[id]` | Loads Document and chunks by document ID | Authorize exact document before content/chunk read. |
| `DELETE /api/documents/[id]` | Fetches then deletes by document ID | Exact delete permission and tenant-scoped atomic mutation. |
| `GET /api/documents/[id]/chats` | Loads document then latest Chat/messages/verified citations | Scope every relationship and require citation source lineage. |
| `POST /api/chat` | Loads Document/chunks, creates Chat/Messages, calls Gemini, streams and writes citations | Authorize before content read, write and provider call; bind chat to authorized source set; revalidate stream. |
| `POST /api/chat/multi` | Loads all requested Documents/chunks; anchors Chat to first Document; calls Gemini and writes citations for multiple sources | Authorize every unique source before reading any; persist complete source set; all-or-nothing denial; revalidate stream. |
| `POST /api/chat/stop` | Loads Message by ID and accepts client-supplied content for update | Resolve Message → Chat → source set; do not trust caller content as persisted server output. |
| `POST /api/compare` | Loads two documents and compares content through Gemini | Independently authorize both before reading either or invoking provider. |
| `POST /api/research` | Loads one Document/chunks and streams multi-round research/tool output | Authorize source before reads/provider/tools; revalidate source authorization while streaming. |

All protected handlers currently call the F1 authentication boundary and the unconditional HTTP 503 resource gate before protected processing. The F2 implementation must replace the gate only after the complete acceptance suite passes and the product owner explicitly accepts F2.

## 3. Schema and relationship findings

- `Document` currently has no `organizationId`, `workspaceId` or `createdByPrincipalId`.
- No Organization, Workspace, Membership, ResourceGrant, ShareGrant or reviewer-assignment model exists.
- `Chat` has one `documentId` relation. Multi-document chat currently anchors to the first document and does not persist the complete analysis source set.
- `Citation` independently references Message and Document; the schema does not prove that the cited document belonged to the message's authorized source set.
- `Message` derives context through Chat; the stop route currently looks it up by ID only.
- `DocumentChunk` derives scope through Document and must be fetched only after parent authorization.

## 4. Shared service and runtime paths

- `lib/auth/session.ts` resolves a verified-email F1 principal and contains the F1 resource gate.
- `lib/prisma.ts` exports a process-wide Prisma client configured with `PrismaPg`.
- `lib/gemini.ts` constructs the Gemini provider client at module load.
- `lib/extract.ts` extracts PDF/DOCX content.
- `lib/chunking.ts` builds document chunks.
- The tracked application tree contains no separate background job, queue or storage service. Upload processing is performed inside the document POST request.
- Chat, multi-chat, compare and research provider/stream work is performed within their route handlers.

## 5. Initial F2 implementation delivered

The F2 branch now contains:
- `lib/authz/document-policy.mjs` — fail-closed document action policy.
- `lib/authz/tenant-context.mjs` — exactly-one active membership and persisted default-workspace resolver.
- Prisma models for Organization, Workspace, Membership, ResourceGrant and permissions, ShareGrant and permissions, ReviewerAssignment and permissions, and ChatDocumentSource.
- Nullable tenant/creator columns and a default-true quarantine marker on legacy Document records. No legacy owner/tenant attribution or backfill was performed.
- A CI-only PostgreSQL schema provisioning path using Prisma `db push`; it does not run or modify legacy migrations.

[CI run #10](https://github.com/Pedurabo/ContractLens/actions/runs/47706474617) passed Prisma Client generation, disposable PostgreSQL schema provisioning, 63/63 tests and F2-scoped lint. The existing P0 migration lock and initial migration files were not changed.

## 6. F2 implementation controls

1. Introduce one server-only authorization context resolver and one central deny-by-default policy service.
2. Require trusted context and explicit action on every repository/service method for protected models.
3. Apply tenant/resource predicates in database queries; do not load globally then filter in application memory.
4. Authorize all source documents before content reads, writes, provider calls, tool execution or stream creation.
5. Persist complete analysis-source lineage and enforce citations against that source set.
6. Make denial side-effect-free and non-enumerating.
7. Keep the F1 HTTP 503 gate until all protected paths are integrated and tested.
8. Do not reopen P0. If a specific F2 change would require altering a frozen P0 artefact, isolate that change and seek explicit owner direction.

## 7. Known gaps in this inventory

This is a tracked-source inventory at one commit, not a runtime deployment audit. It does not establish Vercel project configuration, environment variables, deployed branch, database contents, external object stores, provider logs, or untracked local files. Those are outside the P1-F2 source-only inventory and must not trigger P0 work while P0 remains frozen.
