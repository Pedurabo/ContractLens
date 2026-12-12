# ContractLens Current-State Baseline

**Baseline status:** Preliminary, based on the repository README, package manifest and Prisma schema inspected during creation of this programme. A full source-code and deployment audit is still required.

## 1. Repository identity

- GitHub repository: `Pedurabo/ContractLens`
- Default branch observed: `main`
- Planning branch: `product/enterprise-platform-vision`
- This programme is specifically for the ContractLens product.
- CovenantEvidenceDesk is a separate project and is explicitly out of scope for this roadmap.
- Companion integrations or local directories must be mapped only after confirming their relationship to this repository.

## 2. Documented existing capabilities

The current README documents the following:

| Capability | Documented state | Verification still required |
|---|---|---|
| PDF and DOCX upload | Existing | Validate current end-to-end paths and limits |
| Text extraction | Existing | Inspect parser handling, errors and fidelity |
| Processing states | Existing | Verify persistence and retry behaviour |
| Document chunking | Existing | Inspect chunk strategy, metadata and scale |
| Contract Q&A | Existing | Verify current routes, service boundaries and tests |
| Streaming responses | Existing | Verify cancellation, disconnect and persistence behaviour |
| Citation verification | Existing | Inspect matching algorithm and edge cases |
| Source passage navigation | Existing | Verify page/offset behaviour in current UI |
| Multi-document Q&A | Existing | Verify tenant/access scoping and evidence integrity |
| Document comparison | Existing | Verify matching, explanations and evidence links |
| Agentic document research | Existing | Verify tool permissions, budgets and failure handling |
| PostgreSQL and Prisma persistence | Existing | Inspect current schema, migrations and deployment database |

The README also documents known limitations:
- OCR for scanned/image-only PDFs is not implemented.
- Clause matching is structural and heuristic.
- Research does not claim full-document absence when only retrieved sections were substantively inspected.
- Some research activity summaries may not enumerate local fallback tools.

These limitations must be rechecked against the current source before being treated as current facts.

## 3. Preliminary technology inventory

The inspected package manifest lists:
- Next.js 16 and React 19.
- TypeScript and Tailwind CSS.
- Prisma 7 and PostgreSQL adapter.
- Gemini SDK.
- PDF parsing and PDF.js packages.
- Mammoth for DOCX processing.
- SQLite-related adapter/dependency packages in addition to PostgreSQL dependencies.

The presence of a dependency does not prove that a feature is active or production-ready. Actual usage and architecture must be inspected.

## 4. Preliminary data model

The inspected Prisma schema includes:
- `Document`
- `DocumentChunk`
- `Chat`
- `Message`
- `Citation`

The schema shown includes extracted text and processing state on Document; chunk offsets and page metadata; chat/message history; and citation quote, verification state and source offsets.

This is only a preliminary model inventory. It does not establish the full current database schema, deployed migrations, tenancy model, authentication model or data ownership boundaries.

## 5. Critical unknowns

The following are not yet verified by this baseline:
- Current local repository and working-tree state.
- Full API and page inventory.
- Authentication and authorisation implementation.
- Whether strict multi-tenancy already exists.
- Storage provider, file visibility and retention behaviour.
- Complete data model and migration history.
- Background processing and queue architecture.
- Current automated test coverage and CI status.
- Production deployment topology and active environment configuration.
- Monitoring, backup and restore capabilities.
- Paddle integration state.
- Anna integration relationship, boundaries and current implementation.
- Security controls, privacy posture and compliance obligations.
- Real usage, performance and reliability measurements.

## 6. Required classification vocabulary

Every feature in the detailed baseline must receive exactly one primary status:

- **Implemented and verified** — source exists and relevant tests or reproducible checks demonstrate behaviour.
- **Implemented but unverified** — source exists, but adequate verification evidence is missing.
- **Partially implemented** — only part of the intended workflow or enforcement exists.
- **Designed only** — documented design/specification exists, but implementation is not evidenced.
- **Missing** — no implementation or approved design is found.
- **Deferred** — intentionally postponed by an explicit decision.

Do not upgrade a status based on README claims alone.

## 7. Baseline completion deliverables

- Repository and companion-component map.
- Architecture and deployment diagrams.
- User workflow and route inventory.
- API/service and data model inventory.
- Migration and data preservation review.
- Authentication, authorisation and tenant-isolation review.
- AI/evidence integrity review.
- Test/CI/build baseline.
- Operational/security risk register.
- Capability-to-target-module matrix.
- Prioritised, dependency-aware first implementation backlog.

## 8. Protection of the existing product

No implementation work should remove, replace or materially change existing customer-facing functionality until:
1. the behaviour is documented;
2. dependencies and data effects are understood;
3. replacement acceptance criteria exist;
4. a regression plan exists; and
5. the change is explicitly authorised.


## 9. Source inspection update — 2026-12-05

**Inspection source:** GitHub repository `Pedurabo/ContractLens`, application branch `main`. The user has designated this original GitHub repository as the authoritative source for this programme. Local working copies and the separate Anna directory are not being used as implementation sources for this phase.

### Confirmed source structure

The inspected repository root contains `app/`, `lib/`, `prisma/`, `src/`, and `public/`. Inspected API route files include:

- `app/api/documents/route.ts`
- `app/api/documents/[id]/route.ts`
- `app/api/chat/route.ts`
- `app/api/compare/route.ts`
- `app/api/research/route.ts`

Inspected shared modules include `lib/prisma.ts`, `lib/extract.ts`, `lib/chunking.ts`, and `lib/gemini.ts`.

### Source-backed observations

| Area | Observation from inspected source | Status / follow-up |
|---|---|---|
| Runtime database adapter | `lib/prisma.ts` constructs Prisma with `PrismaPg` and requires `DATABASE_URL`. | Implemented in source; deployment configuration not verified. |
| Prisma datasource | `prisma/schema.prisma` declares PostgreSQL. | Implemented in source. |
| Migration provider | `prisma/migrations/migration_lock.toml` declares SQLite. | Critical inconsistency; migration history and deployed database must be reviewed before any migration or data change. |
| Initial migration | `20260924063744_init/migration.sql` uses SQLite-style `DATETIME` declarations and SQLite migration syntax. | Compatibility with the configured PostgreSQL runtime is unverified. |
| Data model | Inspected schema defines Document, DocumentChunk, Chat, Message and Citation. | No user, organisation or tenant ownership model is present in the inspected schema; inspect all source and deployment before concluding there is no external access-control layer. |
| Document listing | `GET /api/documents` calls `findMany` without visible authentication or ownership filtering. | High-priority access-control review. |
| Document upload | `POST /api/documents` creates a record, extracts text and creates chunks within the request. | Synchronous processing confirmed in this handler; reliability/limits need review. |
| Document retrieval/deletion | `app/api/documents/[id]/route.ts` retrieves/deletes by document ID; no authentication or ownership check is visible in the inspected handler. | High-priority access-control review. |
| File types | Upload handler accepts PDF and DOCX MIME types. | Source confirmed; content-signature validation and size limits need review. |
| OCR | `lib/extract.ts` rejects PDFs where no readable text is extracted. | Scanned-document OCR is not implemented in this extraction path. |
| Chunking | `lib/chunking.ts` uses 2,000-character chunks with 400-character overlap and preserves character offsets. | Source confirmed; page mapping and large-document behaviour need verification. |
| Page metadata | Upload handler assigns page number 1 to every chunk when a PDF page count is present. | Page-level provenance accuracy risk; investigate before relying on page citations. |
| AI provider | `lib/gemini.ts` configures Google GenAI and defaults to `gemini-2.5-flash`. | Source confirmed; production model/configuration and provider controls not verified. |
| Build/test scripts | `package.json` exposes dev, build, start and lint scripts; no test script is declared there. | Does not prove tests are absent; inspect test files and CI configuration. |

### Immediate P0 risk register

1. **Potential unauthenticated document access:** inspected document list, read and delete handlers show no visible authentication/ownership enforcement. Confirm middleware, hosting protections and all callers; do not assume protection exists.
2. **Database migration/provider mismatch:** PostgreSQL runtime/schema versus SQLite migration lock and initial migration. Do not run migrations, reset, seed destructively or change database configuration during discovery.
3. **Evidence/page provenance:** chunk offsets are retained, but upload assigns page 1 to every chunk for a PDF with a page count. Verify citation navigation and correct page mapping.
4. **Upload processing resilience:** extraction and chunking occur inline in the request. Review request limits, timeouts, cleanup, retries and idempotency.
5. **Input validation:** MIME-type allowlisting is visible; verify file size limits, content signatures and hostile-file handling.

