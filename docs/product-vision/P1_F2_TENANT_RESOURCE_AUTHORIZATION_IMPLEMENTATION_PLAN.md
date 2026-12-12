# P1-F2 — Tenant and Resource Authorization
## Bounded scope baseline and acceptance plan

**Document status:** APPROVED BOUNDED SCOPE AND ACCEPTANCE BASELINE — 2026-12-07.  
**Milestone status:** P1-F2 ACTIVE / IN PROGRESS. Scope/acceptance baseline approved; implementation proceeds in bounded slices under the owner-directed indefinite P0 freeze.  
**Prepared:** 2026-12-07  
**Repository:** `Pedurabo/ContractLens`  
**Planning branch:** `product/enterprise-platform-vision`  
**Application baseline:** `feature/p1-f1-core-identity-session`, source head `a7373b0fdec7c0238875ecfe4e3221987b020a2f`  
**Normative design:** approved P1-A Design 1.0, including Sections 17.23–17.24 and decisions D-007–D-025.

---

## 1. Purpose and decision requested

Define a bounded, testable implementation scope for P1-F2 so ContractLens can safely move from authenticated identity to tenant-scoped, resource-level access. The current F1 boundary authenticates a verified principal but intentionally denies all protected application data access until this milestone is accepted.

The product owner approved the included/excluded F2 scope, normative P1-A rules, implementation/test sequence and exit criteria on 2026-12-07, and subsequently directed that P1-F2 proceed while P0 remains indefinitely frozen. P1-F2 is active. The detailed design recommendations are the working implementation baseline; any material policy deviation must be brought back for approval. Do not reopen P0 or alter its frozen artefacts.

## 2. Evidence baseline

### 2.1 Accepted identity/session foundation

P1-F1 is recorded COMPLETE within its defined scope by the 2026-12-07 checkpoint and CI run #103. Its final disposition is appended to `P1_F1_CORE_IDENTITY_SESSION_IMPLEMENTATION_PLAN.md`. F1 provides verified-email gating, server-side principal/session resolution, session expiry/rotation and revocation behaviour, and authenticated entry checks.

### 2.2 Current protected-resource boundary

The current application source exposes the following F1/F2 boundary:
- `lib/auth/session.ts` exports `getAuthenticatedPrincipal()`, `unauthenticatedResponse()` and `resourceAuthorizationGate()`.
- `resourceAuthorizationGate()` deliberately returns HTTP 503 with `Cache-Control: no-store`.
- The protected API handlers invoke the principal check and the fail-closed resource gate before protected data processing.
- The current Prisma schema contains the F1 authentication models and the legacy `Document`, `DocumentChunk`, `Chat`, `Message` and `Citation` records, but no implemented ContractLens organisation/workspace membership, resource-grant or tenant-authorization model.

This baseline is based on repository source inspection and the accepted F1 evidence. It is not a production penetration test or a statement about unknown hosting-side controls.

### 2.3 P1-A decisions that are normative, not reopened here

F2 must implement the approved rules rather than invent new policy:
- Organisation is the security tenant boundary.
- Initial release uses one server-resolved default workspace per active organisation membership; multi-workspace membership and switching are deferred.
- Workspace membership is an eligibility boundary, not blanket document-read permission.
- Owner may read documents in the organisation's default workspace; the creator/uploader may read their document while membership and resource state remain valid.
- Members and Admins need an explicit internal resource grant/assignment to read another user's document; Admin role alone does not grant content access.
- Reviewers receive only explicitly assigned review resources/actions.
- External Collaborators are not organisation members and receive only exact, recipient-bound, active ShareGrant actions.
- External `document:read` is in-app viewing of the exact granted document; it does not include original binary download/export, chats, messages, citations, research, comparison, derived artifacts or onward sharing.
- Every request is a deny-by-default intersection of verified principal, tenant membership, workspace eligibility, resource relationship, operation permission, grant/delegation state, lifecycle/retention, assurance, lineage and revocation.
- Client-supplied tenant/workspace/resource IDs are selectors, never proof of authority.
- Derived artifacts require current authorization to every required source under D-023.
- D-014 requires authorization decisions to have a maximum five-second cache lifetime, active streams/downloads to revalidate at least every five seconds, and global denial within 30 seconds after successful revocation commit.

## 3. F2 objective

For every protected ContractLens operation, establish that the verified principal may perform that exact action on that exact resource in the server-resolved organisation/workspace context, and prove that an unauthorized or cross-tenant request cannot disclose, create, mutate, stream or delete protected data.

