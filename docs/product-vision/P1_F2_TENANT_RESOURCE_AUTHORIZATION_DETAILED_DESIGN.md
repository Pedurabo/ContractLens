# P1-F2 — Tenant and Resource Authorization
## Detailed implementation design — draft for decision review

**Document status:** IMPLEMENTATION DESIGN BASELINE — P1-F2 ACTIVE (2026-12-07); bounded scope approved.  
**Scope baseline:** APPROVED by the product owner on 2026-12-07.  
**Milestone status:** P1-F2 IN PROGRESS; implementation proceeds in bounded slices.  
**Prepared:** 2026-12-07  
**Repository:** `Pedurabo/ContractLens`  
**Planning branch:** `product/enterprise-platform-vision`  
**Application source baseline inspected:** `feature/p1-f1-core-identity-session`, source baseline recorded in the approved F2 scope plan.  
**Normative design:** approved P1-A Design 1.0 and D-007–D-025. This document does not reopen approved policy.

---

## 1. Purpose and authority

The product owner approved the bounded P1-F2 scope and acceptance baseline on 2026-12-07. This document translates that approved scope into a source-aware implementation design and presents recommendations for the ten implementation decisions identified in the scope plan.

The product owner has directed P1-F2 to proceed while P0 remains administratively complete and indefinitely frozen. This authorises F2 implementation within the approved scope. It does not authorise reopening P0, P0 remediation, Vercel retries/settings changes, production database access, deployment, PR merge or removal of the F1 HTTP 503 gate before F2 acceptance. Any step that would modify frozen P0 artefacts must be isolated and brought back for explicit owner direction.

**Design objective:** every protected operation must be decided from a freshly validated F1 principal, active server-resolved organisation membership, the organisation's default workspace, exact resource relationships, approved action policy, grant/delegation state, resource lifecycle, assurance and revocation state. The database access path must carry tenant/resource predicates; route-level checks alone are insufficient.

## 2. Inspected source baseline and concrete implications

The following files were read from `feature/p1-f1-core-identity-session`:

- `prisma/schema.prisma`
- `lib/auth/session.ts`
- `lib/auth/session-policy.js`
- `lib/prisma.ts`
- `app/api/documents/route.ts`
- `app/api/documents/[id]/route.ts`
- `app/api/documents/[id]/chats/route.ts`
- `app/api/chat/route.ts`
- `app/api/chat/multi/route.ts`
- `app/api/chat/stop/route.ts`
- `app/api/compare/route.ts`
- `app/api/research/route.ts`

### 2.1 Current schema facts

- The datasource provider is PostgreSQL and the application uses Prisma 7 with `@prisma/adapter-pg`.
- F1 has `User`, `Session`, `Account`, `Verification` and `ContractLensPrincipal` models.
- `ContractLensPrincipal` is linked one-to-one to Better Auth `User`; it currently has `id`, `authUserId`, `status`, and timestamps.
- `Document` has no tenant, workspace or creator/owner columns.
- `DocumentChunk` relates to Document by `documentId`.
- `Chat` relates to one Document by `documentId`; there is no multi-source join relation.
- `Message` belongs to Chat.
- `Citation` independently references Message and Document; the current schema does not prove that the cited document was a source of that message's analysis.
- No Organization, Workspace, Membership, ResourceGrant, ShareGrant, AnalysisSource or authorization audit model is present in the inspected schema.

### 2.2 Current authorization boundary

`getAuthenticatedPrincipal(request)` resolves the Better Auth session, checks the F1 session policy and verified email, and resolves an ACTIVE `ContractLensPrincipal`. It returns principal, auth-user and session identifiers.

`resourceAuthorizationGate()` unconditionally returns HTTP 503 with `Cache-Control: no-store`. The inspected protected handlers call this gate before protected data processing. It must remain unchanged until F2 is implemented, verified and accepted.

### 2.3 Concrete route risks to address