These are source-inspection findings, not a completed penetration test, production configuration review, or proof of exploitable exposure.

### Explicit discovery boundary

The authoritative source for this phase is the original GitHub repository `Pedurabo/ContractLens`. Do not switch to local working copies or import changes from them. Do not inspect or incorporate unrelated projects. The separate Anna directory is not part of this GitHub-only source baseline unless the user later explicitly directs its inclusion.

## 10. Route and workflow inventory update — 2026-12-05

### Frontend routes observed on `main`

- `app/page.tsx` — document workspace/list and upload/delete interactions.
- `app/documents/[id]/page.tsx` — single-document workspace, chat and chat-stop interactions.
- `app/chat/multi/page.tsx` — multi-document chat.
- `app/compare/page.tsx` — document comparison.
- `app/research/page.tsx` — document research.
- `app/layout.tsx` — root layout; metadata still contains the default Create Next App title/description.

### API route inventory observed

- `GET/POST /api/documents`
- `GET/DELETE /api/documents/[id]`
- `GET /api/documents/[id]/chats`
- `POST /api/chat`
- `POST /api/chat/multi`
- `POST /api/chat/stop`
- `POST /api/compare`
- `POST /api/research`

The frontend route files call these API endpoints directly. The inspected route handlers perform Prisma reads/writes by document, chat or message identifiers. Authentication/ownership enforcement was not visible in the inspected handler snippets; a full repository-wide search and deployment/middleware review is still required before making a definitive security conclusion.

### Repository-level configuration observations

- Root listing includes `AGENTS.md`, which instructs developers to consult the installed Next.js documentation before changing code because the repository's Next.js version has breaking changes.
- The root listing inspected did not show a `.github/` directory, a root `middleware.ts`, or a `tests/` directory. This is limited to the inspected GitHub tree paths; it is not proof that no test or CI configuration exists elsewhere or outside this repository.
- `package.json` has no test script; it does expose build and lint scripts.

### Workflow trace status

The frontend pages show direct calls into the document, chat, comparison and research APIs. This confirms the broad route wiring, not successful end-to-end runtime behaviour. No production requests, user data, database, or environment values were accessed.

## 11. Authentication, access-control and repository-wide inventory — 2026-12-05

### Repository-wide tree inspection

A recursive Git tree inspection of `main` returned 78 entries. The inspected tree contains the application routes/pages, shared libraries, Prisma schema/migration, generated Prisma client and configuration files. It does not contain paths for an authentication/session module, root middleware, test directory, GitHub Actions workflow, or Vercel configuration file. This is a repository-tree observation; deployment-side controls and hosting configuration remain unknown.

### Additional access-control observations

The following handler behaviours were inspected directly:

| Endpoint | Observed data access | Finding |
|---|---|---|
| `GET /api/documents` | `document.findMany()` with no ownership predicate | Returns the full document collection visible to the database connection; no auth/owner check appears in handler. |
| `GET /api/documents/[id]` | `document.findUnique({id})` | ID lookup only; no auth/owner predicate appears in handler. |
| `DELETE /api/documents/[id]` | Lookup and delete by document ID | No auth/owner predicate appears in handler. |
| `GET /api/documents/[id]/chats` | Document lookup by ID, then chat by documentId | No auth/owner predicate appears in handler. |
| `POST /api/chat` | Document by ID; optional chat by chatId | Existing chat lookup is independent of documentId; no visible check that the chat belongs to the requested document. |
| `POST /api/chat/stop` | Message lookup/update by messageId | No visible authorization check tying message to an authorized user/session. |
| `POST /api/chat/multi` | Documents queried by supplied IDs | No visible ownership predicate in the inspected handler. |
| `POST /api/compare` | Two documents queried independently by supplied IDs | No visible ownership predicate in the inspected handler. |
| `POST /api/research` | Document queried by supplied ID | No visible ownership predicate in the inspected handler. |

The inspected route files do not import or call an authentication/session helper, and the inspected repository tree does not show a root middleware or auth module. No user/tenant ownership fields were present in the inspected Prisma schema. These combined observations indicate that application-level authentication and per-user/tenant access enforcement are not evidenced in the inspected GitHub source.

**Risk classification:** Critical P0 security/design concern for an enterprise multi-user product. This is not a live penetration-test result and does not establish whether Vercel, a reverse proxy, or another external layer adds protection. Such external controls, if any, would not replace durable per-record authorization in the application.

### Test, CI and deployment inventory

- Recursive Git tree returned 78 entries.
- No `tests/` or `__tests__/` directory appears in the tree.
- No test/spec files appear in the inspected tree.
- `package.json` defines `dev`, `build`, `start`, and `lint`; no test script is declared.
- No `.github/workflows/` entries appear in the tree.
- No `vercel.json` appears in the tree.
- The application layout still carries default Create Next App metadata.
- Hosting configuration, environment variables, production database, Vercel project settings, deployment protection, logs, monitoring, backups and restore procedures have not been inspected.

### Security and correctness concerns requiring bounded follow-up

1. Establish whether this repository is intended as a single-user prototype or whether any external access layer is relied upon today. Do not infer either from the source alone.
2. Design a first-class identity/session and authorization model before multi-user release.
3. Define ownership/tenant scope for every document, chunk, chat, message and citation query and mutation.
4. Enforce document-chat relationship checks when a chatId is supplied with a documentId.
5. Authorize chat-stop operations against the parent chat/document and caller identity.
6. Add negative tests for unauthenticated access, cross-user ID substitution, cross-tenant reads/deletes, and mismatched document/chat IDs.
7. Review upload limits, file content validation, rate limits, request timeouts, AI usage controls and audit logging.
8. Reconcile migration history/provider mismatch before any migration operation.

### Evidence limitations

This baseline was obtained by reading the original GitHub repository source on `main`. No live endpoint requests, deployment console, production database, customer records, secrets or local working-copy changes were accessed. Do not describe these source observations as a completed security audit.

## 12. Data model, migration and evidence provenance review — 2026-12-05

### Full Prisma model review

The complete inspected schema contains five models: Document, DocumentChunk, Chat, Message and Citation. Relations cascade from Document to chunks/chats/citations and from Chat to messages. No account, user, organisation, workspace, membership, role, permission, audit event, file object, job, or tenant model appears in this schema.

Citation has both messageId and documentId foreign keys, but the schema does not express a composite constraint proving that the cited document is the same document associated with the message's chat. This relationship should be enforced in application logic and, where appropriate, database constraints in a future approved design.

### Migration mismatch confirmed

- Prisma schema datasource provider: `postgresql`.
- Prisma runtime adapter in `lib/prisma.ts`: `PrismaPg`.
- Migration lock provider: `sqlite`.
- Only migration directory in the inspected tree: `20260924063744_init`.
- Initial migration SQL uses SQLite-style `DATETIME` column declarations and SQLite-generated DDL.

This is a concrete repository inconsistency. The actual production database provider, migration history and deployed schema cannot be inferred from these files. **Do not execute migrations, reset, seed, or change adapters/configuration until the intended database and existing data are confirmed.**

### Citation and source provenance review

- Single-document chat performs deterministic local quote matching against extracted source text and stores exact quote text with start/end character offsets. It derives pageNumber from the first chunk containing the quote start offset.
- The upload route assigns `pageNumber: 1` to every chunk whenever PDF pageCount is truthy. Therefore the current page lookup cannot provide accurate per-page provenance for multi-page PDFs.
- Multi-document chat stores verified quotes and character offsets per source document but explicitly stores `pageNumber: null`.
- Citation ranking uses lexical overlap between question/answer terms and source passages. A successful exact quote match proves the quote occurs in extracted text; it does not independently prove that the generated answer's interpretation or conclusion is correct.
- Citation foreign keys link a citation to a message and document independently; a consistent message/chat/document relationship is not enforced by a composite schema constraint.

### Extraction and upload observations

- DOCX extraction uses Mammoth raw-text extraction.
- PDF extraction uses pdf-parse and reports a total page count, but the current upload handler does not retain page-specific text offsets from extraction.
- Upload validates non-empty files and allowlists PDF/DOCX MIME types. The inspected route does not enforce a visible maximum file size or inspect file signatures/magic bytes.
- Processing is synchronous within the POST upload handler, with a database record created before extraction and status updated to FAILED on extraction/processing errors.
- Chunking uses 2,000-character target chunks and 400-character overlap, retaining offsets into the normalized extracted text.

### P0 evidence integrity risks