The implementation must centralise policy and data-access enforcement. Route-specific ad hoc role checks, hidden UI controls, unguessable IDs, Proxy-only checks and client-supplied claims are insufficient.

## 4. Included scope

### 4.1 Principal and tenant context

- Consume the trusted principal returned by the accepted F1 server-side session boundary.
- Resolve the active organisation only from trusted server-side membership/context records.
- Validate any client-supplied organisation/workspace selector against that principal's current membership.
- Resolve exactly one default workspace for each active organisation membership, following approved RA-02 semantics.
- Deny suspended, revoked, missing, ambiguous or stale membership/context.
- Define a typed authorization context that cannot be constructed from untrusted request fields.

### 4.2 Initial tenant and authorization domain

Implement the minimum domain required by approved P1-A:
- Organisation and default-workspace relationship.
- Organisation membership lifecycle and principal-to-organisation association.
- Initial role/permission catalogue and assignment semantics for Owner, Admin, Member and Reviewer.
- Resource-level internal grants/assignments with recipient, organisation, workspace, exact document, allowed actions, grantor, reason, effective time, status and revocation state.
- Exact external ShareGrant authorization resolution for recipient-bound, active, unexpired, exact-resource actions.
- A separate external-collaborator principal path; never treat an external ShareGrant as organisation membership.
- Explicit relationship integrity for document, chunk, chat, message, citation and derived-analysis records.

Logical entity names and final Prisma relation/constraint shapes are implementation-design outputs; this document does not pre-approve DDL.

### 4.3 Central authorization and data-access boundary

- Provide server-only principal/context resolution and a central authorization policy service.
- Provide tenant-scoped repository/service operations that require an authorization context.
- Scope database reads and writes by resource ID plus authoritative tenant/workspace and required parent relationship wherever practical.
- Ensure authorization occurs before content retrieval, prompt construction, AI-provider calls, stream creation, file access or mutation.
- Prevent a globally privileged database helper or ordinary request path from bypassing tenant predicates.
- Keep all authorization decisions fail-closed on missing, conflicting or unavailable policy inputs.

### 4.4 Protected application workflows and routes

The F2 route matrix must cover all current protected handlers and methods:

| Route / handler | Required F2 enforcement |
|---|---|
| `GET /api/documents` | List only documents the principal may discover/read; no tenant-wide leakage through counts, metadata or pagination |
| `POST /api/documents` | Create under server-derived organisation/workspace and creator; never accept ownership from client |
| `GET /api/documents/[id]` | Authorize exact document before returning metadata, extracted text or chunks |
| `DELETE /api/documents/[id]` | Require exact delete capability and current ownership/tenant scope before mutation |
| `GET /api/documents/[id]/chats` | Authorize document and every returned chat/history item |
| `POST /api/chat` | Authorize document and supplied chat; prove chat belongs to that document and same authorized context before reading/writing or invoking AI |
| `POST /api/chat/multi` | Authorize every selected document before loading content; reject mixed/unauthorized scopes before AI invocation |
| `POST /api/chat/stop` | Resolve and authorize message → chat → document chain; do not trust caller-supplied content as authoritative persisted message text |
| `POST /api/compare` | Independently authorize both documents and the common permitted scope before comparison |
| `POST /api/research` | Authorize document, chunks, tools, citations and streamed results throughout the operation |

Also inspect every Server Action, server component data access, file/object-storage path, cache, search/index access and background operation that can reach protected records. The table is the minimum route baseline, not permission to ignore other access paths discovered during implementation.

### 4.5 Derived resources and lineage

- Validate Document → DocumentChunk, Document → Chat, Chat → Message and Message → Citation relationships.
- A Citation must be tied to a source document included in the authorized analysis context; independent foreign keys are insufficient.
- Multi-document chat, comparison and research must record and revalidate every required source.
- Source access loss denies the complete dependent artifact by default and invalidates caches/active work under D-023/D-014.
- External document-only ShareGrants must not expose internal chats, messages, citations or derived analysis.
- Stop-generation, cancellation and any later download/export path must validate the full owning resource chain.

### 4.6 Revocation, caching and audit integration

- Re-check membership, role, grant and delegation state at each protected operation, subject only to D-014's bounded authorization cache.
- Ensure no positive authorization decision is cached longer than five seconds; actively invalidate affected entries where supported.
- Design stream/download revalidation at intervals no greater than five seconds and denial within the 30-second global bound. If the current runtime cannot yet prove these properties, keep the affected stream/share workflow disabled rather than weakening D-014.
- Emit the minimum security-relevant allow/deny and membership/grant-change audit events needed to support F2 accountability, without logging customer content, prompts, tokens or secrets. Full audit ledger, governance views and recovery remain in F3.
- Membership, role and grant changes must invalidate stale sessions/assurance and trigger the approved privilege-change handling; no stale privilege may survive a successful revocation beyond D-014.