- Document listing currently uses an unscoped `findMany`; upload creates a Document without tenant/creator ownership.
- Document GET loads the record and chunks by document ID; DELETE fetches and deletes by ID.
- Chat-history loads the document and latest chat by document ID, then returns messages and verified citations.
- Single-chat and multi-chat workflows load documents/chunks and invoke Gemini; authorization must precede all content reads and provider calls.
- Multi-document chat anchors a Chat to the first document. A durable source-set relation is required so the other selected documents are not lost from the authorization lineage.
- Stop-generation currently accepts client-supplied accumulated content and updates a Message by ID. Persisted server-side content and the full message → chat → document/source relationship must be authoritative.
- Compare must independently authorize both documents before reading either one's content or invoking Gemini.
- Research reads document/chunk content, executes tools and streams output; authorization must cover the entire source set and be revalidated during the stream.

The source inspection does not establish live production exposure or the existence/absence of hosting-side controls.

## 3. Target logical domain model

The following is a logical design, not Prisma DDL. Exact relation syntax, indexes and constraints must be checked against the pinned Prisma 7.10.0 client/adapter and the separately approved database path.

### 3.1 Organisation and default workspace

**Organization**
- Stable ID, display/legal name, lifecycle status and timestamps.
- Exactly one designated default Workspace in the initial release.
- Organisation is the security tenant boundary.

**Workspace**
- Stable ID, owning Organization ID, status and timestamps.
- Workspace belongs to exactly one organisation.
- Initial release supports one default workspace per organisation; schema remains workspace-aware for future multi-workspace support.

**Membership**
- Stable ID, Principal ID, Organization ID, role, lifecycle status, invitation/join provenance and timestamps.
- Unique active principal/organisation membership.
- Membership is not inferred from email domain, client claims, document contents or possession.
- Initial role values are Owner, Admin, Member and Reviewer; permissions are evaluated from the approved role/action policy, not UI role labels.

**Recommended representation:** persist the Organization → default Workspace relationship explicitly, and resolve the workspace from the active Membership's Organization on every request. Do not accept a workspace ID from the client as authority. A separate WorkspaceMembership table is not needed while the product decision guarantees one default workspace per organisation; introduce it only with a separately approved multi-workspace feature.

### 3.2 Document and resource ownership

Add required tenant provenance to Document:
- `organizationId`
- `workspaceId`
- `createdByPrincipalId`
- optional explicit lifecycle/quarantine marker if needed to distinguish unresolved legacy records from valid tenant-owned records.

Document creation must populate these fields exclusively from the trusted authorization context. A request body or upload form may not set or override them.

DocumentChunk remains scoped through its parent Document. Repository methods must always fetch chunks through an already-authorized Document or through a query that includes the authorized parent scope.

Chat should carry the same `organizationId` and `workspaceId` as its owning document and enforce a composite parent relationship where supported. Message derives its tenant context through Chat and must never be loaded by ID alone in a protected operation.

### 3.3 Analysis source lineage

Introduce a logical **ChatDocumentSource** (or equivalent immutable analysis-source association) joining Chat to each Document used by that chat:
- Chat ID
- Document ID
- Organisation ID and workspace ID (denormalized only if required for composite integrity and safe scoped queries)
- source order/role and creation timestamp
- uniqueness for each Chat/Document pair.

For a single-document chat, create one source association. For multi-document chat, create one association for every authorized source before prompt construction. Comparison and research must use an equivalent explicit source-set record or a shared analysis-run/source abstraction if that fits the current source structure better.

Citation validity must require that the cited Document is in the authorized source set for the message's Chat/analysis. The current pair of independent foreign keys (Message and Document) is not sufficient. Keep quote/offset verification, but treat it as evidence integrity rather than authorization.

### 3.4 Internal resource grants

Introduce a normalized **ResourceGrant** with:
- stable ID;
- organisation/workspace;
- exact Document;
- recipient Principal;
- grantor Principal;
- status and effective/expiry/revocation timestamps;
- grant reason/provenance and audit correlation.

Represent permitted actions through a normalized child relation such as **ResourceGrantPermission**, rather than a free-form role string or unvalidated client array. Action vocabulary is centrally defined and typed. Initial actions should be the minimum needed for approved internal read/review workflows; delete, share administration, export and other sensitive actions are not implied.

A grant is valid only when the grantor was authorised to issue that exact grant at the time of issuance, the recipient remains an eligible active organisation member, the resource remains in the same tenant/workspace, the grant is active and in its effective window, and the requested action is explicitly included.