1. Page citations for PDFs are unreliable because all chunks receive page number 1.
2. Multi-document citations do not store page numbers.
3. Lexical quote selection and quote existence verification must not be represented as semantic verification of the AI answer.
4. The database schema does not enforce that a citation's document matches the document attached to the cited message's chat.
5. File MIME type is client-supplied metadata; content signature validation and upload size limits are not evidenced in the inspected handler.

No changes to application code, schema, migration files, database or deployment were made during this review.

## 13. AI provider, prompt boundary, secrets and error handling review — 2026-12-05

### Provider configuration and secrets

- `lib/gemini.ts` reads `GEMINI_API_KEY` server-side and configures the Google GenAI client. It reads `GEMINI_MODEL` with default `gemini-2.5-flash`.
- `lib/prisma.ts` reads `DATABASE_URL` server-side and constructs a PostgreSQL Prisma adapter.
- `prisma7.config.ts` imports `dotenv/config` and reads `DATABASE_URL`.
- `.gitignore` excludes `.env`, `.env.local`, and `.env.*`, while allowing `.env.example`.
- No secret values were retrieved or inspected. The repository tree did not show an `.env.example` file. Actual GitHub/Vercel environment configuration, secret rotation, access scopes and production values remain unknown.

### AI prompt/data boundaries

- Single-document chat places extracted contract text between explicit start/end markers and tells the model to treat it strictly as document content. The user's question is appended separately. This is a useful initial boundary, but it is not a complete prompt-injection defence; document text must remain untrusted and model/tool actions must be constrained independently.
- Multi-document chat labels source documents and coverage status in the prompt. It also needs explicit untrusted-document instruction handling and output validation.
- Research uses an agentic prompt/tool workflow and later synthesizes tool history. This is a higher-risk surface because retrieved document content and research/tool results may influence subsequent model decisions. Tool allowlists, argument validation, side-effect boundaries and provenance must be verified in a dedicated review.
- Comparison builds prompts from extracted contract material. The inspected code uses the provider but does not establish an independently validated legal conclusion.
- AI responses and lexical quote matches must remain distinguishable from source facts and human-approved legal decisions.

### Error handling and logging

- Chat and multi-chat outer handlers log caught errors server-side and return generic JSON errors at initial request setup. Streaming handlers also log errors.
- Research route catches errors and sends `error.message` to the client in both streaming and initial response paths. This may expose internal/provider detail; client errors should be sanitized while preserving correlation IDs and safe diagnostics server-side.
- The inspected routes log operational events such as fallback model selection and citation counts. A formal structured audit trail, retention policy, redaction policy and access controls for logs are not evidenced in the inspected repository.
- Full error/logging behaviour across every branch was not exhaustively tested; this is source review only.

### Timeouts, usage and resource controls

- Research agent calls race the Gemini request against a 20-second timeout, but a Promise.race timeout does not itself prove that the underlying provider request is cancelled.
- Chat streaming iterates fallback models and streams provider output; no application-level per-user quotas, concurrency limits, cost budgets or rate-limiting middleware were found in the inspected tree.
- Upload handler has no visible maximum file size or file-signature validation. Extraction and chunk creation occur synchronously.
- These gaps require design and verification; no load or abuse testing was performed.

### Security baseline additions

1. Treat all contract text, uploaded metadata, retrieved passages and external research results as untrusted input.
2. Add robust prompt-injection controls and constrain any agent tools to read-only, allowlisted, validated operations.
3. Sanitize client-facing errors, especially research errors, and prevent secrets/provider payloads from entering logs.
4. Establish structured, access-controlled audit and operational logs with documented retention and redaction.
5. Implement identity-aware quotas, rate limits, concurrency controls, upload limits and AI spend budgets.
6. Define provider data-processing, retention and residency requirements before enterprise customer data is sent to AI services.

No source code, environment configuration, secrets, database or deployment settings were changed.

## 14. Research agent tool-loop review and clarification — 2026-12-05

### Research tool catalogue and execution

The inspected research route defines exactly three tools:
- `list_clauses`: local scan of extracted text for likely headings.
- `search_document`: local search over stored chunks.
- `get_section`: local extraction of a bounded surrounding section or character range.

The execution branches inspected perform local operations on the already-loaded document text/chunks. No external URL fetch, shell execution, arbitrary database tool, document mutation, or other direct side-effecting agent tool appears in this three-tool catalogue. This reduces the tool-execution risk compared with an agent that can invoke arbitrary external actions, but does not eliminate prompt injection or authorization risks.

Tool arguments are partially validated:
- Search requires a non-empty string query.
- Section query requires a non-empty string when no startChar is supplied.
- Section length is bounded to a maximum of 5,000 characters.
- startChar is floored and clamped to a minimum of zero; it is not explicitly clamped to document length before slicing, which yields an empty or truncated slice for out-of-range values rather than exposing another resource.
- Duplicate tool calls are rejected and the loop is bounded by six rounds.
- Model decisions are parsed as JSON and tool names checked against the fixed union/allowlist.

### Prompt-injection boundary

The research agent prompt instructs it to answer only from the contract and follow server-defined tools, but retrieved document text is included in previous research history and later synthesis. The prompt does not visibly provide a strong explicit rule that instructions embedded inside the contract are untrusted data and must never override system/developer/tool rules. Add that defence in a future approved AI safety milestone, and test with adversarial document fixtures.

### Clarification to earlier error-handling observation

A focused re-fetch of the current `main` version of `app/api/research/route.ts` shows generic client-facing error messages in the stream and initial route catch blocks (for example, a generic research failure message), while detailed errors are logged server-side. This is safer than the earlier preliminary excerpt suggested. The earlier observation that `error.message` is returned to clients is therefore **withdrawn** for the current source version. Logging redaction/access controls remain unverified.

### Research evidence strengths and limits

Positive controls observed:
- Tool names are restricted to the three local read-only tools.
- Agent rounds are capped at six.
- Duplicate tool calls are rejected.
- Tool output and history are truncated.
- Quotes are independently checked against extracted document text before being returned as verified citations.
- Research always sets fullDocumentCoverage to false, avoiding unsupported claims that all parts were substantively reviewed.

Limits:
- Exact quote verification establishes textual presence, not semantic support for every conclusion.
- Research citations inherit the page-number quality of chunk metadata, which is currently defective for PDFs.
- The agent's document content/history boundary still requires explicit prompt-injection tests.

## 15. Dependency and static configuration inventory — 2026-12-05

### Dependency manifest

The inspected `package.json` and lockfile v3 agree on the principal dependency families and versions. Runtime dependencies include Next.js 16.3.6, React 19.2.8, Prisma 7.10.x, PostgreSQL adapter/client, Google GenAI, PDF parsing, Mammoth and React Markdown. The manifest also includes `better-sqlite3` and the Prisma SQLite adapter alongside PostgreSQL dependencies, consistent with the unresolved provider/migration history.

No dependency installation, package update, vulnerability audit or build was run during this source-only review. Current advisories and transitive dependency exposure remain unassessed.

### Static configuration

- TypeScript strict mode is enabled, with noEmit and bundler module resolution.
- ESLint uses Next.js core-web-vitals and TypeScript configurations.
- Next config externalizes PDF parsing, PDF.js, native canvas and better-sqlite3 server packages.
- `AGENTS.md` explicitly warns that this Next.js version has breaking changes and requires consulting the installed version's documentation before code changes.
- README describes a Vercel deployment and PostgreSQL/Prisma Postgres production configuration and links to a Vercel project. These are repository documentation claims, not independent verification of current deployment health, environment settings, backup configuration or production database state.

### Baseline verification boundary

The repository source, manifests and configuration have been inspected through GitHub. No dependency audit, build, lint, runtime test, deployment inspection, database connection or live endpoint test has been performed. Those must be recorded as unverified rather than assumed successful.

## 16. Cross-feature API, citation and capability review — 2026-12-05

### Cross-feature access-control confirmation

A second pass across document, chat, multi-document chat and comparison routes confirms:
- `GET /api/documents` lists document metadata without a visible authenticated-user or tenant predicate.
- `POST /api/documents` creates a document without a visible owner/tenant assignment.
- `GET /api/documents/[id]` checks that a document is PROCESSED, but this is a processing-state check, not an identity/ownership check. The route returns extracted text and chunks.
- `DELETE /api/documents/[id]` deletes by document ID without a visible ownership check.
- `POST /api/chat` loads the supplied document by ID and can load a supplied chat ID independently; the inspected route does not visibly prove that the chat belongs to the requested document or authenticated principal.
- `POST /api/chat/multi` fetches all supplied document IDs without a visible ownership/tenant predicate.
- `POST /api/compare` fetches both document IDs without a visible ownership/tenant predicate.
- `POST /api/research` fetches a document by ID without a visible ownership/tenant predicate.
- Chat history and stop-generation routes also lack visible authenticated-principal checks in the inspected source.