## 5. Explicitly excluded from F2

Unless a separate approved change expands the milestone, F2 does not include:
- Full MFA/A2/A3 assurance enrolment, recovery and privileged step-up implementation; these remain P1-F3 Assurance, Audit and Recovery scope. F2 must expose a fail-closed assurance integration point and must not enable actions requiring unavailable A2/A3.
- Platform-support operator access, routine or exceptional SupportAccessGrant workflows, impersonation or break-glass tooling.
- Multi-workspace membership, workspace invitation or workspace switching.
- Managed WorkOS/Auth0, self-managed SSO/SAML/OIDC rollout or SCIM provisioning (P1-F4).
- Full audit search/export UI, retention operations, account recovery and full disaster-recovery controls (P1-F3/P1-F5 as sequenced).
- Billing, entitlements, new product modules or unrelated UI redesign.
- Production data backfill, legacy ownership assignment, destructive cleanup, migration execution, production database access or deployment.
- P0 migration-history reconciliation, Vercel retry/settings work and P0 technical remediation; P0 remains administratively complete and indefinitely frozen. F2 does not modify P0 artefacts.

## 6. Required safety and implementation constraints

1. Keep `resourceAuthorizationGate()` returning no-store HTTP 503 until the complete F2 acceptance gate is met. Do not remove it as a preliminary convenience.
2. Do not infer legacy record ownership from the first registered user, filenames, contract parties, email text or possession. Unresolved records remain quarantined/denied under D-024.
3. Use synthetic fixtures and an isolated disposable database for F2 tests. Do not use customer or production data.
4. Do not generate/apply migrations or alter migration history until the PostgreSQL/SQLite inconsistency has a separately approved resolution and a migration plan is authorised.
5. Do not select PostgreSQL RLS as an assumed control. If proposed, prove runtime-role non-bypass, transaction-local tenant context and safe pooled-connection reset, including jobs and administrative paths.
6. No request may retrieve protected text, chunks or metadata before authorization succeeds.
7. Denial responses must not reveal whether another tenant's resource exists.
8. Do not add a broad global-admin bypass to ordinary request services.
9. Preserve existing authorized single-tenant upload, extraction, chat, citation, compare and research behaviour; regression evidence must use synthetic authorized fixtures.
10. No production configuration, provider credential, email delivery, PR merge/ready transition or deployment is authorised by this plan.

## 7. Required verification matrix

The following are minimum acceptance families. Every test must identify the principal, organisation, workspace, resource, action, expected decision, database side effect and any stream/provider side effect.

| ID | Acceptance requirement |
|---|---|
| F2-AUTH-01 | Missing, unverified, expired or revoked session is denied before protected data access. |
| F2-TEN-01 | A principal can resolve only an active organisation membership and that organisation's server-derived default workspace. |
| F2-TEN-02 | Client-supplied tenant/workspace IDs cannot switch context or expose another tenant; stale/suspended/revoked membership is denied. |
| F2-ROLE-01 | Owner, Admin, Member and Reviewer receive only their approved role capabilities; Admin does not inherit Owner-only powers. |
| F2-DOC-01 | Owner and eligible creator can read within approved scope; Member/Admin need exact resource grant; Reviewer needs exact assignment. |
| F2-DOC-02 | Document list, pagination, counts, metadata, text and chunks disclose only authorized resources. |
| F2-DOC-03 | Upload assigns tenant/workspace/creator from server context; caller-supplied ownership is ignored/rejected. |
| F2-DOC-04 | Read/update/delete operations enforce exact resource and action permissions before any side effect. |
| F2-REL-01 | Document/chunk/chat/message/citation parent-child relationships cannot be substituted across resources or tenants. |
| F2-CHAT-01 | Single-chat requests reject a chat belonging to a different document or authorization context before reading/writing or AI invocation. |
| F2-CHAT-02 | Multi-document chat authorizes every source and rejects mixed or unauthorized sets before prompt construction/provider calls. |
| F2-CHAT-03 | Stop-generation authorizes the message → chat → document chain; another user's message cannot be stopped or rewritten. |
| F2-CMP-01 | Comparison requires access to both documents and the approved common scope; one unauthorized source denies the operation. |
| F2-RES-01 | Research tools, chunks, citations and streamed outputs remain within the authorized source set. |
| F2-SHARE-01 | External collaborator can view only the exact active, recipient-bound ShareGrant document/action; no tenant discovery or implied membership. |
| F2-SHARE-02 | Document-read grant does not permit binary download/export, chat/message/citation/derived analysis, research or onward sharing. |
| F2-SHARE-03 | Expired, declined, revoked, wrong-recipient or wrong-resource grants deny; grant lifecycle mutations requiring A2 remain disabled until F3 assurance is available. |
| F2-LINEAGE-01 | Loss of access to any required source denies the complete dependent artifact and invalidates its cached/active representation within D-014 limits. |
| F2-CACHE-01 | No authorization decision remains valid beyond five seconds; revocation actively invalidates affected caches where supported. |
| F2-STREAM-01 | Streams/downloads revalidate at least every five seconds and terminate on detected expiry/revocation; global denial is within 30 seconds of successful revocation commit. |
| F2-AUDIT-01 | Required membership, grant and security-relevant allow/deny events are recorded without customer content or secrets; audit failure cannot silently turn a denied action into an allowed action. |
| F2-FAIL-01 | Any missing/ambiguous policy input or unavailable authorization service fails closed with no protected read, write, provider call or stream creation. |
| F2-REG-01 | Existing authorized single-tenant upload/extraction/chat/citation/compare/research workflows pass regression tests under the new server-derived context. |
| F2-REG-02 | Cross-tenant IDOR/guessed-ID tests cover list, read, create, update, delete, chat, stop, multi-document, compare, research, citation and storage paths. |