Do not silently combine multiple grants to create a permission that no single approved policy path permits. Precedence and conflict resolution are specified in Section 5.

### 3.5 External ShareGrant

Keep external collaborators separate from organisation membership. An external principal is resolved through the verified identity boundary and an exact recipient-bound ShareGrant.

ShareGrant resolution must bind:
- recipient Principal;
- exact Document;
- organisation/workspace provenance;
- permitted action (initially the narrow in-app document-view action);
- active status and validity window;
- grantor/provenance and revocation state.

A ShareGrant does not grant organisation membership, workspace discovery, document listing, chat/message/citation access, binary download/export, research, comparison, derived analysis or onward sharing.

F2 implements the server-side resolution and enforcement contract. Invitation and grant lifecycle mutations that require A2/A3 assurance remain disabled until the approved F3 assurance capability is available. Synthetic test fixtures may exercise the resolver; they are not a substitute for a production invitation workflow.

## 4. Principal and tenant-context resolution

### 4.1 Trusted request context

Create a server-only typed context, provisionally:

- principal ID;
- Better Auth user ID;
- session ID;
- organisation ID;
- default workspace ID;
- membership ID and role;
- membership/policy version;
- principal type (internal member or external collaborator);
- assurance result/reference (fail-closed integration seam);
- request correlation ID.

The context constructor is private to server-side resolution code. Route parameters, query parameters, form fields, headers and JSON fields may select a resource but may not construct or override this context.

### 4.2 Resolution sequence

1. Call the accepted F1 `getAuthenticatedPrincipal(request)`.
2. If absent, return the existing 401 response.
3. Resolve the principal's active membership(s) from the database.
4. For the initial release, require an unambiguous active organisation context. If the principal belongs to more than one organisation and there is no approved server-side active-context selection mechanism, deny rather than guess.
5. Resolve the organisation's one default workspace from its persisted relationship; verify it is active and belongs to the same organisation.
6. Resolve role and membership state from authoritative records.
7. Load any resource grant/ShareGrant needed for the exact requested action.
8. Evaluate policy before loading protected content or triggering a side effect.
9. Pass the typed context to a scoped repository/service operation; do not pass raw principal or tenant IDs as a substitute.

**Client context selectors:** if a client sends an organisation/workspace selector, it is only a selector. It must match a currently active membership and the server-derived default workspace. Any mismatch, stale membership or ambiguity denies without revealing resource existence.

## 5. Policy and permission evaluation

### 5.1 Decision function

The central policy service should accept a typed authorization context plus a typed resource descriptor and action, and return a structured internal decision:
- allow/deny;
- stable reason code for audit and tests;
- policy version;
- grant/membership identifiers where applicable;
- decision timestamp and expiry boundary.

Do not return policy internals or foreign-resource existence to the client. Public denial responses should be generic and non-enumerating.

### 5.2 Normative role rules

The approved P1-A rules remain controlling:

- **Owner:** may read documents in the organisation's default workspace, subject to lifecycle, assurance and resource restrictions. Owner-only organisation powers remain distinct from document access.
- **Creator/uploader:** may read their own document while their membership remains active and resource lifecycle permits access.
- **Admin:** does not inherit Owner powers and does not receive blanket content access. Admin reads another user's document only through an exact internal grant or assignment. External invitation/share permissions are separate explicit delegations.
- **Member:** reads another user's document only through an exact internal grant or assignment.
- **Reviewer:** receives only explicitly assigned review resources and actions.
- **External Collaborator:** receives only exact active recipient-bound ShareGrant actions and is never treated as a member.

### 5.3 Precedence

Recommended deterministic evaluation order:
1. valid F1 session, verified email and active principal;
2. active tenant membership or valid external principal/grant path;
3. active organisation/default workspace and consistent resource tenant;
4. resource lifecycle/retention/quarantine eligibility;
5. exact resource relationship (creator, owner policy, assignment, grant or ShareGrant);
6. explicit action permission;
7. delegation/grantor authority and grant validity;
8. required assurance level; missing assurance denies;
9. source-lineage authorization for every required source;
10. revocation/version freshness.