The document detail route's comment labels the PROCESSED-state check a security check, but it only prevents access to documents in other processing states. It does not implement access control.

No live exploit test was performed. Any hosting-side access control or upstream gateway behaviour remains unverified and cannot be assumed to compensate for missing application-level authorisation.

### Citation and evidence review across features

- Single-document chat independently matches candidate quotations against the full extracted document and stores character offsets. It derives pageNumber from chunk metadata.
- Multi-document chat matches candidate passages against each respective document's extracted text and associates the resulting citation with that document. It currently stores pageNumber=null.
- Comparison independently checks source A and source B quotations against their respective extracted text before returning a change as evidence-backed.
- Research independently verifies candidate quotations against extracted text and refuses to claim full-document coverage.
- These checks establish that the quoted text occurs in the extracted source; they do not independently prove that the model's legal interpretation or change classification is correct.
- The Prisma schema relates Citation.messageId to Message and Citation.documentId to Document independently. It does not enforce that a citation's document is the same as the document belonging to the message's Chat. Multi-document chat intentionally allows citations from documents other than the chat's primary anchor document, so the eventual integrity design must explicitly model multi-document source membership rather than impose a simplistic single-document equality constraint.
- PDF chunks are assigned pageNumber=1 when the extraction result has a pageCount, so citations for later pages can be mapped incorrectly. Character offsets remain the stronger current navigation coordinate.

### Current source-backed capability inventory

| Capability | Source evidence | Current assessment |
|---|---|---|
| PDF/DOCX upload and extraction | `app/api/documents/route.ts`, `lib/extract.ts` | Implemented; no OCR; size/signature controls not evidenced |
| Document library and deletion | `app/page.tsx`, document APIs | Implemented; identity/ownership enforcement not evidenced |
| Single-document streaming Q&A | `app/documents/[id]/page.tsx`, `app/api/chat/route.ts` | Implemented; preserve; access control and test evidence gaps |
| Saved chat history | chat history API and Prisma models | Implemented; principal ownership checks not evidenced |
| Stop generation | `app/api/chat/stop/route.ts` | Implemented; message ownership check not evidenced |
| Multi-document Q&A | `app/chat/multi/page.tsx`, `app/api/chat/multi/route.ts` | Implemented; per-source quote verification; access control gap |
| Contract comparison | `app/compare/page.tsx`, `app/api/compare/route.ts` | Implemented; per-document quote verification; semantic accuracy untested |
| Agentic document research | `app/research/page.tsx`, `app/api/research/route.ts` | Implemented; bounded read-only local tools; prompt-injection tests missing |
| Citation source navigation | document workspace and citation payloads | Implemented with character offsets; PDF page labels unreliable |
| Authentication and tenant isolation | no visible auth/session/tenant implementation in inspected tree | Not evidenced; critical enterprise blocker |
| Roles, permissions and audit trail | no corresponding schema/services evidenced | Not evidenced |
| Billing/entitlements | no billing API or webhook path found in inspected tree | Not evidenced; roadmap target only |
| Automated test/CI | no test script, test paths or GitHub workflow found in inspected tree | Not evidenced; requires execution evidence |
| Production operations | README claims Vercel/PostgreSQL; no independent operational proof | Unknown |

This is a repository-source capability inventory, not an end-to-end acceptance report. UI existence does not establish production reliability or complete security.

### README claim qualification

The root README describes the application as production-ready and lists a Vercel deployment, PostgreSQL persistence, verified citations and several tested behaviours. These are project documentation statements. They have not been independently validated through live deployment inspection, runtime testing, database verification, security testing or operational evidence. Treat them as declared project history/capability claims until verified.

### Updated priority

The highest-priority foundational work remains identity, ownership and tenant isolation across every data access and mutation path. It must precede enterprise multi-user rollout and broad expansion. Database/migration reconciliation and evidence integrity follow as separate gated workstreams. Existing grounded Q&A, multi-document analysis, comparison, research and citation navigation should be preserved while foundations are strengthened.


## Vercel and database operational evidence addendum — 2026-12-05

The connected Vercel team and project were inspected using non-secret metadata only.

- Vercel project: `contract-lens`, linked to `Pedurabo/ContractLens`; framework Next.js; Node.js `24.x`.
- Production deployment history includes READY deployments from `main`; the latest listed production commit at inspection was `9d1e4a5ff300920fcd28cf28b838cab795c88c8f`.
- Planning-branch deployments for successive documentation commits accumulated in QUEUED state. The latest planning-branch deployment was QUEUED and returned no build events. Cause is unknown; this is not classified as a failed build.
- Project-level SSO protection is enabled for all deployments except custom domains. Password protection and trusted-IP restrictions are disabled. There is no custom firewall configuration; Vercel's default firewall applies.
- Project settings list two domain names, but the project-domain endpoint returns only `contract-lens-murex.vercel.app` as verified. A direct lookup for `contract-lens-perdurabo.vercel.app` returned not found. The discrepancy remains unresolved.
- The associated database is a Prisma Postgres Marketplace resource. Its store reports available/active, external resource ready, region `iad1`, and a Free plan. It is connected to ContractLens Preview and Production. The provider metadata returned conflicting included-storage figures (500 MB and 2 GB); quota must be confirmed with the provider.
- Database credential values were not retrieved. Only environment-variable names and targets were inspected.
- A one-hour Vercel runtime error query returned no error clusters. A 30-minute production runtime log query returned no records. These limited queries do not establish that monitoring/alerting is configured or that there was no traffic.
- The Vercel integration metadata does not establish database backup schedules, retention, point-in-time recovery or a tested restore. These remain unknown.
- No application code, production deployment, environment configuration, database or migration was changed.

These observations add deployment-side context; they do not supersede the source-level authentication/authorization, migration mismatch, citation provenance or data-integrity findings above.


## Production build-log verification — 2026-12-05

Vercel build events were inspected for the latest listed READY production deployment from `main`, commit `9d1e4a5ff300920fcd28cf28b838cab795c88c8f`.

Observed sequence and outcome:
- Vercel ran `npm run build`, invoking `prisma generate && next build`.
- Prisma Client 7.10.0 generation completed successfully.
- Next.js 16.3.6 production compilation succeeded.
- TypeScript completed successfully.
- All 13 static pages were generated.
- Vercel reported **Build Completed** and **Deployment completed**.
- Build output included an npm warning for unknown `cache-dir` configuration and an npm warning that five package install scripts were not covered by `allowScripts`.

This is positive deployment-build evidence for the recorded production commit. It does not establish a separate lint run, test execution, dependency vulnerability review, or a clean independent build of the current planning branch. The planning-branch deployments remained QUEUED in the separate inspection and require their own status/outcome verification.


## Prisma Postgres recovery entitlement and Vercel queue addendum — 2026-12-05

### Provider backup capability

The connected Prisma Postgres installation is reported as **Free** by the Vercel Marketplace integration configuration. Current official Prisma documentation states that:
- Free has no automated database backups and no point-in-time recovery (PITR).
- Starter includes daily snapshots on days with database activity, retained for seven days.
- Pro includes PITR for seven days; Business and Enterprise include PITR for 30 days.
- Prisma documents manual `pg_dump` using a direct database connection as an independent backup route.

Sources: https://www.prisma.io/docs/postgres/database/backups and https://www.prisma.io/docs/postgres/database/point-in-time-recovery

This means the current connected plan does not provide provider-managed backup/PITR recovery. The actual database Backups console view was not accessed; existence of manually created backups is unknown. No scheduled external export or tested restore is evidenced. No database credentials were retrieved and no database operation was performed.

The integration configuration reports the Free plan in both plan fields but returns conflicting included-storage figures: `vendorBillingPlan` says 500 MB and `billingPlan` says 2 GB. Treat the storage quota as unresolved pending provider confirmation.

### Vercel preview queue investigation

A subsequent deployment query returned at least 27 queued deployments on `product/enterprise-platform-vision`. The latest queued deployment references commit `754ca67cc3a40b35a8bfa5489bd49807d5330c8f`. A team-wide query at the same inspection point returned zero deployments in BUILDING state.

The queue was produced by successive planning-document commits, each of which triggered a Git-linked preview deployment. Current Vercel documentation states that Hobby teams have one concurrent build slot and same-branch builds are normally serialized, with older queued commits skipped in favour of the latest. The observed large queue and absence of a visible active build do not establish the exact cause; effective project queue settings or Vercel-side diagnostics are still required.

No queue setting, deployment, project setting or Git integration was changed. Future planning-document changes should be grouped into a single Git commit to reduce unnecessary preview deployments.