All tests must run with synthetic fixtures in an isolated environment. A test that only checks a UI state or mocked authorization result is insufficient evidence of database-boundary enforcement.

## 8. Proposed implementation sequence

1. **F2-0 — Read-only implementation preflight:** inspect current F1 branch/source and all data-access paths; map every protected entry point, cache, storage path, background task and current gate. Confirm F2-owned schema/query validation can run in disposable CI PostgreSQL without changing frozen P0 migration-history artefacts.
2. **F2-1 — Detailed domain and data-access design:** settle the open decisions in Section 10; produce the Prisma logical/relational design, tenant-scoped repository contracts, policy vocabulary and route matrix. No DDL yet.
3. **F2-2 — Isolated persistence and principal context:** only after separate database/migration approval, implement the minimum identity-to-organisation/default-workspace model and safe synthetic fixtures.
4. **F2-3 — Central policy and scoped data access:** implement policy evaluation, role/action catalogue, internal resource grants and deny-by-default repositories.
5. **F2-4 — Protected route integration:** migrate routes one coherent group at a time while the global 503 gate remains active; add route-level positive and negative tests.
6. **F2-5 — Derived lineage, external grant resolution and revocation:** enforce exact ShareGrant reads, D-023 lineage, D-014 cache/stream rules and minimum audit integration. Keep A2-dependent grant lifecycle actions disabled until F3.
7. **F2-6 — Acceptance and controlled gate removal:** run focused unit, integration, route, IDOR, concurrency, stream and authorized-workflow regressions; remove the 503 gate only when every F2 exit criterion is evidenced and explicitly accepted.

The sequence is proposed, not implementation authorisation.

## 9. F2 exit criteria

P1-F2 may be marked COMPLETE only when all of the following are evidenced and accepted:
1. Every protected entry point uses a trusted server-side principal and server-derived organisation/default-workspace context.
2. Every protected read and mutation is authorized for exact principal, tenant, workspace, resource and action at the data-access boundary.
3. All ten current API handlers and every additionally discovered server action/data path are covered by the route matrix and tests.
4. Cross-tenant/cross-workspace IDOR, guessed-ID, parent-substitution and mixed-source tests pass with no disclosure or side effects.
5. Owner/Admin/Member/Reviewer visibility follows RA-01–RA-03 exactly; no role-only blanket document access exists.
6. External ShareGrant access is exact, recipient-bound, time-limited, revocable and restricted to the approved in-app document-read envelope. A2-dependent grant lifecycle operations remain unavailable until the assurance prerequisite is met.
7. Derived resources enforce D-023 across every required source.
8. D-014 cache, stream and revocation acceptance is met for the supported test topology; unsupported workflows remain disabled.
9. Required minimum F2 audit events and privacy exclusions are verified.
10. Existing authorized workflows pass regression tests using synthetic data.
11. F2-owned schema and tenant-query behaviour is validated against a disposable CI PostgreSQL database using an isolated provisioning path that does not alter frozen P0 migration-history files or access shared/production databases.
12. The 503 gate is removed only as part of the accepted implementation, and every formerly gated route has positive and negative authorization evidence.
13. CI, focused local tests, type checks, scoped lint and production build pass on the final F2 source commit.
14. The progress tracker, roadmap and decision log record evidence, deferred items and explicit acceptance.