Any deny, missing relation, conflicting tenant key, unavailable policy input or failed check denies the whole operation. No “most permissive role wins” rule. Owner status does not override resource lifecycle, quarantine, assurance or tenant integrity checks.

## 6. Data-access boundary

### 6.1 Repository contracts

Create server-only repositories/services whose public methods require the typed authorization context and an explicit action. Examples:
- listReadableDocuments(context, pagination)
- createDocument(context, metadata)
- getReadableDocument(context, documentId)
- deleteDocument(context, documentId)
- listDocumentChats(context, documentId)
- createChatWithAuthorizedSources(context, sourceDocumentIds)
- getAuthorizedChatHistory(context, chatId)
- authorizeStopGeneration(context, messageId)
- loadComparisonSources(context, documentAId, documentBId)
- loadResearchSources(context, documentId)

These are conceptual contracts, not final exported API names. Avoid exporting a generic unscoped `findById` helper for protected models. Where a raw lookup is needed for internal diagnostics, keep it private to a narrowly scoped service and do not return content before policy succeeds.

### 6.2 Query predicates and relational integrity

- Scope every Document query by ID plus authoritative organisation/workspace and the applicable visibility predicate.
- Scope lists, counts, pagination cursors and aggregates using the same authorization predicate; never fetch globally then filter in memory.
- Scope Chat queries by Chat ID plus owning authorized Document/source-set and tenant.
- Scope Message queries through Chat and its authorized source set.
- Scope Citation queries through Message/Chat and require the cited document to be an authorized source of that analysis.
- Scope chunks through an authorized Document.
- Create and mutate records with tenant keys copied from the server context, never from the request.
- Use composite unique keys and foreign keys where Prisma/provider capabilities allow to prevent cross-tenant parent substitution at the database layer.
- Where a relational invariant cannot be expressed as a constraint, enforce it transactionally in the domain service and prove it with adversarial integration tests.

### 6.3 Transactions and side effects

For upload, chat creation, multi-document analysis and comparison:
- authorize all source resources before the first protected content read;
- validate the entire source set before creating chat/message records;
- write tenant/source lineage atomically;
- only then load the permitted content and invoke the AI provider;
- on any failed source check, create no partial records, do not invoke the provider and do not create a stream.

For stop-generation, resolve the persisted Message → Chat → authorized source set. Do not accept client-supplied accumulated message text as authoritative. If client text is retained for UI recovery, it must be treated as untrusted input and must not overwrite server-generated content without a separately designed integrity rule.

## 7. Database isolation strategy and frozen P0 migration boundary

### 7.1 Recommended initial strategy

Use **mandatory tenant-scoped Prisma repository queries plus relational constraints** as the primary F2 isolation mechanism. Do not select PostgreSQL Row-Level Security (RLS) as an assumed control in this milestone.

Reason: the current application uses Prisma 7 with `PrismaPg` and pooled PostgreSQL connections. RLS would require proof that tenant context is transaction-local, cannot leak between pooled requests, cannot be bypassed by the runtime database role, and is applied to every request/job/admin path. No such proof is currently present in the inspected source. RLS may be reconsidered only after a separate technical proof and explicit approval.

Additional safeguards:
- prohibit ordinary route code from importing the raw Prisma client for protected models once scoped repositories exist;
- use code review/static checks to detect unscoped protected-model access;
- test the repository boundary with cross-tenant fixtures and direct negative query cases;
- keep migrations and runtime database provisioning separate from policy implementation.

### 7.2 Frozen P0 historical finding — no action in P1-F2

The read-only inspection of the F1 source branch confirmed a concrete provider mismatch:

- `prisma/schema.prisma` declares `datasource db { provider = "postgresql" }`.
- `prisma/migrations/migration_lock.toml` declares `provider = "sqlite"`.
- `package.json` declares both `@prisma/adapter-pg` and `@prisma/adapter-better-sqlite3`, alongside Prisma/Client 7.10.1.
- The application singleton in `lib/prisma.ts` instantiates `PrismaPg` from `DATABASE_URL`.