Source: https://vercel.com/docs/builds/build-queues


### Vercel effective queue configuration — 2026-12-05

Project-list filter queries returned:
- ContractLens matches the `SKIP_NAMESPACE_QUEUE` filter. Vercel's filter description says this also includes projects with no explicit queue configuration, so this does not prove an explicit setting.
- ContractLens does not match `WAIT_FOR_NAMESPACE_QUEUE`.
- ContractLens does not match `elasticConcurrencyEnabled=1`; on-demand elastic concurrency is not enabled.
- A team-wide deployment query returned zero deployments in BUILDING state while at least 27 planning-branch preview deployments were QUEUED.

Vercel documentation states Hobby accounts allow one build at a time. The observed metadata narrows the possibilities but does not identify why the concurrency queue is not draining. No explicit per-branch queue mode was evidenced, and no active build was visible in the team query. Treat the root cause as unresolved; do not infer a platform outage or change project settings without approval.


## Follow-up Vercel queue and domain verification — 2026-12-05

A fresh read-only query was made after the earlier queue-setting review:

- The newest deployment on product/enterprise-platform-vision (commit 9fee9efb441210a3bd161a08c318ec876ebf25db) is still reported as QUEUED. Its deployment detail also reports readyState=QUEUED; the build-event endpoint returned an empty list.
- A team-wide query returned zero deployments in BUILDING state at the same inspection point. The newest queued deployment has no aliases.
- The project summary continues to list two Vercel domains, but the project-domain endpoint returns only contract-lens-murex.vercel.app as verified. A subsequent direct lookup of contract-lens-perdurabo.vercel.app returned 403 Forbidden for the authenticated team. This does not establish that the domain is nonexistent; access/ownership remains unresolved.
- The queue's exact cause remains unknown. The evidence does not establish a build failure, Vercel outage or a project-configuration fault. No queue setting, deployment, domain, project setting or Git integration was changed.

This update supersedes any interpretation that the second domain was conclusively absent: the latest direct lookup was an access-denied response. P0.1 remains IN PROGRESS pending Vercel-side queue diagnostics, authorised domain ownership evidence, monitoring/retention verification and isolated build/lint/dependency checks.


## Vercel log-drain and Observability Plus check — 2026-12-05

- A project-scoped Vercel drain listing returned an empty array: no Vercel log/trace/analytics drain is configured for ContractLens in the selected team/project scope.
- The team-level Observability Plus configuration endpoint returned `404 not_found` with the explicit message that Observability Plus is not enabled.
- These findings mean no external Vercel drain and no Observability Plus configuration were evidenced through these endpoints. They do not prove that no third-party monitoring exists outside Vercel, nor do they establish the complete default log-retention period or alerting coverage.
- No drain, monitoring integration, project setting or deployment configuration was created or changed.


## Lockfile inventory and public advisory triage — 2026-12-05

Authoritative source: package.json and package-lock.json on main. No package installation, lockfile regeneration, npm audit, or dependency update was performed.

- package-lock.json is lockfileVersion 3 and resolves 782 package entries: 415 production and 367 development entries.
- The lockfile records three deprecated packages: eslint@9.39.5 (upstream says this version line is no longer supported), node-domexception@1.0.0 (native DOMException is recommended), and prebuild-install@7.1.3 (marked no longer maintained).
- ESLint's official version-support policy lists v9.0.0–v9.39.5 as EOL from 2026-08-06; v10 is the current release line. This is a maintenance/support issue, not by itself proof of an exploitable vulnerability.
- Direct Next.js dependency is pinned to 16.3.6. Public advisory GHSA-f3mh-rxg3-f5g2 lists all Next.js 16.x from 16.0.0 through 16.4.4 as affected, with 16.4.5 patched. Exploitability requires an Edge-runtime route that sets cookies through NextResponse. The inspected application route list did not establish such a route, so record as a conditional dependency exposure requiring source/config confirmation, not a confirmed application vulnerability.
- Next.js 16.3.6 also post-dates the fix for GHSA-vcvr-r3jv-pc5j (patched in 16.3.6); do not incorrectly flag that specific issue against the pinned version.
- Public advisory sources also identify later fixes in the 16.3.x line for earlier versions, including 16.3.8. A complete package-wide advisory match was not possible from lockfile inspection alone.
- No npm audit, OSV scan, GitHub Dependabot alert inventory, or Snyk scan was run. The complete direct/transitive vulnerability count and severity therefore remain unknown. The 782-package inventory is not a vulnerability audit.
- A GitHub Actions workflow path `.github/workflows/ci.yml` was not found (404); earlier bounded tree inspection also found no workflows. This is not proof that GitHub Actions is globally disabled or that no external CI exists.


## GitHub Actions, test discovery and branch governance — 2026-12-05

Re-read the complete recursive Git tree for `main` commit `9d1e4a5ff300920fcd28cf28b838cab795c88c8f`; GitHub returned 78 entries with `truncated=false`.

- No `.github/` path or GitHub Actions workflow file exists in this tree.
- No `test`, `tests`, `__tests__`, `spec`, `specs`, `e2e`, Playwright, Cypress, Jest, Vitest, Mocha or similarly named test/config path was found. This is a complete-tree observation for the recorded commit, not proof that tests do not exist in external systems.
- GitHub Actions workflow-runs API returned `total_count=0` at inspection time.
- GitHub branch API reports `main` as `protected=false`, with required status checks disabled and no required contexts/checks. No branch-protection change was made.
- Dependabot and code-scanning alert endpoints were not accessible through the connected GitHub API surface; security-alert state is therefore unknown, not zero.

No workflow, test, branch protection, application file or repository setting was created or changed.


## Vercel queue, backup and observability recheck — 2026-12-05

### Deployment state

- Project `contract-lens` remains linked to `Pedurabo/ContractLens`; team Perdurabo is on Vercel Hobby.
- A query of 48 preview deployments for `product/enterprise-platform-vision` returned 37 QUEUED, 2 READY and 9 CANCELED, across 48 distinct commits. Latest preview `dpl_36Y47WipuZarTqtF3AYcazkpZpbV` remains QUEUED.
- The latest two queued deployments were inspected directly; both returned empty build-event arrays.
- A separate query returned zero BUILDING deployments at inspection time.
- Five production deployment records were returned and all were READY; latest production deployment `dpl_7GUG45p3ku6xbZWq8sQUppCQsSaN` is tied to main commit `9d1e4a5ff300920fcd28cf28b838cab795c88c8f`.
- Official Vercel build documentation says Hobby allows one concurrent build and builds can queue when all slots are occupied. Given the zero BUILDING result and absent events, current evidence does not establish slot saturation as the specific cause. Queue root cause remains unresolved; no queue-affecting action was taken.

### Observability

- Project-scoped Vercel log-drain listing returned an empty array. No Vercel drain is configured for this project.
- Previously observed Vercel Observability Plus endpoint was unavailable for this team. Bounded runtime log queries were empty; this does not prove no external logging, monitoring, alerting or retention exists.

### Database recovery

- Prisma Postgres store metadata identifies the connected store as active/available, external resource ready, on the Free plan. Usage metadata snapshot on 2026-12-05 reported 15 operations and no quota exceeded. No credentials or secret values were read.
- Current official Prisma documentation states Free has no automated backups and no PITR. Daily automated snapshots are listed for Starter/Pro/Business, with PITR on Pro/Business/Enterprise.
- No manual export, backup schedule, retained backup artifact or successful restore test is evidenced. No database operation was run.

### Verification limitations

- No isolated clean checkout was available through the connected GitHub/Vercel interfaces. Direct repository archive access was not available in the isolated runtime, so no local build/lint or npm audit was run.
- No Dependabot/code-scanning alert inventory could be retrieved through the connected GitHub API surface.
- No source, dependencies, environment variables, database contents, Vercel settings or deployments were changed.


## Vercel deployment-rate-limit evidence — 2026-12-05