F2 completion is not P1 completion, production readiness, or authorization to deploy. P1-F3, P1-F4 and P1-F5 retain their planned sequence.

## 10. Decisions requiring resolution before implementation

The approved P1-A policies are normative. These are remaining implementation choices or sequencing clarifications; they must be resolved in the detailed F2 design and explicitly approved before coding:

1. **Tenant bootstrap and first Owner:** define who/what creates the first organisation and Owner membership, how invitation/acceptance is verified, and how ownerless or suspended-Owner recovery remains aligned with D-018. No self-assignable Owner path.
2. **Workspace persistence:** choose whether the approved derived default-workspace association is persisted or resolved through a trusted relation; prove both lifecycle and uniqueness semantics.
3. **Database isolation strategy:** decide tenant-scoped relational queries/constraints and whether PostgreSQL RLS is defence-in-depth. Do not assume RLS. Keep the legacy P0 migration lock/history unchanged; validate F2 schema changes only in disposable CI PostgreSQL without shared/production migrations.
4. **Resource-grant schema and precedence:** define unique keys, grant status transitions, action vocabulary, grantor authority, recipient eligibility, revoke ordering and database constraints while preserving RA-03 precedence.
5. **ShareGrant staging:** confirm F2's exact positive scope for existing active ShareGrant reads versus the F3-gated invitation/create/modify/revoke lifecycle. This draft proposes read enforcement in F2 and keeps all A2-dependent lifecycle mutations closed until F3.
6. **Assurance integration contract:** define the typed fail-closed A2/A3 decision interface and how F2 denies sensitive actions until F3 supplies accepted assurance evidence.
7. **Audit integration boundary:** define the minimal event contract/storage interface F2 must call and which full integrity, query, retention and export obligations remain in F3.
8. **Privilege-change session handling:** define session rotation/invalidation when organisation membership, role or resource authority changes, including tests across both F1 application instances.
9. **Legacy data disposition:** confirm that existing unowned records remain inaccessible/quarantined until D-024 evidence-based mapping and the separately approved migration plan exist. No automatic assignment is permitted.
10. **Supported streaming topology:** identify the topology F2 can test and how D-014's five-second revalidation and 30-second global denial are evidenced without implying multi-region acceptance that has not been run.

## 11. Approval and change boundary

**Scope disposition: APPROVED on 2026-12-07.** The product owner approved the bounded F2 scope and acceptance baseline. Approval is limited to scope and design progression; it does not approve the ten implementation choices or authorise code, dependency, schema/DDL, migration, database, provider, environment, production, deployment, PR merge or PR-ready changes.

The detailed design and decision recommendations are recorded in `P1_F2_TENANT_RESOURCE_AUTHORIZATION_DETAILED_DESIGN.md`. P1-F2 implementation is active. The approved recommendations are the working baseline. P0 database/migration reconciliation is excluded and remains indefinitely frozen; F2 must not modify P0 migration-history artefacts.

**Current disposition:** APPROVED SCOPE; P1-F2 IMPLEMENTATION ACTIVE; P0 ADMINISTRATIVELY COMPLETE / INDEFINITELY FROZEN. P1-F2 implementation is authorised within the approved scope and owner-directed P0 freeze. P0 work, P0 remediation, Vercel retries/settings changes, production access, deployment, PR merge or PR-ready transition remain unauthorised.

The scope approval is recorded in D-027. Record the ten detailed-design decisions separately before implementation. Any change to the approved RA-01–RA-07 role/visibility policy, D-014 revocation limits, D-023 lineage requirements or the F1/F2/F3 milestone boundary requires a separate explicit product-owner decision.

**Controlling references:**
- `VISION_BOARD.md`
- `MASTER_ROADMAP.md`
- `PROGRAMME_ROADMAP_STATUS.md`
- `PROGRESS_TRACKER.md`
- `P1_A_IDENTITY_TENANT_ACCESS_CONTROL_ARCHITECTURE.md`, especially Sections 4–11, 17.21, 17.23 and 17.24
- `P1_F1_CORE_IDENTITY_SESSION_IMPLEMENTATION_PLAN.md`, especially Section 24
- `DECISION_LOG.md`