This confirms that the checked-in schema/runtime direction and migration-lock provider do not agree. It does not establish which historical migration files are authoritative, whether the migration directory is complete, or what any shared/production database currently contains. The migration-file inventory and database state remain unverified; no inference or repair is authorised from this mismatch alone.

Do not investigate or remediate the frozen P0 migration-history issue as part of this milestone. P1-F2 proceeds through bounded implementation slices that do not reopen P0. If a specific F2 change is found to require modifying a frozen P0 artefact or migration history, stop only that change and seek explicit owner direction; continue with independent F2 work.

Before any F2 persistence implementation, require:
1. read-only inventory of `prisma/schema.prisma`, all migration directories and lock files on the actual source branch;
2. evidence of the intended provider and migration history;
3. a disposable isolated PostgreSQL database/schema with no customer data;
4. a separately approved migration design and rollback/recovery plan;
5. explicit authorization to generate and apply the specific non-production migration.

If this gate is not satisfied, continue only with pure policy code, type contracts and tests that do not require schema/database changes; keep protected data access disabled.

## 8. Cache, revocation and streaming

### 8.1 Authorization cache

Recommended F2 starting point: **do not introduce a positive authorization-decision cache initially.** Re-query authoritative membership/grant/resource state for each protected operation. This avoids inventing invalidation semantics and is within D-014's maximum five-second cache lifetime.

If a cache is later required for measured performance, it must have a maximum five-second TTL, include principal/tenant/resource/action/policy version in its key, and support explicit invalidation on membership/role/grant changes. No process-local cache may be the sole revocation mechanism.

### 8.2 Membership and role changes

- Every protected operation resolves current membership/role/grant state from the authoritative store.
- Membership/role/grant mutation increments an authorization version or equivalent durable revocation marker.
- Principal-wide suspension/deactivation uses the F1 session revocation path.
- Organisation membership revocation denies that tenant immediately on the next policy check without revoking unrelated organisation memberships.
- Active streams revalidate their source set and authorization version at intervals no greater than five seconds.
- A successful revocation must produce global denial within 30 seconds under D-014. Unsupported stream/runtime topologies remain disabled rather than weakening the bound.

### 8.3 Supported test topology

Acceptance should prove revocation across two independent application instances sharing only the disposable test database and the same authoritative session/authorization records. Do not use process-local memory as the shared revocation source. This is a bounded two-instance acceptance target, not a claim of multi-region or arbitrary distributed-system certification.

For long-running streams, use a bounded revalidation loop that checks all source permissions and the durable revocation/version state at least every five seconds, then terminates output on denial. If the current Next.js/runtime stream lifecycle cannot reliably enforce this, keep research/streaming disabled until a supported implementation is proven.

## 9. External ShareGrant boundary

- Implement a server-side resolver for a verified external principal and exact active recipient-bound ShareGrant.
- Do not add external users to the inviting organisation's Membership table.
- No tenant-wide list/search or metadata discovery for external principals.
- Initial external action is in-app view of the exact shared document only.
- Do not expose original binary downloads, exports, chats, messages, citations, research, comparison, derived analysis or onward sharing.
- A ShareGrant must be checked on every protected request and throughout any supported stream.
- Expired, declined, revoked, wrong-recipient, wrong-document or wrong-action grants deny.
- Grant issuance/change operations that require A2/A3 remain unavailable until the F3 assurance contract is implemented and accepted. Revocation must never be silently unavailable where an already-issued grant exists; its assurance/authorization rule must be resolved against P1-A before enabling issuance.

This section does not authorize an invitation UI, email provider, delivery setup or live external collaboration.

## 10. Assurance and audit integration

### 10.1 Assurance seam

Define a server-only typed assurance interface that returns a verifiable level/result and expiry for a principal, action and resource. Until F3 supplies an accepted A2/A3 implementation, any action requiring that level denies. Do not treat session age, role, email verification or a client flag as assurance.

### 10.2 Minimum F2 audit contract

Define a narrow event interface for:
- authorization allow/deny where required by the approved policy;
- membership creation/status/role changes;
- internal grant creation/revocation;
- ShareGrant resolution and lifecycle events that are in scope;
- tenant/resource integrity failures.