- Team-wide deployment-state queries returned 37 QUEUED, zero BUILDING, zero INITIALIZING and zero BLOCKED deployments at inspection time. The usual active-build-slot explanation is not supported by the contemporaneous state.
- Team-wide deployment records: 2 in the last 5 minutes; 48 in the last hour (37 QUEUED, 2 READY, 9 CANCELED); 59 in the last 24 hours (37 QUEUED, 9 READY, 11 CANCELED, 2 ERROR). Returned records were all for `contract-lens`.
- GitHub commit-status API for planning branch head `1d730c179b44863668c83501d4b2ea630d362b24` returned two Vercel contexts in failure with exact description `Deployment rate limited — retry in 24 hours.` The same failure appears on the immediately preceding documentation commits from 20:34:56Z through 20:37:54Z.
- The last visible Vercel deployment record is for commit `66a5722c89b347c44033df1b14b2fa4d16541b2f`; later branch commits have no Vercel deployment record.
- Official Vercel documentation lists Hobby limits of 32 builds per hour and 100 deployments per day. The observed 48 deployment records in one hour exceed the published hourly build allowance; 59 in 24 hours are below the published daily deployment count. These deployment records are not the authoritative usage counter, so hourly build-limit exhaustion is the leading explanation, not a definitive quota calculation. The returned 24-hour retry message also needs reconciliation against the documented one-hour build window.
- Public Vercel status showed all systems operational on 2026-12-05. This does not exclude a team-specific rate limit.
- Selected Perdurabo team project search returned one matching project, `contract-lens`. GitHub also reports a Vercel context named `contract-lens-sebj`, but no matching project was found in the selected team's project search; ownership/legacy state unknown.
- Latest commit check-runs include Cloudflare Pages failure and Cloudflare Workers preview-creation failure (Worker does not exist on that account). These are external deployment integration results, not tests.
- No deployment, project/team setting, Git integration, Cloudflare setting, environment value, source or production resource was changed.

## Vercel rate-limit interpretation correction — 2026-12-05

The previous statement that 48 deployment records in one hour exceeded the 32-build/hour Hobby threshold is withdrawn: deployment records include QUEUED, READY and CANCELED entries and are not a verified count of builds. Official Vercel documentation separately lists 32 builds per 3,600 seconds and 100 deployments per 86,400 seconds. The 59 visible deployment records in 24 hours are below 100, but the deployments API is not the authoritative quota counter and may not expose every counted attempt. The exact status `Deployment rate limited — retry in 24 hours.` is confirmed by GitHub; it is consistent with a daily-window restriction but does not establish the underlying error code or quota category. Account telemetry/support confirmation is still required. The selected Perdurabo Hobby team has one linked GitHub project, `contract-lens`; the second GitHub status context `contract-lens-sebj` remains unmatched. No further deployment attempt or configuration change was made.


## 18. Monitoring, alerting and log-retention review — 2026-12-05

### Account and platform evidence

- The connected Vercel team is on the Hobby plan.
- Project-scoped log-drain listing returned an empty list.
- Vercel Observability Plus configuration lookup returned `404 not_found` with `Observability Plus is not enabled`.
- Vercel team/project integration-configuration listings both returned empty arrays. This only covers configurations visible through the connected Vercel account; it does not establish whether an external provider is configured independently.
- Official Vercel documentation states that Hobby runtime logs are retained for one hour; the Hobby plan page lists a 4,000-row runtime-log allowance. Runtime logs are therefore short-window diagnostics, not a durable audit or incident-history store.
- A 30-minute production runtime-log query returned no entries. This bounded result does not establish that the application had no traffic or that monitoring/alerts are functioning.
- A 24-hour production error-cluster query returned one warning group: 11 occurrences across 3 users on `/api/documents`, first observed 2026-09-24T14:57:26Z and last observed 2026-12-05T18:21:30Z. The message is a pg-connection-string warning explaining that SSL modes `prefer`, `require` and `verify-ca` are currently treated as aliases for `verify-full`, with different standard libpq semantics planned for a future major release. It is a compatibility warning, not a confirmed request failure or vulnerability. Do not change connection settings during discovery.

### Repository evidence

- The complete recursive `main` tree contains 78 entries and is not truncated. No path matching monitoring, observability, alerting, backup, restore, snapshot, cron or workflow was present.
- The root package manifest contains no direct third-party monitoring SDK dependency.
- These observations do not rule out generic console logging, external services configured outside Vercel, or operational procedures maintained outside the repository.

### Conclusion and open evidence

No Vercel log drain, Observability Plus configuration or Vercel integration configuration is evidenced. Hobby runtime-log retention is only one hour. No durable log archive, alert destination, independent monitoring provider, incident runbook or application audit trail has been evidenced. Independently configured monitoring and retention remain UNKNOWN; do not state that they are absent without account-owner confirmation.

No monitor, drain, external integration, source, environment value, project setting, deployment or database resource was changed.


## 19. Prisma Postgres backup and restore evidence recheck — 2026-12-05

### Current store metadata

- Vercel-connected store `store_zqfZHm85jaa4LkAB` is an integration resource named `prisma-postgres-champagne-prism`, owned by the Perdurabo team.
- Store status is `available`; billing state is `active`; external resource status is `ready`.
- Current billing-plan metadata identifies the plan as Free and lists 500 MB included database storage. The project association is `contract-lens`.
- The metadata query returned environment-variable names only; no decrypted values were requested or accessed.
- Usage metadata reported 15 database operations for 2026-12-05 and no quota exceeded. This does not demonstrate backup or restore capability.

### Provider recovery capability

Current official Prisma documentation states that Free has no automated backups and no point-in-time recovery. Daily snapshots are available on Starter, Pro and Business; PITR is available on Pro, Business and Enterprise. Manual database export through PostgreSQL `pg_dump` is documented by Prisma, but no evidence of a configured manual export or retained backup file was available through the connected Vercel account.

### Repository evidence and unknowns

The complete 78-entry `main` tree has no backup, export, restore, snapshot or scheduled-workflow path. This does not rule out a manual export held outside GitHub or a procedure maintained outside the repository.

The following remain UNKNOWN:
- Whether a manual database dump exists outside Vercel/GitHub.
- Backup destination, retention, encryption, access control and last successful export time.
- Whether uploaded document bytes are stored separately from database records and, if so, how they are backed up.
- Whether a restore rehearsal has been performed and validated against application workflows.

No database connection, query, export, restore, credential read, plan change or production resource mutation was performed. CL-P0-R09 remains OPEN.


## 20. Locked dependency advisory spot-check — 2026-12-05

### Exact package versions and dependency graph

The lockfile from `main` is lockfileVersion 3 with 783 package entries. Selected exact versions:

| Package | Locked version | Dependency context |
|---|---:|---|
| `next` | 16.3.6 | Direct runtime dependency |
| `sharp` | 0.35.4 | Optional dependency of Next.js |
| `prisma` | 7.10.0 | Root development dependency |
| `@prisma/config` | 7.10.0 | Dependency of Prisma CLI |
| `deepmerge-ts` | 7.1.5 | Dependency of `@prisma/config` |
| `mysql2` | 3.15.3 | Dependency of Prisma CLI |
| `@prisma/client` | 7.10.0 | Direct runtime dependency |

The application uses `@prisma/adapter-pg` and PostgreSQL. The `mysql2` dependency is present through the Prisma CLI package; no MySQL application datasource is configured in the inspected source.

### Next.js advisories

- **GHSA-2464-fhr4-w9xw — Critical:** affects Next.js 16.0.0 through 16.4.0 on glibc-based Linux when the Image Optimization API processes SVG files. The lockfile has `next@16.3.6` and optional `sharp@0.35.4`; the advisory's workaround is sharp >=0.35.5 and the patched Next.js version is 16.4.1. The inspected `next.config.ts` has no explicit image configuration; inspected pages contain no `next/image` import. Whether the deployed runtime uses glibc and whether the image-optimizer route can process attacker-controlled SVG remain UNKNOWN. This is a potentially critical exposure, not a confirmed exploit.
- **GHSA-673q-mjm6-r5xr — Critical:** applies to App Router Cache Components when a `use cache` function returns multiple typed arrays. No `use cache` directive was found in the inspected application files; the required feature condition is not evidenced.
- **GHSA-p3m5-59mp-jv5r — High:** applies to App Router applications with at least one Server Action. No `use server` directive or Server Action pattern was found in the inspected pages/routes; the required feature condition is not evidenced.
- **GHSA-cjq9-62q9-8jv4 — High/conditional:** affects Image Optimization with attacker-controlled allow-listed remote URLs and is fixed in Next.js 16.3.8. No `images.remotePatterns` configuration was found; applicability is not established.

### Prisma transitive advisories

- **GHSA-ggr8-5vv4-36mx — High:** `deepmerge-ts@7.1.5` is below the patched 8.0.0 release. It is a dependency of `@prisma/config@7.10.0` in the Prisma CLI dependency path. The advisory requires crafted recursive object graphs; no direct application use or attacker-controlled recursive merge path was established.
- **GHSA-3f6p-5ww8-9rcr — High:** `mysql2@3.15.3` is below the patched 3.22.0 release. It is a dependency of `prisma@7.10.0`, declared as a root development dependency. The issue requires a rogue/compromised MySQL server or MITM scenario; the application datasource is PostgreSQL.
- **GHSA-rgwj-5xj2-c3m3 — Moderate:** `mysql2@3.15.3` is below the patched 3.23.1 release. The advisory requires the compressed MySQL protocol path (`compress: true`) and a malicious/compromised server or MITM; this path was not established for ContractLens.

### Source precondition review

Read-only review of all app pages, API routes and `next.config.ts` found no `use cache`, `use server`, Server Action patterns, `ImageResponse`, `next/image` imports or explicit `images.remotePatterns` configuration. This reduces evidence for some advisory preconditions but does not replace a full runtime reachability assessment, and it does not prove the built-in image optimizer is unreachable.

### Conclusion

This is a targeted advisory spot-check only. It is not a complete dependency audit: no npm audit, OSV lockfile scan, SBOM scanner, Dependabot alert inventory, package install, build, lint or runtime exploitability test was performed. CL-P0-R10 is raised to HIGH for triage because the locked Next.js/sharp pair overlaps a Critical advisory range and deployed runtime conditions remain unknown. No package, lockfile, source or deployment was changed.


## 21. Dependency scan execution and Next.js image-optimization reassessment — 2026-12-05

### Scanner and repository security API availability

- Official OSV-Scanner release page surfaces v2.7.1 as the current release. Official OSV-Scanner documentation supports npm `package-lock.json` and a direct lockfile scan. The scanner can inspect the resolved lockfile without installing the ContractLens application dependencies.
- The connected environment has no isolated checkout/command runner for the private ContractLens repository. No full OSV-Scanner run or npm audit was executed.
- GitHub security-alert and dependency-graph/SBOM endpoint paths were rejected by the connected GitHub API surface as unsupported. Dependabot/code-scanning alert counts and whether vulnerability alerts are enabled remain UNKNOWN.
- Vercel Security Review listing for the ContractLens project/main branch returned 404. This is an unavailable endpoint/resource response, not evidence of zero findings.

### Next.js image-optimization advisory reassessment

- Lockfile: `next@16.3.6`; optional Next.js dependency: `sharp@0.35.4`.
- `GHSA-2464-fhr4-w9xw` affects Next.js 16.0.0 through 16.4.0 and describes possible RCE in image optimization on glibc-based Linux when SVG files are used; the advisory recommends sharp >=0.35.5 or patched Next.js 16.4.1.
- Inspected application pages/routes contain no `next/image` imports. `next.config.ts` has no explicit image options. Next.js documentation says `dangerouslyAllowSVG` defaults to false.
- Vercel's own documentation states that Next.js image optimization on Vercel is handled by Vercel's managed pipeline, rather than the default Next.js server used when self-hosting. Vercel's 18 September 2026 security write-up says it deployed a platform-wide mitigation for the upstream libheif issue. These facts materially reduce the evidence of a project-level exposure, but they are not deployment-specific confirmation that every affected code path is covered.
- Later `GHSA-7qx7-33qx-rqx2` describes a moderate SVG rejection bypass specifically for self-hosted deployments. ContractLens's production deployment metadata identifies a Vercel-managed LAMBDAS deployment, not a self-hosted Next.js server. Applicability to this project is not established.
- Do not treat the locked versions alone as proof of a critical exploitable production vulnerability. Keep this as a potential dependency advisory pending full lockfile scan and vendor-specific confirmation.

### Targeted transitive advisories remain

- `deepmerge-ts@7.1.5` (through `@prisma/config`) and `mysql2@3.15.3` (through Prisma CLI) overlap the previously recorded public advisories. Their transitive/dev dependency context and preconditions should be included in the full scan and triage.
- No package, lockfile, source, build or deployment was changed.

### Outstanding evidence

A full OSV scan, npm audit, SBOM, Dependabot alert inventory, GitHub vulnerability-alerts-enabled state and Vercel Security Review findings inventory have not been obtained. Connector endpoint rejection/404 results are access limitations and must not be interpreted as clean scans or zero alerts.


### Local full-scan execution hand-off — 2026-12-05

The full scan is not executable through the current connected GitHub/Vercel read-only surfaces. Official OSV-Scanner v2.7.1 supports `package-lock.json`, and official Windows installation documentation lists `winget install --id Google.OSVScanner -e`. The user can run OSV Scanner against the trusted local checkout and `npm audit --package-lock-only --json` without installing project dependencies or changing the project. Results must be reviewed before any remediation is considered. Do not run `npm audit fix`, OSV guided remediation, package installation or upgrades during P0 discovery.


## 22. Local dependency audit evidence — 2026-12-06

### Scan scope and result

The user executed `npm audit --package-lock-only --json` from the local working copy `D:\\2026 projects\\ContractLens-Current` using Node `v22.17.0` and npm `10.9.2`. The JSON report was saved as `%TEMP%\\contractlens-npm-audit.json`. npm returned exit code 1 and reported:

| Severity | Count |
|---|---:|
| Critical | 2 |
| High | 9 |
| Moderate | 8 |
| **Total** | **19** |

This is a completed npm audit of the local working-tree lockfile only. The scan did not install or update project dependencies. The report's exit code 1 reflects findings, not necessarily a scanner malfunction.

### Confirmed local dependency paths

- `next@16.3.6` is a direct runtime dependency; `sharp@0.35.4` is present beneath Next.js.
- `prisma@7.10.0` is a root development dependency. npm's aggregate Prisma audit entry is High and lists `@prisma/config` and `mysql2` in its `via` field.
- `deepmerge-ts@7.1.5` is a dependency of `@prisma/config@7.10.0`, which is beneath the Prisma CLI dependency path.
- `mysql2@3.15.3` is a dependency of `prisma@7.10.0`, also beneath the Prisma CLI dependency path. ContractLens's configured Prisma datasource and runtime adapter are PostgreSQL; the presence of this CLI transitive dependency is not evidence that the application uses MySQL.
- The local tree also contains `ws@8.21.3` beneath `@google/genai@2.24.0`, `zod@4.6.5` beneath the ESLint configuration toolchain, `source-map-js@1.2.1` in Tailwind/Next/PostCSS dependency paths, `typescript-eslint@8.70.1`, and `minimatch@3.1.5` / `10.2.6` in lint tooling. The full npm audit JSON remains the authoritative source for the complete package/advisory list; this summary is not a substitute for it.

### Next.js feature-precondition search

The user searched local `app` and `src` files for `use cache`, `cacheComponents`, `experimental.useCache`, `unstable_cache`, `draftMode`, `next/image` and `ImageResponse`; no matches were returned. The user's local `next.config.ts` contains only `serverExternalPackages` entries for PDF parsing/canvas packages and no explicit image configuration.

An independent read-only review of the authoritative GitHub `main` tree also found no matching Cache Components, Draft Mode, `next/image`, `ImageResponse`, Server Action or explicit `images.remotePatterns` patterns in the inspected app/routes/configuration. These negative source searches reduce evidence for feature-specific advisory preconditions; they do not prove the built-in Next.js image optimizer is unreachable, nor establish vendor-side mitigation coverage.

### Critical evidence boundary: local tree versus authoritative main

The local checkout is not a clean working tree. Its known modified paths include `.gitignore`, `next.config.ts`, `package.json`, `package-lock.json` and generated Prisma files. The local manifest has removed SQLite-related dependencies that are present in the committed GitHub `main` manifest. The exact local lockfile diff and hash comparison against the authoritative GitHub `main` lockfile have not been completed.

Accordingly, the 19-finding count, local package paths and local audit results apply only to the modified local working-tree lockfile. They must not be attributed to the committed `main` lockfile or production deployment until the two lockfiles are reconciled and the authoritative lockfile is scanned. No local changes were reset, staged, committed or overwritten.

### Assessment

The local audit demonstrates a material dependency hygiene issue in the current local working copy. Some findings are in runtime dependencies (for example, Next.js and its dependency tree); others are in the Prisma CLI and lint/build toolchains. Advisory severity labels do not, by themselves, establish exploitability in the deployed application. Prisma's aggregate High entry is explained by its transitive `@prisma/config` and `mysql2` dependency findings; the MySQL-specific advisories have not been shown to apply to the PostgreSQL application runtime.

**CL-P0-R10 remains OPEN.** The authoritative dependency posture is not yet established. Required next evidence: exact lockfile reconciliation, non-mutating scan of the committed-main lockfile, OSV scan, and GitHub security-alert inventory. No dependency, manifest, lockfile, source, build, deployment or production configuration was changed as part of this assessment.


## 23. Reconciliation of local dependency files against authoritative main — 2026-12-06