Events must include actor/system actor, organisation, resource type/ID, action, outcome/reason code, timestamp and correlation ID. Never log document content, extracted text, prompts, model responses, bearer/session tokens, invitation secrets or raw credentials.

The full tamper-evident audit ledger, audit search/export, retention operations and administrative history remain F3. If the required audit persistence service is unavailable, security-sensitive mutations fail closed; a denial must never be converted to allow by an audit failure.

## 11. Protected route and workflow integration plan

| Entry point | Authorization and scoped operation |
|---|---|
| `GET /api/documents` | List only readable documents; scope count, pagination and metadata identically. |
| `POST /api/documents` | Resolve context before reading/processing upload; assign tenant/workspace/creator from context; create and extract only within authorized transaction/lifecycle. |
| `GET /api/documents/[id]` | Authorize exact document before loading extracted text or chunks. |
| `DELETE /api/documents/[id]` | Require explicit delete action and tenant-scoped atomic delete; no lookup/delete by ID alone. |
| `GET /api/documents/[id]/chats` | Authorize document and every chat/message/citation/source relationship returned. |
| `POST /api/chat` | Authorize document and optional chat/source set before reads, writes, prompt construction or Gemini call. |
| `POST /api/chat/multi` | Authorize all unique documents first; reject mixed/unauthorized source sets before any content read, record creation or provider call. |
| `POST /api/chat/stop` | Authorize persisted message → chat → source set; never trust caller-supplied message content as persisted truth. |
| `POST /api/compare` | Authorize both documents independently and common permitted context before reading either or invoking Gemini. |
| `POST /api/research` | Authorize document/source set, chunks, citations and each tool operation; revalidate while streaming. |

F2-0 read-only preflight must additionally search all source files for direct Prisma access to protected models, Server Actions, server components, object storage, file paths, caches, search/index adapters, scheduled jobs and background tasks. The ten handlers above are not assumed to be the only protected access paths.

## 12. Recommended resolution of the ten design decisions

These are recommendations for product-owner review, not silently adopted decisions:

| # | Decision | Recommended resolution | Status |
|---|---|---|---|
| 1 | First organisation and Owner bootstrap | A one-time, explicit, out-of-band bootstrap operation in a controlled non-production environment creates the first Organization, default Workspace and Owner Membership atomically. No public self-registration-to-Owner path. Disable the bootstrap capability after successful use. Sole-Owner recovery remains F3/D-018. | Requires approval |
| 2 | Default workspace persistence | Persist one default Workspace per Organization with an explicit unique/validated relationship. Resolve it from the server-side Organization record after active membership lookup; never trust client selection. No WorkspaceMembership table in the single-default-workspace release. | Requires approval |
| 3 | Database isolation | Tenant-scoped repository/service queries plus composite relational constraints; do not enable RLS in F2 absent a separate pooled-connection/non-bypass proof. P0 migration-history artefacts remain frozen and must not be changed by P1-F2. | Requires approval |
| 4 | Resource-grant schema/precedence | Normalized ResourceGrant + ResourceGrantPermission rows; exact principal/document/action, grantor authority, effective interval and revocation state. Apply the deny-first policy order in Section 5; no role-only Admin/Member access. | Requires approval |
| 5 | ShareGrant staging | F2 implements exact read-time ShareGrant authorization; lifecycle issuance/changes requiring A2/A3 remain disabled until F3. Test with synthetic fixtures only until the assurance gate is met. | Requires approval |
| 6 | Assurance contract | Define a typed fail-closed assurance interface now; F2 permits only operations whose required assurance is satisfied by F1/F2 evidence. Any A2/A3-required action denies until F3. | Requires approval |
| 7 | Audit boundary | Define a minimal typed audit-event contract and privacy-safe event calls in F2; full integrity, search, retention, export and admin history remain F3. Security-sensitive mutation fails closed if required audit persistence fails. | Requires approval |
| 8 | Privilege-change handling | Re-resolve current membership and grants on every operation; increment durable authorization version on changes. Revoke F1 sessions for principal-wide suspension, but do not unnecessarily revoke unrelated tenant memberships. Prove two-instance revocation. | Requires approval |
| 9 | Legacy records | Quarantine/deny every pre-F2 Document and dependent record without proven ownership. No automatic first-user, uploader, filename, email, contract-party or possession-based attribution. D-024 evidence-based mapping and a separately approved migration are required. | Requires approval |
| 10 | Streaming topology | Support and test two application instances sharing authoritative disposable PostgreSQL state; revalidate every five seconds and deny globally within 30 seconds. Do not claim multi-region acceptance. Keep any stream path disabled if the runtime cannot meet the bound. | Requires approval |