The user downloaded the exact `package.json` and `package-lock.json` files from authoritative GitHub `main` commit `9d1e4a5ff300920fcd28cf28b838cab795c88c8f` into `%TEMP%\\contractlens-main-reference`, then compared them with the local working copy.

| File | Local SHA-256 | Main-reference SHA-256 |
|---|---|---|
| `package.json` | `E369747D14389C94B7991B5C9FB4894FDFDA0B888E9591EAF5BBD9BF3B7EC393` | `3C749DEFD9E4F38347A91C689298AD532416210B7BAD2B802A0DE76F0BF00A70` |
| `package-lock.json` | `3CDBFEAA48CD6C118AB311F21DECE996DBCCBA6E3C64A7CEFE65953040843F0D` | `9F4674C4D83FE43611AC6E851F193366DFED527764FAFB4D5A83915A0FC5D0FD` |

`git diff --no-index --stat` reports 9 insertions and 410 deletions across 419 changed lockfile lines; the manifest comparison reports 3 local deletions. The files are therefore materially different, not merely different due to line endings.

**Consequence:** the previous local npm audit (19 findings: 2 Critical, 9 High, 8 Moderate) describes the modified local lockfile only. It must not be attributed to authoritative GitHub `main` or the production deployment. The lockfile hash and diff establish the scope discrepancy; a full line-by-line dependency explanation has not yet been performed.

The user also supplied advisory detail for Next.js Edge-runtime HttpOnly-cookie exposure, self-hosted response forwarding, binary-argument `use cache` cache disclosure, Prisma's transitive `@prisma/config`/`mysql2` aggregate, MySQL2 authentication/compression advisories, sharp/librsvg and minimatch. These remain local-audit context until confirmed against the authoritative lockfile. The local Prisma CLI dependency tree and PostgreSQL application datasource are separately established; MySQL use by the application runtime is not evidenced.

**Next evidence:** run `npm audit --package-lock-only --json` from the temporary reference directory containing the exact files downloaded from the authoritative main commit. Preserve the local working tree. No installation, dependency update, source edit, build, deployment or production operation was performed.


## 24. npm audit of authoritative GitHub main lockfile — 2026-12-06

The user ran `npm audit --package-lock-only --json` from `%TEMP%\\contractlens-main-reference`, which contains the manifest and lockfile downloaded from authoritative GitHub `main` commit `9d1e4a5ff300920fcd28cf28b838cab795c88c8f`. npm returned exit code 1 and the report `%TEMP%\\contractlens-main-npm-audit.json` reported **19 findings: 2 Critical, 9 High and 8 Moderate**.

### Package-level results

| Package | Severity | Direct according to npm | Affected range shown by npm |
|---|---|---:|---|
| `next` | Critical | Yes | 16.0.0–16.4.4 |
| `cross-spawn` | Critical | No | 7.0.0–7.1.0 |
| `@prisma/config` | High | No | >=6.13.0-dev.1 |
| `deepmerge-ts` | High | No | <8.0.0 |
| `effect` | High | No | <=3.22.0 |
| `mysql2` | High | No | <=3.23.0 |
| `prisma` | High | Yes (aggregate) | 6.13.0-dev.1–7.10.0 and 7.11.0-dev.1–8.1.0-dev.6 |
| `sharp` | High | No | <0.35.5 |
| `source-map-js` | High | No | 1.0.0–1.2.1 |
| `ws` | High | No | 8.0.0–8.22.2 |
| `zod` | High | No | <4.6.6 |
| `fast-uri` | Moderate | No | 3.0.0–3.1.8 |
| `@typescript-eslint/eslint-plugin` | Moderate | No | 6.16.0–8.72.2 |
| `@typescript-eslint/parser` | Moderate | No | 6.16.0–8.72.2 |
| `@typescript-eslint/type-utils` | Moderate | No | 6.16.0–8.72.2 |
| `@typescript-eslint/typescript-estree` | Moderate | No | 6.16.0–8.72.2 |
| `@typescript-eslint/utils` | Moderate | No | 6.16.0–8.72.2 |
| `minimatch` | Moderate | No | 7.0.0–11.0.7 |
| `typescript-eslint` | Moderate | No | <=8.72.2 |

npm reported a fix available for each row; the suggested direct Next.js fix shown was `16.5.0`. This is an automated metadata suggestion only, not a compatibility review, remediation approval or proof that all vulnerabilities are safely resolved by a single update.

### Interpretation and limits

The Prisma row is an npm aggregate for its dependency tree, with child findings including `@prisma/config`, `deepmerge-ts` and `mysql2`. Do not count the Prisma aggregate as a separate independent advisory in addition to its child package findings. The app's configured database runtime is PostgreSQL; the presence of MySQL2 beneath the Prisma CLI dependency tree does not by itself demonstrate MySQL use in application runtime.

The audit confirms dependency versions in the authoritative lockfile overlap published affected ranges. It does **not** establish exploitability in the deployed environment. That requires the full advisory metadata, dependency path and runtime/dev classification, source-code feature preconditions, deployment topology and applicable vendor mitigations. The Next.js row is direct and Critical, so it receives priority in the next triage. The user previously searched the source for Cache Components, Draft Mode, `next/image` and related patterns without matches; that negative search does not alone prove the image optimizer or all affected routes are unreachable.

**Disposition:** CL-P0-R10 remains OPEN. The exact main-commit lockfile has now been audited; OSV cross-check, advisory-level applicability analysis, GitHub security-alert inventory and final risk disposition remain outstanding. No package install/update, source change, build, deployment or production operation was performed.


## 25. Further advisory metadata — Prisma CLI dependency tree — 2026-12-06

The user's authoritative npm audit JSON extraction supplied the following advisory details:

| Package | Advisory | Severity | Finding | Affected range |
|---|---|---|---|---|
| `deepmerge-ts` | GHSA-ggr8-5vv4-36mx | High | Stack exhaustion when merging recursive object graphs | <8.0.0 |
| `effect` | GHSA-7589-6fvf-x4pw | High | ReDoS in `Schema.TemplateLiteral` compiled regex | <=3.22.0 |
| `mysql2` | GHSA-3f6p-5ww8-9rcr | High | Authentication plugin downgrade may expose plaintext credentials | <3.22.0 |
| `mysql2` | GHSA-rgwj-5xj2-c3m3 | Moderate | Unbounded zlib inflate in compressed MySQL protocol handler | <=3.23.0 |

npm reports `deepmerge-ts` and `effect` as affecting `@prisma/config`, and `mysql2` as affecting `prisma`. The `prisma` row itself has `via: ["@prisma/config", "mysql2"]` and no independent advisory object. It is an aggregate, not an additional standalone Prisma vulnerability.

Previously recorded `npm explain` output establishes `prisma@7.10.0` as a root development dependency and `mysql2@3.15.3` as a child of Prisma. On current evidence these findings are in the Prisma CLI/configuration dependency tree, not demonstrated PostgreSQL application-runtime dependencies. This is a dependency-role classification, not proof that build/CI environments are immune or that these packages can never be installed in production.

The two Critical package findings (`next`, `cross-spawn`) and the detailed `@prisma/config` aggregate output are still pending extraction. CL-P0-R10 remains OPEN.


## 26. Workflow acceptance reconciliation — 2026-12-12

This dated addendum separates the historical 2026-12-05 source-inspection baseline above from subsequent implementation acceptance.

- P1-F1 Core Identity and Session Foundation: accepted within its defined scope.
- P1-F2 Tenant and Resource Authorization: complete / accepted.
- P1-F3 Workflow Integration: approved detailed baseline; W1 Document Ingestion is **accepted / complete (2026-12-12)** by product-owner confirmation.
- W1 owner-confirmed evidence includes completed implementation, PostgreSQL migrations, live private-storage provider verification and the previously reported passing test suites. The local acceptance tracker at `docs/security/P1_F3_W1_IMPLEMENTATION_ACCEPTANCE.md` was updated to record `W1 ACCEPTANCE: COMPLETE`; the owner supplied terminal output confirming the write succeeded.
- W2 single-document chat, W3 multi-document chat, W4 comparison, W5 research and W6 chat stopping remain subsequent workflow packages; their acceptance is not implied by W1.
- W7 deletion remains deferred pending separate lifecycle, retention, audit, derived-data and recovery policy.
- P1-F4 security/operational hardening and P1-F5 release/deployment readiness remain planned.

The 2026-12-05 observations in this baseline are historical source-review findings. Where they conflict with later accepted implementation evidence, the dated acceptance evidence and current programme status documents control. Do not reopen W1 or repeat its tests.

W1 acceptance does not authorize production deployment, production configuration changes, removal of HTTP 503 gates or opening the public upload route. Those are separate release decisions. P0 remains frozen.