## 13. Test architecture and evidence

Use synthetic principals and at least two organisations, each with a default workspace; include Owner, Admin, Member, Reviewer and external collaborator principals. Seed documents with distinct creators, explicit grants, denied grants, expired/revoked grants, chats with one and multiple sources, messages and citations.

Test at three layers:
1. **Policy unit tests:** exhaustive role/action/resource/tenant/assurance/grant combinations and deterministic reason codes.
2. **Repository integration tests:** actual disposable PostgreSQL queries proving tenant predicates, parent integrity, no cross-tenant list/count/lookup leakage and no side effects on denial.
3. **Route/runtime tests:** every handler, multi-source/provider preconditions, stream revalidation, revocation across two instances and existing authorized workflow regressions.

Every negative test must assert:
- response status and non-enumerating body;
- no protected row read exposed to caller;
- no database mutation or partial artifact;
- no AI provider call;
- no stream/file/object-storage access;
- no cross-tenant metadata, count or pagination leakage.

Do not claim database-boundary enforcement from mocked policy tests alone.

## 14. Implementation sequence after decision approval

1. **F2-0 Read-only preflight:** inspect the complete application source tree on the exact F1 branch head; enumerate all protected data-access paths, schema/migration history, jobs, caches, storage and runtime stream behaviour. No writes.
2. **F2-1 Design decision closure:** approve/reject the ten recommendations; produce final logical schema, action matrix, relation constraints, bootstrap flow and route contracts. No DDL.
3. **F2-only schema validation:** validate P1-F2-owned schema changes and tenant queries against a disposable CI PostgreSQL database using isolated schema provisioning (for example, CI-only Prisma schema push). Do not edit the legacy P0 migration lock/history, run shared/production migrations or claim that the P0 mismatch is resolved. If an F2 step cannot proceed without changing a frozen P0 artefact, pause only that step and obtain explicit owner direction.
4. **F2-2 Persistence/context:** only after explicit migration approval, implement tenant domain and trusted context in a dedicated F2 branch; seed synthetic fixtures only.
5. **F2-3 Policy/repositories:** implement central deny-by-default policy and tenant-scoped data-access boundary; keep route gate closed.
6. **F2-4 Route integration:** integrate and test coherent route groups, including all side-effect ordering and provider-call assertions.
7. **F2-5 Lineage/sharing/revocation/audit:** complete source-set lineage, exact ShareGrant read enforcement, assurance seam, audit contract and D-014 stream/cache tests.
8. **F2-6 Acceptance:** complete all 14 F2 exit criteria, CI and focused regression; only then request explicit approval to remove the 503 gate.

## 15. Approval required before implementation

Section 12 provides the working implementation recommendations for P1-F2 progression. Any material change to the approved P1-A policy or these recommendations must be raised before implementing the affected behaviour.

P1-F2 implementation may now proceed in bounded slices. P0 remains indefinitely frozen; no P0 changes are permitted until explicit unfreeze. PR #1 must remain open/draft/unmerged. The F1 HTTP 503 resource gate remains until F2 acceptance.

## 16. Controlling references

- `P1_F2_TENANT_RESOURCE_AUTHORIZATION_IMPLEMENTATION_PLAN.md` — approved bounded scope and acceptance baseline.
- `P1_A_IDENTITY_TENANT_ACCESS_CONTROL_ARCHITECTURE.md` — approved P1-A Design 1.0.
- `P1_F1_CORE_IDENTITY_SESSION_IMPLEMENTATION_PLAN.md` — accepted F1 implementation boundary.
- `DECISION_LOG.md` — durable product decisions.
- `MASTER_ROADMAP.md`, `PROGRAMME_ROADMAP_STATUS.md`, `PROGRESS_TRACKER.md`.
