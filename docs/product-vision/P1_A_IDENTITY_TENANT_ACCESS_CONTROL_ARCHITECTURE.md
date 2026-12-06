# P1-A Design 1.0 — Identity, Tenant and Server-Side Access-Control Architecture

**Document status:** Consolidated Design 1.0 baseline — individual policy decisions including RA-01–RA-07 are approved; complete P1-A Design 1.0 approval remains pending D-020 closure or explicit acceptance of a bounded provider limitation.  
**Milestone:** P1-A — Enterprise identity and tenant security foundation  
**Prepared:** 2026-12-06  
**Authoritative application baseline:** `Pedurabo/ContractLens`, `main`, commit `9d1e4a5ff300920fcd28cf28b838cab795c88c8f`  
**Planning branch:** `product/enterprise-platform-vision`  
**Scope:** Architecture and acceptance criteria only. No source, dependency, schema, migration, database, identity-provider, environment, deployment or production changes are authorised by this document.

---

## 1. Purpose and decision requested

Define the target identity, organisation/tenant, membership, role and resource-authorization architecture that will underpin every ContractLens module.

This proposal addresses **CL-P0-R01 (Critical)**: the inspected application has no evidenced authenticated principal, user/organisation membership model or tenant-scoped ownership checks. Existing API handlers address documents, chats and messages by caller-supplied identifiers. The source review is not proof of live production exposure; hosting-side controls remain unknown.

**Decision requested:** approve the architecture direction and design constraints in Sections 3–12 so that a subsequent, separately authorised implementation plan can be prepared. Approval of this design must not be interpreted as permission to implement, migrate data or change production.

## 2. Source-backed current state

The authoritative `main` Prisma schema currently defines `Document`, `DocumentChunk`, `Chat`, `Message` and `Citation`. It contains no `User`, `Organization`, `Workspace`, `Membership`, `Role`, `Permission`, `AuditEvent` or `Entitlement` model.

The inspected route handlers demonstrate these current patterns:

- `GET/POST /api/documents`: lists all documents without a visible owner/tenant predicate; upload creates a document without an owner or tenant association.
- `GET/DELETE /api/documents/[id]`: fetches or deletes by document ID.
- `GET /api/documents/[id]/chats`: resolves a document and its latest chat by document ID.
- `POST /api/chat`: accepts documentId and optional chatId; loads/creates chat and messages without a visible authenticated principal or ownership check.
- `POST /api/chat/multi`: accepts multiple document identifiers; each selected document must eventually be checked against the same authorised tenant/workspace context.
- `POST /api/chat/stop`: stopping a generation must be authorised against the owning message, chat and document, not merely a message ID.
- `POST /api/compare`: both compared documents must be independently authorised and belong to an allowed common scope.
- `POST /api/research`: document retrieval, tool execution and streaming must remain inside the caller's authorised scope.

The architecture map and capability matrix also record no current user/tenant model or server-side RBAC policy service. These are source-review observations, not live penetration-test results.

## 3. Target architecture principles

1. **Authenticate before resolving protected resources.** Every protected API request obtains a verified server-side principal from a trusted session/token verifier.
2. **Tenant context is explicit and server-derived.** The server derives the active organisation/workspace from verified membership. It never trusts a client-supplied tenant ID as proof of access.
3. **Deny by default.** Missing, invalid, expired or ambiguous identity/context results in denial; there is no anonymous fallback for private contract data.
4. **Authorise every resource operation.** UI visibility, unguessable IDs, middleware-only checks and successful authentication are not substitutes for object-level authorisation.
5. **Scope queries at the data-access boundary.** Repository/service methods require an authorised context and include tenant/resource predicates in the database query. Avoid fetch-by-ID followed by an optional UI check.
6. **Check relationships, not only individual records.** Chat, message, citation, chunk and document relationships must be validated against the same authorised tenant/workspace boundary.
7. **Separate authentication from authorisation.** An identity provider proves who the principal is; ContractLens decides which organisation, workspace, action and resource the principal may access.
8. **Keep privileged operations narrow and auditable.** Platform support access, organisation administration, membership changes, exports and deletion require explicit permissions and audit events.
9. **Preserve evidence and existing workflows.** Security refactoring must retain document upload, extraction, Q&A, streaming, stop-generation, multi-document analysis, comparison, research, citations and navigation.
10. **Support governed external-counterparty access in the initial enterprise release.** External users are not automatically members of the inviting organisation; they receive only explicit, resource-scoped grants through verified invitations, with expiry, revocation and audit controls. Full negotiation and lifecycle collaboration remains a separate P3 workflow.

## 4. Proposed domain model

The following is a logical target model, not approved database DDL.

### 4.1 Identity

**User**
- Stable internal ID.
- Normalised, unique login identifier according to the selected identity provider's verified identity contract.
- Display name and profile metadata with defined privacy rules.
- Lifecycle state: active, suspended or deactivated.
- Created/updated timestamps.

The internal User ID must not be derived from mutable email or display name. External identity subject and issuer should be stored as a verified identity link, with uniqueness across issuer + subject. The provider-specific integration remains subject to D-020; the provider-neutral account-linking policy is approved in Section 24.

### 4.2 Organisation and workspace tenancy

**Organization**
- Stable tenant root ID.
- Legal/display name and lifecycle state.
- Tenant-level policy and configuration references.
- Created/updated timestamps.

**Workspace**
- Stable ID and owning Organization ID.
- Name, status and optional workspace-level policy configuration.
- Every workspace belongs to exactly one organisation.

An organisation is the security tenant boundary. A workspace is an administrative and collaboration partition inside that tenant; it is not a substitute for tenant isolation. The initial release may support one default workspace per organisation, but the data model and authorisation rules should not assume that every customer will remain single-workspace.

### 4.3 Membership and roles

**Membership**
- User ID + Organization ID, unique pair.
- Membership status: invited, active, suspended or revoked.
- Joined/created/updated timestamps and actor references.
- Optional default workspace selection; membership to a workspace is separately represented if workspace membership is required.

**WorkspaceMembership** (if adopted)
- User ID + Workspace ID, unique pair.
- Status and membership provenance.

**Role / Permission**
- Roles are assigned through an organisation or workspace membership, not globally to a user.
- Initial role templates should include Owner, Admin, Member and Read-only/Reviewer as candidate defaults.
- Permission keys should represent actions and resource families, not hard-coded UI pages.
- Custom roles and attribute-based constraints may be introduced only after the initial permission catalogue and customer requirements are validated.

Role names are proposed defaults, not final business semantics. The Owner role must have explicit transfer/recovery rules; no system should become permanently ownerless.

### 4.4 Resource ownership and tenancy

Every tenant-owned record must be traceable to an organisation and, where applicable, a workspace. At minimum this includes:
- Document and its chunks.
- Chat and messages.
- Citations and their source document relationship.
- Future files/object-storage records, background jobs, exports and generated reports.
- Audit events and usage records.

The preferred logical shape is:
- `Document.organizationId` required; `workspaceId` required where workspace partitioning applies; `createdByUserId` records provenance.
- `Chat.organizationId` and `workspaceId` consistent with its document.
- `Message` derives tenant scope through Chat; consider denormalised tenant keys only where they improve safe query enforcement and are protected by relational constraints.
- `DocumentChunk` derives scope through Document.
- `Citation` must prove that its Message's Chat and cited Document share the permitted tenant/scope, and that the document is part of the analysis context.
- Audit events carry tenant ID, actor ID (or explicit system actor), action, resource type/ID, timestamp, outcome and correlation metadata.

A later implementation design must decide which tenant keys are denormalised and which are derived, and enforce relationship consistency with database constraints where the selected provider supports them.

### 4.5 External counterparties and controlled sharing

External counterparties are included in the initial enterprise release, but they do **not** become members of the inviting organisation merely by accepting an invitation. The target model should include the following logical concepts (not approved DDL):

- **ExternalIdentity / GuestIdentity:** a verified external person identity linked to a stable internal principal; issuer + subject is preferred where federated identity is available. Email verification alone must not silently establish organisational membership.
- **ShareGrant:** an explicit grant from an authorised organisation member to a named external principal, scoped to one or more specifically identified documents and only the minimum permitted actions.
- **ShareInvitation:** a single-use or otherwise replay-resistant invitation with a cryptographically strong opaque token, stored safely (for example, as a hash), expiry, inviter, recipient binding, intended resources and status. Token delivery must not expose document contents.
- **ShareGrant lifecycle:** pending, active, expired, revoked or declined, with actor and timestamp provenance. Grant changes must invalidate or re-check active sessions and cached access decisions within a documented bound.

Initial-release external access is limited to explicitly shared documents and the minimum supporting view needed to review those documents. It does not grant organisation or workspace membership, tenant-wide search, document-library listing, access to unrelated chats, comparison across unshared documents, administrative functions, audit-log access or access to other tenant resources. Whether a shared document's existing analysis history is exposed must be separately permissioned; default is no access to pre-existing internal chats or messages.

The full counterparty negotiation workspace, redlining, workflow tasks, approval routing and lifecycle collaboration remain in P3. P1 provides the secure identity, invitation, resource-grant and audit substrate only.

## 5. Authentication and session boundary

The identity-provider choice is **not decided** by this proposal. Selection must compare managed OIDC-compatible providers and any existing Vercel/Next.js integration against:
- Verified issuer/subject handling and secure callback configuration.
- Session revocation and logout semantics.
- MFA and recovery options appropriate to enterprise users.
- Organisation invitation and account-linking support.
- Secure cookie/session handling for the Next.js App Router.
- Audit/event export and supportability.
- Data processing terms, region, pricing and operational ownership.
- Local development and automated-test ergonomics.

Required behaviour independent of provider:
- Validate issuer, audience, signature, expiry, nonce/state and allowed algorithms as applicable to the selected protocol.
- Use secure, HttpOnly, SameSite cookies for browser sessions where cookie sessions are selected; set Secure in deployed environments.
- Protect state-changing cookie-authenticated requests against CSRF using a documented strategy.
- Rotate session identifiers after authentication and privilege changes.
- Support server-side session invalidation and account suspension.
- Apply D-021's approved 12-hour absolute authenticated-session lifetime and one-hour inactivity timeout. A2/A3 step-up freshness is separately limited to 10/5 minutes; token refresh does not reset it.
- Never put provider secrets or privileged tokens in browser-visible code.
- Do not accept user ID, role, organisation ID or workspace ID from request JSON as an authenticated claim.

API handlers should call one shared server-only identity boundary (conceptually `requirePrincipal()`) and receive a typed principal containing internal user ID, verified identity issuer/subject and session metadata. A separate context resolver (conceptually `resolveTenantContext()`) selects and verifies the active organisation/workspace membership. The active context must be revalidated on each request or through a documented, bounded cache with revocation semantics.

## 6. Authorisation policy

Use **RBAC as the initial permission vocabulary**, supplemented by resource attributes and relationship checks (a practical RBAC + ABAC/ReBAC policy model).

A decision must consider:
- Principal is authenticated and active.
- Organisation membership is active.
- Workspace membership/access is valid when required.
- The requested action is granted by the assigned role/permission.
- The resource belongs to the resolved tenant and allowed workspace.
- Resource state permits the action.
- Any explicit sharing grant or delegation is valid, scoped and unexpired.

Candidate permission families:
- `documents:read`, `documents:create`, `documents:update`, `documents:delete`, `documents:export`.
- `chats:read`, `chats:create`, `chats:continue`, `messages:stop`.
- `analysis:compare`, `analysis:research`.
- `members:invite`, `members:read`, `members:update`, `members:revoke`.
- `workspaces:manage`, `organization:manage`, `roles:assign`.
- `audit:read`, `retention:manage`, `data:export`, `data:delete`.

D-025 approves the initial role/action matrix and route-level enforcement boundaries. The permission names above are logical policy vocabulary; implementation must map them to the approved role/action matrix and enforce them server-side in shared policy/service functions. A role check alone is insufficient where the resource belongs to another workspace or where a user has only been granted read access to a specific shared item.

### 6.1 Tenant isolation invariants

- A principal with no active membership cannot read or mutate tenant data.
- A principal in Tenant A cannot infer or retrieve Tenant B records by changing an ID.
- Cross-tenant joins, counts, search, comparison, multi-document selection and citation resolution are prohibited unless an explicit, reviewed sharing capability is later introduced.
- A multi-document request must validate every requested document before any content is loaded or provider call begins.
- Parent-child relations must be checked within the authorised tenant context.
- Background jobs execute under an explicit service identity and tenant context; no implicit global bypass.
- Administrative support access is separate from normal tenant roles, time-bounded, least-privileged and audited.

### 6.2 External sharing authorisation and lifecycle

- **Invitation authority is separate from grant authority.** An Owner may invite an external counterparty. An Admin may invite only after an Owner explicitly grants the separate external-invitation permission. Members and Reviewers cannot invite external counterparties by default. Invitation authority does not itself grant access to a document or permit creation, modification or revocation of a ShareGrant.
- **Invitation and identity verification:** an invitation must bind the intended recipient and inviting organisation, expire, resist replay and be accepted by an authenticated external principal whose identity matches the recipient binding. Forwarded, expired, revoked, replayed or recipient-mismatched invitations fail closed. External acceptance does not create organisation membership.
- **Grant creation:** an Owner may create an external document-sharing grant. An Admin may create one only with a separately granted external-share-creation permission. Members, Reviewers and External Collaborators cannot create grants by default. Each grant is bound to a verified recipient, one specifically identified document, permitted actions, grantor, creation time, expiry and status.
- **Grant modification:** an Owner may modify any external grant's permitted actions and expiry. An Admin may do so only with a separate Owner-granted external-share-modification permission and within its delegated scope. Members, Reviewers and External Collaborators cannot modify grants by default.
- **Grant revocation:** an Owner may revoke any external grant at any time. An Admin may revoke only with a separate Owner-granted external-share-revocation permission and within its delegated scope. Members, Reviewers and External Collaborators cannot revoke grants by default. Modification and revocation permissions are distinct from invitation and grant-creation permissions; each Admin delegation must be separately represented, explicit, revocable by an Owner and audited. An Admin cannot grant permissions to themselves or another Admin.
- **Grant lifecycle:** pending, active, expired, revoked or declined states must be unambiguous and carry actor/time provenance where applicable. Expiry must deny access automatically. Revoked, expired, declined or otherwise inactive grants must fail closed.
- **Invitation references a pre-authorised pending grant (D-013):** the authorised grantor creates a pending ShareGrant bound to the intended external recipient, one document, permitted actions and expiry before the invitation is issued. The invitation references that specific pending grant; it does not create or broaden the grant. No document access is available while the grant is pending. The grant becomes active only after the intended recipient completes authenticated acceptance, recipient identity matches the grant binding, and the grant and invitation remain valid and unrevoked. Acceptance activates only the exact pre-authorised document/action scope. A mismatch, expiry, revocation, cancellation or failed verification prevents activation and fails closed. Changes to the authorised scope require the normal grant-modification authority and must be auditable; acceptance cannot approve or expand a scope change.
- Authorisation must evaluate the grant on every protected request, or through a bounded cache with a documented revocation bound. Possession of a URL or document ID is never sufficient.
- External principals may access only explicitly granted resources and actions. No tenant-wide listing, search, counts, analytics, membership, workspace or audit access is inherited.
- External access to chats, messages, citations, exports, downloads and derived analysis is denied unless each capability is explicitly included in the grant and its data-disclosure implications are approved. Default access is the shared document's controlled viewer only.
- Multi-document Q&A, comparison and research must reject mixed internal/external scopes unless a later, explicit cross-party workflow authorises the exact resource set. Never broaden access because one document is shared.
- Revocation, expiry, recipient identity changes, organisation suspension and relevant membership suspension must prevent subsequent access. Relevant active sessions, cached decisions and outstanding view/download links must be invalidated or re-authorised within a defined, testable bound. Long-running streams must re-check grant validity at safe checkpoints and on subsequent requests. The approved revocation propagation targets are specified in Section 12.1 and are mandatory acceptance criteria for the initial enterprise release.
- Share links must not be publicly indexable, guessable, reusable after revocation or treated as bearer access without recipient verification.
- External access must be isolated from internal tenant membership and must not reveal the existence or metadata of unshared records.

## 7. API enforcement map

| Current endpoint | Required target enforcement |
|---|---|
| `GET /api/documents` | Require principal + active tenant/workspace; list only records in scope; apply read permission. |
| `POST /api/documents` | Require principal + create permission; persist tenant/workspace and creator from server context; enforce upload policy. |
| `GET /api/documents/[id]` | Resolve document through tenant-scoped query; require read permission; never fetch globally by ID. |
| `DELETE /api/documents/[id]` | Tenant-scoped lookup + delete permission; apply retention/legal-hold policy and audit before/after outcome. |
| `GET /api/documents/[id]/chats` | Authorise document and chat within same scope; return only permitted history and citations. |
| `POST /api/chat` | Authorise document, optional chat and every associated message; ensure chat belongs to the authorised document and tenant before creating or streaming. |
| `POST /api/chat/multi` | Validate every document and workspace scope before retrieval; reject mixed-tenant or unauthorised selections. |
| `POST /api/chat/stop` | Resolve message → chat → document under caller scope; require stop permission and ensure caller can stop that active generation. |
| `POST /api/compare` | Authorise both documents; require permitted common scope; prevent side-channel disclosure via error differences. |
| `POST /api/research` | Authorise document before retrieval; constrain every tool to that document and tenant; authorise stream lifecycle and cancellation. |

The final implementation inventory must be reconciled against the complete route tree before coding; this table covers the routes observed in the current architecture map and source inspection.

## 8. Data-access and service architecture

- Introduce a server-only request context containing principal, organisation, workspace and correlation ID.
- Require that context in tenant-owned repositories/services. Do not expose unscoped convenience methods to route handlers.
- Prefer query shapes that combine resource ID and tenant predicates in the same database operation.
- For nested resources, scope through authorised parent relations or include explicit tenant predicates plus relational consistency checks.
- Do not rely on middleware alone: route handlers, server actions, background workers and future integrations must share the same service-level policy.
- Keep direct Prisma access to tenant-owned tables behind repositories/domain services once implementation begins.
- Consider PostgreSQL Row-Level Security as defence in depth only after Prisma connection pooling, transaction-local context, background jobs, migrations and test isolation are designed and verified. RLS is not a substitute for application authorisation.
- No global “superuser” path should be reachable from ordinary request context.

## 9. Audit, privacy and lifecycle requirements

Security-relevant events should include successful and denied access to sensitive resources, document upload/read/delete/export, membership and role changes, invitation lifecycle, external share creation/acceptance/access/expiry/revocation, recipient verification failures, session revocation, organisation/workspace administration, privileged support access and retention/deletion actions.

Audit records should be append-oriented and access-controlled. Record actor, tenant, action, target, timestamp, outcome, request/correlation ID and relevant reason/metadata; do not log contract contents, credentials, session tokens or unnecessary personal data.

The design must distinguish:
- User account deactivation from organisation membership revocation.
- Workspace removal from organisation deletion.
- Soft deletion/retention hold from irreversible purge.
- User-requested export from administrator export.
- Audit retention from contract/document retention.

Audit-event retention and integrity are governed by approved D-022 defaults and controls. Those audit periods do not automatically apply to customer contract content, extracted text, chats, citations, derived analysis or exports. Customer-content classification, retention, legal holds, data-subject requests, export formats and deletion SLAs remain separate open policy requirements requiring product, privacy/legal and customer validation. Do not invent or reuse audit retention periods for customer content.

## 10. Migration and rollout constraints

**No migration is authorised.** The P0 risk register records a PostgreSQL runtime/schema versus SQLite migration-lock/initial-migration mismatch (CL-P0-R02), and deployed database/history remain unknown. This blocks a safe schema rollout plan.

Before implementation:
1. Complete the read-only P0 database/provider/migration-history investigation.
2. Confirm the actual production schema and current data shape without exposing contract contents.
3. Decide identity provider and account/tenant provisioning model.
4. Define a backwards-compatible tenant bootstrap strategy for existing documents, chats, messages and citations.
5. Define ownership mapping for every legacy record. If ownership cannot be established, quarantine or restrict it through an explicitly approved recovery process; never assign all existing records to the first user by assumption.
6. Design migration ordering, constraints, indexes, backfill validation, rollback and recovery.
7. Test on an isolated copy with representative synthetic data before any production migration.
8. Obtain separate explicit approval for migrations and production rollout.

Do not make tenant IDs nullable indefinitely as a convenience. Any transitional nullable state must have a documented access-denial rule, reconciliation owner and removal criterion.

## 11. Security and acceptance criteria

P1-A is ready for implementation planning only when the design is approved and the following requirements and acceptance criteria are specified.

**Checklist semantics:** a checked item means the policy, architecture requirement or acceptance criterion is specified/approved in the design. It does **not** mean implementation exists, a test has run, or a control has passed. Implementation and test execution remain NOT STARTED and NOT AUTHORISED.

### Authentication
- [ ] Final identity provider and protocol selected with documented rationale (D-020 remains OPEN).
- [x] Provider-neutral server-side session/token verification, trusted issuer/client binding, expiry, revocation, CSRF and secure-cookie controls specified; exact provider-specific validation and staging proof remain outstanding.
- [x] Invitation, membership suspension, recovery, logout and account-linking policy specified and approved; provider-specific identity integration remains subject to D-020.
- [x] No client-controlled identity, role, organisation or workspace claims accepted.

### Tenant and membership
- [x] Organisation and workspace semantics approved (D-007).
- [x] Membership lifecycle states and Owner-recovery rules specified (D-018 and D-025).
- [x] Tenant-owned entities and parent/child relationships mapped to organisation/workspace scope in the logical model and route policy.
- [x] Evidence-first, reversible legacy-record ownership and quarantine policy approved (D-024); actual production mapping/backfill remains dependent on P0-R02 schema/history evidence and separate implementation approval.

### Authorisation
- [x] Permission catalogue and initial role/action matrix approved (D-025).
- [x] Resource-level read/write/delete/export rules mapped to all ten inspected API handlers (D-025).
- [x] Cross-tenant and cross-workspace access denied by default.
- [x] Multi-document, citation, streaming and stop-generation relationship checks specified (D-023/D-025).
- [x] Background jobs and privileged support access require explicit service/principal identities and policies (D-017/D-025).

### Audit and privacy
- [x] Audit event catalogue, append-only integrity requirements and approved audit-retention defaults specified (D-022).
- [ ] Data classification and customer contract/document-content retention, deletion, legal-hold and export policy remain to be completed separately; D-022's audit retention schedule does not automatically apply to customer content.
- [x] General and audit logging exclusions prohibit document contents, credentials, OTPs, secrets and session tokens.

### External-counterparty access
- [x] External identity is distinct from organisation membership and cannot self-assign tenant membership.
- [x] Invitation recipient binding, expiry, replay resistance, acceptance and revocation are specified (D-013).
- [x] Share grants are resource- and action-scoped, least-privileged and auditable (D-010–D-014).
- [x] External users cannot enumerate or infer unshared tenant resources.
- [x] Chats, messages, citations, exports, downloads and derived analysis are denied unless explicitly authorised (D-023).
- [x] Revocation and expiry are enforced as normative design requirements for active sessions and long-running operations.
- [x] Approved revocation target: all access paths deny within 30 seconds of successful revocation commit; new requests deny on the next authoritative check; cached authorisation decisions have a maximum 5-second lifetime and are actively invalidated where available; streams and active downloads revalidate at least every 5 seconds and terminate when revocation is detected; outstanding links resolve current server-side grant state and cannot bypass revocation (D-014).
- [x] Cross-tenant negative-test cases cover guessed IDs, forwarded invitations, expired/revoked grants, unshared documents and mixed-scope requests.

### Verification plan — specified, not executed
- [x] Unit tests for policy decisions and role matrices specified.
- [x] Integration tests for every protected endpoint specified.
- [x] Cross-tenant negative tests for read, write, delete, compare, multi-document, research, citation and stop-generation paths specified.
- [x] IDOR tests using valid IDs from another tenant specified.
- [x] Suspended/revoked membership and expired-session tests specified.
- [x] Concurrency tests for membership revocation during long-running streams specified.
- [x] Revocation propagation tests record the successful revocation-commit timestamp and verify denial across fresh requests, pre-existing sessions, each cache node/region, outstanding view/download links and in-flight downloads/streams within the approved 30-second maximum.
- [x] Cache tests prove no authorisation decision survives more than 5 seconds after its creation and verify active invalidation where supported.
- [x] Stream/download tests prove revalidation occurs at least every 5 seconds and that access terminates promptly after revocation is detected.
- [x] Expiry tests verify the same fail-closed behaviour without requiring a manual revocation event.
- [x] Regression tests proving existing authorised single-tenant workflows still work specified.
- [x] Test fixtures use synthetic documents and isolated databases specified.

P1-A is not complete merely when a schema or login screen exists. Completion requires the approved design, separately authorised implementation, server-side enforcement, repeatable cross-tenant regression evidence and verified preservation of existing workflows.

## 12. Remaining open decisions and external dependencies

The approved decisions below supersede the earlier draft questions. The remaining design decisions and dependencies are:

1. **D-020 — final identity-provider selection:** WorkOS AuthKit remains the conditional preferred candidate for evaluation and Auth0 the fallback under D-019. Neither is selected. Final selection remains dependent on A1/A2/A3 and SSO assurance proof, exact token/session validation, residency and contractual commitments, recovery/backup obligations, exact-stack compatibility, support/SLA and like-for-like commercial evidence.
2. **Account linking — APPROVED:** the provider-neutral policy is approved in Section 24. Never auto-link by email, domain or display name; require an authenticated existing account, fresh A2, authentication of the new identity, issuer+subject uniqueness, audit and notification. Conflicts and unavailable-identity recovery follow D-018. Exact provider integration remains a D-020 gate.
3. **Data classification and customer-content lifecycle — APPROVED:** Section 25 is approved. Exact retention periods, processor-specific guarantees, region, export/deletion SLAs and backup-expiry details remain legal/vendor/implementation inputs, not unapproved policy.
4. **P0-R02 production schema/history dependency:** D-024's evidence-first ownership and quarantine policy is approved. Actual legacy-record ownership mapping, relationship reconciliation and any backfill design cannot be completed until the frozen P0 database/schema/history evidence work resumes and authoritative production schema/history is established. No production database access or migration is authorised by P1-A.

### Resolved and approved decisions

- **D-007:** one default workspace per organisation for initial release; preserve organisation-to-many-workspaces design for later.
- **D-015–D-017:** internal-sharing, tenant audit access/export and privileged platform-support boundaries approved.
- **D-018:** sole-Owner account recovery and ownership-continuity policy approved.
- **D-019:** WorkOS AuthKit preferred for continued due diligence; Auth0 fallback; this is not final provider selection.
- **D-021:** A1/A2/A3 MFA assurance policy, freshness windows, session limits, invalidation and SSO fail-closed requirements approved.
- **D-022:** audit-event catalogue, integrity model, access boundaries and audit-retention defaults approved.
- **D-023:** resource lineage and derived-analysis access policy approved.
- **D-024:** legacy-record ownership, tenant/workspace mapping and reconciliation policy approved.
- **D-025:** initial role/action matrix and route-level enforcement boundaries approved.

### 12.1 Initial recommended baseline — historical; superseded where later approved decisions exist

The original baseline below remains useful as rationale and architecture context. Where it conflicts with D-007, D-015–D-019 or D-021–D-025, the later approved decision is normative. D-020 and the two internal policy gaps above remain open.

### Approved sole-Owner recovery policy — D-018

- Every organisation must retain at least one active Owner. A second Owner is encouraged for continuity but is not mandatory.
- Normal recovery follows the selected identity provider's documented account-recovery process and must restore the same verified identity. It must not create a different identity that automatically inherits ownership.
- Exceptional recovery is available only when normal identity-provider recovery has failed or is unavailable and the claimant's organisational authority is independently verified against an authoritative organisational source. Email possession, contract contents, filenames, usage history or uncorroborated statements are insufficient alone.
- Require a documented case and evidence record, two-person review by authorised recovery personnel, a recorded decision and an audit trail. Where available, notify previously registered organisational contact channels and allow a **48-hour notification and challenge period** before ownership transfer.
- An emergency deviation from the 48-hour period requires a separately governed and approved procedure, documented urgency, two-person approval, notification as soon as legally and operationally permissible and mandatory post-event review. It cannot become a routine bypass.
- Establish the recovered Owner as a new verified identity through a controlled ownership-recovery action; preserve organisation resources/history; revoke obsolete sessions and recovery credentials; and record reviewers, evidence references, outcome, timestamps and affected organisation.
- Recovery does not grant platform support access to contract contents. D-017 remains separate: no standing support access, silent impersonation or authorisation bypass.
- If organisational authority cannot be independently established, deny recovery and preserve the organisation's data. Never infer ownership from document contents, filenames or usage history.
- Operational evidence standards, acceptable authoritative sources, recovery operator roles, emergency procedure and applicable legal/contractual requirements must be documented before this policy is operationalised.

#### Approved initial permission boundaries

| Capability | Owner | Admin | Member | Reviewer | External collaborator |
|---|---|---|---|---|---|
| Organisation security and ownership settings | Full | Limited; no ownership transfer or final-owner removal | None | None | None |
| Invite/manage internal members | Full | Yes, except Owner transfer | No | No | No |
| Create/manage workspaces | Full | Yes, within organisation policy | No | No | No |
| Work with documents | All authorised tenant/workspace resources | All authorised tenant/workspace resources | Permitted workspace resources; may share within own workspace with already-authorised colleagues | Read/review only where granted; no sharing authority | Only specifically shared documents and granted actions; no onward sharing |
| Q&A, comparison and research | Subject to resource scope | Subject to resource scope | Subject to resource scope | Read/review scope only; no write or broad discovery | Denied by default; separately granted only if a future explicit scope permits it |
| Invite external counterparties | Yes | Only after an Owner explicitly grants the separate permission | No | No | No |
| Create external document-sharing grants | Yes | Only after an Owner explicitly grants a separate external-share-creation permission | No | No | No |
| Modify existing external document-sharing grants (permitted actions/expiry) | Yes, any grant in the organisation | Only after an Owner explicitly grants a separate external-share-modification permission; within the delegated scope | No | No | No |
| Revoke external document-sharing grants | Yes, any grant in the organisation | Only after an Owner explicitly grants a separate external-share-revocation permission; within the delegated scope | No | No | No |
| Read organisation audit log | Yes, all tenant audit events | Only with separate, explicit Owner delegation of `audit:read`, limited to defined event categories/time range as policy permits | No | No | No |
| Export audit log | Yes, subject to audit-export policy and audit trail | No by default; no Admin delegation in initial release | No | No | No |
| Platform privileged support access | No automatic support access; Owner can approve scoped support access under the support-access policy | No automatic support access; cannot approve support access on behalf of the Owner | No | No | No |

### Approved internal-sharing, audit and privileged-support boundaries — 2026-12-06

The following user-approved rules make the initial permission matrix operationally testable. They clarify D-009 and add the audit-access and privileged-support decisions recorded as D-015 through D-017. These are approved product/architecture requirements only; they do not authorise implementation.

**Internal sharing**
- An Owner may grant or remove internal document access for verified members of the same organisation, within the organisation's workspace policy. An Owner cannot use sharing to cross the organisation boundary.
- An Admin may grant or remove internal document access only within the organisation and workspace scope assigned by organisation policy. Admin authority does not include membership creation unless separately permitted, ownership transfer, external sharing by implication, or policy changes beyond delegated authority.
- A Member may share a document only with colleagues who already possess access to that document in the same workspace. This may notify or link existing authorised colleagues; it must not create a new permission, membership or workspace entitlement.
- A Reviewer and External Collaborator cannot onward-share or grant access.
- Every access-grant change by an Owner or Admin must be authorised, resource-scoped and audited. A recipient must independently satisfy organisation membership, workspace and resource policy; a share action cannot override those checks.

**Audit-log access**
- The Owner has organisation-wide read access to the tenant's security and administrative audit events.
- An Admin has no audit access by default. An Owner may separately delegate `audit:read`; the delegation must define scope, be time-bounded or periodically reviewed, revocable by an Owner and audited. It cannot be self-granted or delegated onward by the Admin.
- Members, Reviewers and External Collaborators have no audit-log access by default.
- Audit export is a separate permission from audit reading. For the initial release, reserve audit export to the Owner; do not include it in Admin's `audit:read` delegation.
- Audit queries and exports must themselves generate audit events. Tenant audit views must not expose other tenants' events or platform-internal secrets.

**Privileged platform support**
- Platform support is a separate platform-controlled principal and permission domain, never an organisation role or implicit extension of Owner/Admin.
- No standing tenant access, silent impersonation, shared support accounts or unrestricted support browsing is permitted.
- Support access must be just-in-time, tied to a verified support ticket, documented purpose, named operator, exact tenant and minimum necessary resources, with automatic expiry after at most **60 minutes**. Renewal requires fresh approval and a new audit event.
- Default support access is limited to operational metadata and diagnostics that exclude contract contents, credentials, tokens and unnecessary personal data.
- Access to document contents or other customer-confidential material requires explicit, recorded approval from an authorised organisation Owner for the named ticket, operator, resources and purpose. It is read-only by default and does not include download, export, modification, deletion, sharing, membership administration or policy changes.
- Support access must be approved by a second authorised platform staff member. The support operator cannot approve their own access. The customer's Owner approval and the platform's dual-control approval are separate requirements.
- Exceptional access without prior customer approval is prohibited except where a separately approved legal or active-security-incident procedure requires it. Such access requires two-person platform approval, a documented necessity and scope, prompt Owner notification when legally and operationally permissible, and mandatory post-event review. This exception must not become a routine support path.
- Every request, approval, denial, access start/stop, resource touched, expiry, renewal and exceptional use must be tamper-evidently audited. Revocation or expiry must terminate support access and invalidate its sessions within the approved access-revocation control framework.
- Support personnel must not act as the customer, change customer permissions, or use support access to bypass normal tenant authorisation. Any required customer action must be performed by an authorised customer principal.

The agreed internal-sharing baseline is that Members may share documents only with colleagues who are already authorised to access them within the same workspace. A Member cannot use sharing to grant access outside that workspace, bypass the recipient's existing authorisation, or elevate the Member's own rights. Owners and Admins may manage internal sharing within organisation policy; Reviewers and External Collaborators have no onward-sharing authority by default. The agreed external document-sharing baseline is that an Owner may create a document-level external share grant, and an Admin may do so only after an Owner explicitly grants a separate external-share-creation permission. This permission is distinct from external-counterparty invitation authority and must be independently recorded, revocable by an Owner and audited. Each grant must identify a verified recipient, a specific document and explicitly permitted actions; expiry should be supported and applied according to the approved policy. A grant exposes only the specified document and actions: chats, messages, citations, other documents, downloads, exports and derived analysis remain denied unless separately authorised. Admin delegation does not permit self-elevation or unilateral expansion of an existing grant's scope. Owners retain ultimate authority to revoke external access. Owners may modify any external grant's permitted actions and expiry. An Admin may modify an existing grant's permitted actions and expiry only after an Owner explicitly grants a separate external-share-modification permission, and only within that delegation. This permission is distinct from invitation and grant-creation permissions; it must be separately represented, revocable by an Owner and audited. Every modification must preserve recipient verification, document scope and least privilege; it cannot silently broaden access to other resources or actions. Owners retain ultimate authority to revoke external access. Owners may revoke any external grant at any time. An Admin may revoke external grants only after an Owner explicitly grants a separate external-share-revocation permission, and only within that delegation. This permission is distinct from invitation, grant-creation and grant-modification permissions; it must be separately represented, revocable by an Owner and audited. Members, Reviewers and External Collaborators cannot revoke external grants by default. Revocation must invalidate access promptly, including relevant active sessions, cached access and outstanding download/view links where technically applicable; revocation outcomes must be auditable. Owners retain unconditional authority to revoke any external grant. The final matrix must distinguish read, create, update, delete, export, share, manage-membership and manage-policy permissions, and must be validated against every route and resource family before implementation. Invitation authority, grant creation, grant modification and grant revocation are separate capabilities; none implies another.

#### Dependencies that prevent final closure today

- Identity-provider selection requires a documented vendor comparison and confirmation of data-processing, regional and operational requirements.
- Audit retention and owner-recovery evidence require legal/operational policy decisions; no retention period or support override is assumed here.
- Legacy ownership cannot be finalised until P0-R02 production schema/history and actual record provenance are established.
- The permission matrix must be reconciled with the full route/service inventory and the product's intended internal collaboration workflow.

The remaining identity-provider, owner-recovery, audit-event/retention and legacy-record decisions require product/operational input before implementation details are frozen. The approved permission boundaries must still be validated against every route and resource family.

## 13. P0 dependencies and explicit non-goals

P1-A design can proceed while P0 evidence work continues. It does not close or waive:
- CL-P0-R01: source-level identity/ownership gap (design is not implementation).
- CL-P0-R02: PostgreSQL/SQLite migration mismatch and unknown deployed schema/history.
- CL-P0-R08: missing repository-visible CI/test assurance and release gates.
- CL-P0-R09: backup/restore and operational resilience gaps.
- CL-P0-R10: dependency exposure and unresolved deployment-specific runtime/alert evidence.
- CL-P0-R11/R12: provider/secret governance and logging/auditability gaps.

This milestone does **not** include:
- Implementing login, sessions, roles, tenants, external invitations, share grants or access-control middleware.
- Selecting or connecting an identity provider.
- Editing Prisma schema or migration files.
- Running database commands, migrations, backfills or production queries.
- Changing Vercel, GitHub, environment variables, secrets or deployment settings.
- Introducing dependencies, storage services or paid plans.
- Deploying any application functionality.

---

## 14. Review outcome

**Review status:** P1-A Design 1.0 baseline consolidated; complete-design approval remains pending D-020 provider selection/evidence closure or explicit product-owner acceptance of a documented bounded provider limitation.  
**Approved design decisions:** D-007, D-015–D-018 and D-021–D-025 are approved product/security policies. D-019 records a conditional candidate preference only. D-020 remains OPEN.  
**Remaining P1-A design gate:** D-020 provider selection and mandatory provider evidence. P0-R02 legacy mapping is a separate implementation dependency, not an unapproved P1-A policy.  
**External dependency:** D-024's ownership/quarantine policy is approved, but actual legacy-record mapping/backfill depends on authoritative P0-R02 production schema/history evidence.  
**Route/acceptance review:** ten inspected API handlers across eight route files have a route-level enforcement and negative-test mapping in D-025. The acceptance plan is specified; no implementation or test execution is claimed.  
**Implementation status:** NOT STARTED and NOT AUTHORISED.  
**P0 status:** temporarily FROZEN by user direction until the agreed Vercel 30-hour waiting period expires.

**Next bounded task:** continue the D-020 evidence closure sequence within existing authorisations. Vendor outreach and staging tests remain unauthorised; do not select/connect/procure a provider or implement until separately approved. Do not resume P0 while its freeze remains in effect.

## 15. Read-only route and service permission-boundary validation — 2026-12-06

### Evidence scope

This review inspected the complete Git tree at authoritative application `main` commit `9d1e4a5ff300920fcd28cf28b838cab795c88c8f` (52 tracked files; recursive tree response not truncated), including all eight `app/api` route files, the Prisma schema and initial migration, Prisma client setup, relevant client pages and `package.json`. The route inventory below is source evidence at that commit, not a live-production penetration test. Hosting-side controls and any controls outside the inspected repository remain unknown.

### Route inventory and required P1 enforcement

| API handler | Current source behaviour | Required P1 principal/resource enforcement |
|---|---|---|
| `GET /api/documents` | Lists all document metadata with no request-derived principal or tenant predicate visible | Authenticate; derive tenant and membership server-side; list only documents in authorised tenant/workspace scope |
| `POST /api/documents` | Uploads and creates a Document record without an owner/tenant binding | Authenticate and authorise document creation before processing; bind immutable tenant/workspace/creator provenance at creation; audit upload and outcome |
| `GET /api/documents/[id]` | Reads a document and all chunks by caller-supplied ID; returns extracted text | Authorise document read before returning text/chunks; enforce tenant/workspace and any external grant scope in the data query |
| `DELETE /api/documents/[id]` | Finds and deletes a document by ID; cascade removes related records | Require explicit document-delete permission; verify tenant/workspace and legal-hold/retention constraints; audit actor, target and outcome |
| `GET /api/documents/[id]/chats` | Reads the latest chat, its messages and verified citations for a document ID | Authorise the document and every returned chat/message/citation; do not infer access to chats or derived analysis from document-only external grant |
| `POST /api/chat` | Reads document by `documentId`; if supplied, reads `chatId` independently and does not visibly verify that the chat belongs to that document | Require document Q&A permission; verify supplied chat belongs to the same authorised tenant/document context; enforce message creation and citation-source permissions |
| `POST /api/chat/multi` | Reads all supplied document IDs; creates a chat anchored to the first document; generated citations may refer to each selected source document | Require compare/research permission on every input document; represent all input-document relationships for the derived analysis; re-evaluate access to every source when reading the analysis or citations |
| `POST /api/chat/stop` | Reads and updates an assistant message using caller-supplied `messageId`, including client-supplied accumulated content | Authenticate; verify authority over the parent chat and its tenant/resource; permit stopping only the caller's authorised active generation; do not accept an untrusted replacement as authoritative final content |
| `POST /api/compare` | Reads two documents by independent IDs and returns verified comparison quotations | Require comparison permission on both documents in the same authorised tenant context; prevent cross-tenant comparison; treat result as derived content subject to both source policies |
| `POST /api/research` | Reads a document and chunks by `documentId`; streams research output and verified quotation offsets | Require research/read permission on the source document; apply stream-time revocation checks; treat answer and citations as derived content subject to source policy |

The inventory contains ten API handlers across eight route files. No authentication/session resolution, verified principal, tenant/workspace context, role/permission check, share-grant lookup or audit-event write is visible in these handlers. The inspected repository tree contains no `middleware` or `proxy` file, and `package.json` declares no authentication SDK. This is a confirmed source-level absence in the inspected commit; it does **not** establish whether an external hosting layer applies additional controls in production.

### Data-model and relationship findings

- The Prisma schema defines only `Document`, `DocumentChunk`, `Chat`, `Message` and `Citation`. It has no `User`, `Organization`, `Workspace`, `Membership`, `Role`, `Permission`, `ShareGrant` or `AuditEvent` model.
- No tenant, workspace, owner, creator or membership foreign key is present on the document/chat/message records. Current primary-key lookups therefore have no repository-level tenant scope to apply.
- `Chat` belongs to one `Document`, while `Citation` independently references both a `Message` and a `Document`. Multi-document chat deliberately anchors the chat to its first document while storing citations against other selected documents. P1 must model the complete source-document set for a multi-document analysis and enforce access to every source; a single `Chat.documentId` is insufficient as the only provenance/authorisation boundary.
- The single-document chat route accepts `documentId` and `chatId` separately and does not visibly validate their relationship. The stop route accepts a message ID and does not visibly resolve/authorise its parent chat. Both require explicit parent-child relationship checks in the service/data-access layer.
- Document detail returns extracted contract text and chunks; chat history returns messages and verified citations. These are protected content reads, not harmless metadata.
- The research route returns citations in its stream response; unlike the chat routes, the inspected research route does not persist those citations through `prisma.citation.create`. P1 must nevertheless govern the resulting answer and source references as derived content.
- No audit-log API or audit-event persistence model is present in the inspected schema/routes. No platform-support principal or support-access workflow is present either; D-016 and D-017 are target requirements, not existing functionality.

### Permission implications for the approved role boundaries

1. **Owner/Admin/Member/Reviewer:** apply organisation membership and workspace membership checks to every document, chat, message, citation and derived-analysis operation. Admin authority remains bounded by delegated policy; it does not bypass tenant isolation.
2. **Member internal sharing (D-015):** sharing may notify/link only a colleague already authorised for that exact document in that workspace. It must not create a grant or cause any API to resolve a resource for a newly unauthorised recipient.
3. **Reviewer:** read/review only where explicitly authorised; no upload, delete, message generation, share-grant change, audit access or onward sharing unless a separately approved capability says otherwise.
4. **External Collaborator (D-006, D-010–D-014):** resolve the exact active grant on every protected request. A document-only grant must not expose chat history, messages, citations, comparison, multi-document analysis, research outputs, downloads or exports by implication. Those derived-resource actions require separately authorised scope. The grant's recipient identity, document, permitted action and expiry must be checked server-side.
5. **Audit (D-016):** audit reads and exports require their distinct permissions; every query/export is itself audited. No current route provides this capability.
6. **Platform support (D-017):** support principal and ticket-bound approval must be independent of customer roles. No current route provides this capability. The approved 60-minute maximum, dual approval, Owner approval for confidential content, read-only default and revocation controls must be enforced by a separate privileged-access service.

### Revocation and streaming implications

The chat, multi-chat and research handlers stream output. The chat routes poll a message's `stopped` flag during generation, but this is a user stop mechanism, not a check of identity, membership or share-grant revocation. The inspected research stream has no visible request-time or stream-time grant revalidation. No handler visibly enforces D-014's maximum 5-second authorisation-decision lifetime, 5-second in-flight stream revalidation or 30-second global revocation bound. These are implementation gaps to close and test before external sharing is released; this review does not claim a deployed breach or authorise implementation.

### Route-specific acceptance tests required before implementation approval

- Unauthenticated requests to every protected handler fail closed.
- A principal from tenant A cannot list, read, upload into, delete, chat about, stop generation for, compare, research or retrieve citations for tenant B resources by substituting IDs.
- Workspace boundary checks hold for every route, including Member share-to-already-authorised-colleague and Admin delegated scope.
- A supplied `chatId` must belong to the requested document and same authorised tenant/workspace; a supplied `messageId` must resolve to a message in a chat the principal may control.
- Multi-document analysis requires access to every source document; stored and streamed derived content records every source relationship; revoking access to any source applies the approved derived-content policy.
- External document-only grants cannot retrieve chat history, messages, citations or derived analysis; separately granted actions are tested independently.
- Expired/revoked grants deny new requests and terminate streams/downloads within D-014 limits across existing sessions and instances.
- Owner/Admin audit visibility and export are tested independently; Member/Reviewer/External Collaborator denials are tested.
- Support access cannot be obtained through customer routes; ticket, operator, tenant, resource, dual approval, Owner approval, 60-minute expiry and audit trail are independently tested.
- Existing upload, extraction, chat, citation, multi-document, compare and research workflows continue to pass regression tests under authenticated tenant scope.

### Review disposition

- **Route inventory:** completed for all eight API route files / ten handlers at the stated `main` commit.
- **Source-level identity/tenant enforcement:** not evidenced in the inspected route handlers or schema; hosting-side enforcement remains unknown.
- **Approved role boundaries:** translated into route-specific enforcement and test requirements; implementation does not exist and is not authorised.
- **P1-A:** remains a draft; this review is evidence input, not design completion or approval.
- **P0:** remains in progress. CL-P0-R01 and CL-P0-R02 remain open; CL-P0-R10 remains OPEN / High priority.
- **Change boundary:** read-only source inspection only. No application source, dependencies, schema, migrations, database, environment, deployment or production settings were changed.



## 16. Identity-provider candidate direction and due-diligence conditions — 2026-12-06

### Approved candidate preference — D-019

WorkOS AuthKit is the preferred candidate for the next due-diligence stage; Auth0 remains the fallback. This is a candidate preference only. No provider has been selected, connected or approved for implementation.

The preference is based on documented AuthKit support for Next.js, organisation invitations/membership lifecycle, MFA and session listing/revocation. WorkOS documents that deactivating an organisation membership revokes active sessions, and exposes APIs to list and revoke individual user sessions. These provider capabilities are useful inputs, not substitutes for ContractLens's own application session, tenant and resource-authorisation controls.

### Mandatory due-diligence findings and caveats

- **MFA evidence:** Hosted AuthKit MFA does not add built-in `amr`, `acr` or a session-bound MFA-completion claim to its access token/session object. An environment-level MFA requirement is not proof to ContractLens that a particular session completed a particular factor, especially for SSO and existing/refreshed sessions. If a protected ContractLens action requires session-bound MFA evidence, the design must capture and bind a successful backend-verifiable challenge to the validated user, session ID, organisation and factor, with expiry and invalidation. This must be resolved before provider selection.
- **Token validation:** AuthKit tokens do not include `aud` by default. The integration must follow the provider's documented client binding and exact expected issuer validation, or deliberately configure an audience claim and validate it. Expected issuer configuration must be trusted and pre-established; never bootstrap trust from an unverified token.
- **Session architecture:** Continue to prefer an opaque browser session identifier in a Secure, HttpOnly, SameSite cookie, with authoritative server-side session state. Provider access/refresh tokens and secrets must not be exposed to browser JavaScript. Provider logout/revocation must be coordinated with local session invalidation. ContractLens must independently enforce the approved five-second authorisation-cache maximum and 30-second global external-share revocation bound.
- **Next.js compatibility:** WorkOS documents its Next.js SDK integration using `proxy.ts` on Next.js 16. Validate compatibility with the current app routing, Vercel deployment and caching before any implementation proposal.
- **Invitation separation:** WorkOS organisation invitation acceptance must not itself create ContractLens membership unless the application's own verified invitation rules permit it; it must never activate an external ShareGrant. D-013 remains controlling for external counterparties.
- **Recovery:** D-018 remains the governing sole-Owner recovery policy. Provider recovery must restore the same verified identity and cannot transfer organisation ownership to a different identity.
- **Commercial/legal/operational due diligence:** Obtain authoritative confirmation of data-processing terms, processing and backup regions, MFA assurance, recovery, support, service commitments, pricing and applicable enterprise terms before selection.

### Comparative fallback

Auth0 remains the fallback candidate. Its Next.js SDK documents custom server-side session storage, which can support an opaque-cookie/server-side-session design. Its separate Auth0 tenant session and Next.js application session require explicit synchronization and revocation analysis. No vendor-specific implementation decision is made here.

### Provider-neutral architecture retained

The application remains responsible for stable internal User IDs, verified `issuer + subject` identity links, application session lifecycle, organisation/workspace membership, role and resource authorisation, ShareGrant lifecycle, audit records and account-recovery governance. Provider organisation IDs, email addresses and provider role claims are not authoritative substitutes for ContractLens tenant records.

**Status:** Candidate preference approved; provider selection OPEN; due diligence IN PROGRESS; implementation NOT STARTED and NOT AUTHORISED. P1-A remains a draft pending all remaining decisions and full design approval. P0 remains in progress.


## 17. Identity-provider due-diligence assessment — 2026-12-06

The D-020 assessment records WorkOS AuthKit as the preferred candidate to continue evaluating, with Auth0 as fallback. **Provider selection remains OPEN.** The recommendation is conditional, not an approval to connect or implement either provider.

### 17.1 MFA assurance and session evidence

WorkOS Hosted AuthKit supports TOTP and passkey verification, but does not expose a built-in `amr`, `acr` or session-bound MFA-completion field. Its environment-wide Required MFA setting does not apply to SSO sessions generally; organisation-specific policy depends on the organisation's own connection. Existing sessions and refreshes do not establish fresh MFA evidence. For any ContractLens action requiring session-bound MFA, a backend-controlled challenge and short-lived verification record is required unless a tested, trusted SSO assurance assertion is explicitly accepted. Bind evidence to environment, internal user, validated provider `sid`, organisation and factor; expire it and invalidate it on session termination or factor reset. Do not treat `auth_time`, `iat`, enrolled-factor presence or session timestamps as MFA proof.

Auth0 provides a stronger documented starting point: its MFA guidance describes checking `amr` for `mfa` in the ID token after successful MFA, and Actions can add namespaced custom claims to ID/access tokens. Before relying on it, prove the selected factor/SSO/step-up paths, token type, session binding and refresh behaviour. APIs must not treat an ID token as an API access token; any access-token evidence must be intentionally issued and validated.

### 17.2 Token validation

For WorkOS, validate the JWT signature, allowed algorithms and expiry, use the exact expected issuer from trusted discovery/configuration, and bind the token to the intended application using `client_id` because `aud` is absent by default. Alternatively configure an explicit audience claim and validate it. Never derive the expected issuer from an unverified token.

For either provider, maintain environment-specific issuer/client configuration, strict token-type separation and server-side principal resolution. Provider organisation/role claims do not replace ContractLens tenant/workspace membership and resource authorisation.

### 17.3 Next.js 16 and Vercel compatibility

Both WorkOS AuthKit Next.js SDK and Auth0 Next.js SDK v4 document Next.js 16 `proxy.ts` integration. WorkOS provides composable proxy/header helpers and authenticated-request cache controls; Auth0 provides server-side session access and proxy interception. This is framework-level compatibility evidence only. Before selection, test the exact ContractLens Next.js 16.3.6 and Vercel deployment shape, including API routes, streaming, Server Actions, preview domains, static assets, cookie forwarding, CDN/cache isolation and error paths.

### 17.4 Revocation and D-014

WorkOS exposes list/revoke-session APIs and documents that a revoked session is rejected on its next API request. Auth0 exposes refresh-token revocation, which invalidates access tokens under the grant but does not itself clear the local app session cookie. Neither provider API alone proves D-014 compliance for already-running ContractLens requests, application-local sessions, caches or streams.

ContractLens must retain authoritative server-side session state and enforce: maximum five-second authorisation cache lifetime; in-flight stream/download revalidation at least every five seconds; and global denial within 30 seconds of successful revocation commit. A staged, multi-instance test must prove the complete path, including provider event/webhook handling where used.

### 17.5 Data processing, support, availability and cost

WorkOS's published security review identifies AWS us-east-1 for customer data and us-west-2 for replicated backups. Its DPA addresses international transfers, subprocessors, security safeguards, incident notice and deletion, with backup/archive deletion under its retention schedule. Its public pricing lists AuthKit free up to one million monthly active users, then $2,500 per additional million per month; enterprise SSO and Directory Sync are connection-priced, with additional custom-domain and log-stream/retention charges. Standard support is email/in-dashboard; higher plans advertise guaranteed response SLAs, and Enterprise advertises 24x7x365 response SLAs. The annual-credit offer advertises a 99.99% uptime SLA.

Auth0 provides public-cloud regional tenancy and private-cloud regional deployment options; public-cloud subregion placement is not customer-selectable. Its public pricing advertises 99.99% SLA and enterprise support at Enterprise tier, with custom pricing. Lower-tier feature limits and B2B/MFA/connection costs must be included in a like-for-like quote.

These public statements are not substitutes for contract review. Before selection, obtain the exact applicable DPA, subprocessor list, SOC 2 report, primary/backup/DR regions, retention/deletion terms, incident notice, uptime SLA, support response commitments, exclusions and a quote modelled against expected MAU, SSO connections, domains, audit/log volume and required support. US-only WorkOS data/backup location is a material constraint where customer contracts require non-US residency.

### 17.6 Recovery and D-018

WorkOS Hosted AuthKit supports password reset and email verification; administrators can reset MFA enrollment. Auth0 documents recovery codes, administrator MFA reset and support-assisted reset. These provider recovery mechanisms restore identity-provider access; neither determines who has legal/organisational authority to control a ContractLens tenant. D-018 remains controlling: restore the same verified identity through normal recovery, and keep exceptional sole-Owner recovery as an independently evidenced, two-person, audited ContractLens process.

### 17.7 Conditional recommendation and remaining gate

Continue to prefer WorkOS for evaluation, subject to an approved and tested backend-controlled MFA evidence design and acceptance of its published US primary/backup region posture. If session-bound MFA evidence cannot be delivered acceptably with Hosted AuthKit, or if customer residency requirements cannot be met, reopen the comparison with Auth0 as the leading alternative. Auth0's `amr`/Actions approach is promising but still requires end-to-end validation.

**Selection gate:** (1) agree the required MFA assurance model, including SSO; (2) accept the provider's data/backup regions and contractual DPA; (3) review written pricing/support/SLA; (4) pass exact Next.js 16.3.6/Vercel and token-validation tests; and (5) demonstrate D-014 revocation across local sessions, caches, streams and instances.

**Status:** D-020 assessment recorded; WorkOS remains preferred candidate; Auth0 remains fallback; provider selection OPEN; P1-A remains draft; implementation NOT STARTED and NOT AUTHORISED.

## 18. Approved MFA assurance policy — D-021

**Approval date:** 2026-12-06  
**Status:** Approved product/security policy; implementation NOT STARTED and NOT AUTHORISED

### 18.1 Assurance tiers

ContractLens defines three application policy tiers. They are not NIST AAL designations or certifications.

| Tier | Use | Requirement |
|---|---|---|
| A1 — Standard authenticated session | Routine access by Owners, Admins, Members, Reviewers and External Collaborators | MFA completed; application session, tenant membership and resource permissions independently validated |
| A2 — Sensitive-action step-up | Sharing, exports, membership/security changes and other sensitive operations | Fresh MFA verification bound to the current session and organisation, normally within the preceding 10 minutes |
| A3 — Privileged-action step-up | Ownership/security recovery, MFA resets, high-impact authority changes and platform-support access | Fresh phishing-resistant verification where supported, normally within the preceding 5 minutes, plus all applicable approval controls |

### 18.2 Accepted factors and evidence

- Require MFA for human ContractLens accounts.
- Prefer passkeys using a correctly validated WebAuthn ceremony with user verification. Server verification must cover the challenge, origin, relying-party ID, signature and user-verification result.
- Permit TOTP as an alternative for standard MFA and step-up when phishing-resistant authentication is unavailable.
- Owners, Admins and platform-support personnel should enrol at least one phishing-resistant authenticator. A fallback factor must not silently downgrade a required phishing-resistant check.
- Factor enrolment alone does not prove factor use in the current authentication event.
- Email verification, remembered browsers, auth_time, iat, factor-enrolment state and provider session timestamps are not sufficient MFA evidence by themselves.

### 18.3 Actions requiring step-up

**A2 — sensitive actions**
- Creating, modifying or revoking an external ShareGrant.
- Adding/removing organisation members or changing delegated permissions.
- Bulk download, export or other high-volume extraction of organisation data.
- Deleting documents or other material organisation resources.
- Reading/exporting audit records where elevated assurance is required.
- Changing organisation security, retention or access settings.

**A3 — privileged actions**
- Transferring or recovering organisation ownership.
- Resetting/removing another user's MFA factors.
- Changing Owner/Admin authority or other high-impact security controls.
- Performing exceptional account-recovery actions.
- Initiating platform-support access or accessing customer-confidential content through that support process.

MFA does not replace Owner approval, delegated authority, two-person review, or the D-017 ticket-bound support controls.

### 18.4 SSO and federated assurance

SSO success alone is not proof of MFA. Accept upstream assurance only when the assertion comes from the specifically configured trusted identity-provider connection and its signature, issuer, audience/recipient and validity are verified. The authentication context/method must have documented semantics, be sufficiently recent for the action, and be bound to the same ContractLens user, session and organisation.

For A2/A3, require fresh verifiable assurance. If the upstream provider cannot supply trustworthy usable evidence, deny the protected action until an acceptable step-up mechanism is completed. Do not infer MFA from an organisation-wide policy or from SSO session existence.

**Provider-selection consequence:** WorkOS Hosted AuthKit's documented SSO and session-bound MFA evidence limitations remain a material selection gate. The integration must prove that every required SSO path can meet this policy. If not, reassess Auth0 or another provider. WorkOS remains preferred for evaluation only; provider selection is OPEN.

### 18.5 Session-bound verification records

After successful server-side verification, create a short-lived application-controlled evidence record containing:
- Internal ContractLens user ID.
- Validated provider issuer and subject.
- Validated provider session ID.
- Environment and organisation.
- Verified factor and assurance tier.
- Challenge identifier and verification timestamp.
- Permitted action class and, where applicable, resource binding.
- Expiry and invalidation status.

The record must be server-created, bound to the authenticated session and organisation, protected against replay/client alteration, and rejected if missing, expired, mismatched or invalidated. High-impact challenges must be single-use and bound to the intended operation and relevant parameters. Never store submitted OTP values as verification evidence.

### 18.6 Session and freshness limits

| Control | Approved policy value |
|---|---:|
| Absolute authenticated session lifetime | 12 hours |
| Inactivity timeout | 1 hour |
| A2 step-up freshness | 10 minutes |
| A3 step-up freshness | 5 minutes |

Refreshing a provider token must not reset authentication or step-up freshness. These are ContractLens application policy values, not NIST AAL labels.

### 18.7 Invalidation and recovery

Invalidate outstanding step-up evidence when:
- The application session ends or is revoked.
- The provider session is revoked or replaced.
- An MFA factor is reset, removed or reported compromised.
- Account recovery or identity-link changes occur.
- Organisation membership or relevant authority is suspended or materially changed.
- A security incident requires session invalidation.

MFA reset is itself an A3-controlled action. D-018 remains authoritative for sole-Owner recovery: normal recovery restores the same verified identity; exceptional recovery requires independently verified organisational authority, two-person review, audit and the approved notification/challenge controls. Provider recovery does not grant organisational ownership or support access.

### 18.8 Relationship to existing decisions

- **D-014:** retain the maximum five-second authorisation-cache lifetime, at-least-every-five-second in-flight stream/download revalidation and global denial within 30 seconds after successful revocation commit.
- **D-016:** audit-read and audit-export permissions remain distinct.
- **D-017:** retain named operator, ticket-bound scope, two-person platform approval, Owner approval for confidential content, read-only default and maximum 60-minute support grant.
- **D-018:** sole-Owner recovery remains an independently governed ContractLens process.

MFA verification does not grant tenant membership, document permissions, ShareGrant scope or platform-support authority.

### 18.9 Audit and fail-closed behaviour

Audit successful/failed MFA challenges, step-up requests, factor changes/resets, recovery events, SSO assurance decisions and privileged-action outcomes. Record actor, organisation, session reference, assurance method, action, result, timestamp and approval references. Do not record OTP values, authenticator secrets or unnecessary authentication payloads.

Deny the protected action when evidence is absent, invalid, stale or ambiguous. Never silently downgrade assurance.

### 18.10 Approval and implementation boundary

D-021 records explicit user approval of this policy on 2026-12-06. This is a product/security design approval only. It does not approve an identity provider, procurement, vendor account/connection, paid plan, source/dependency changes, schema/migrations, secrets/environment changes, deployment, production access or implementation.

P1-A remains a draft pending its other architecture decisions and full design approval. P0 remains in progress. WorkOS remains the preferred candidate for continued evaluation and Auth0 the fallback; provider selection remains OPEN.

## 19. Audit-event catalogue, integrity and retention — approved D-022 policy

**Date:** 2026-12-06  
**Status:** Approved product/security policy (2026-12-06); implementation NOT STARTED and NOT AUTHORISED

### 19.1 Objectives and boundaries

The audit ledger is the authoritative, attributable record of security, identity, authorisation, tenant-administration and privileged-support actions. It is distinct from application logs, traces, metrics, debugging output and analytics. Those operational systems may help diagnose service behaviour but cannot replace the audit ledger.

The ledger must support tenant accountability, investigation, access review, export under D-016, privileged-support oversight under D-017, sole-Owner recovery under D-018, and the MFA/step-up requirements in D-021. It must not become a channel for exposing contract contents, credentials, tokens or other tenants' information.

### 19.2 Event catalogue

The following is the minimum proposed event catalogue. Each event records the attempt and outcome where relevant; denied and failed security-sensitive actions are not silently discarded.

| Event family | Minimum event types |
|---|---|
| Identity and authentication | authentication succeeded/failed; identity linked/unlinked; SSO assertion accepted/rejected; session created/revoked/expired; logout; recovery started/completed/denied |
| MFA and step-up (D-021) | challenge initiated/succeeded/failed/expired; A2/A3 step-up requested/granted/denied; factor enrolled/removed/reset/reported compromised; assurance evidence invalidated |
| Authorisation | sensitive-action allow/deny; resource access denied; permission evaluation failure; policy/delegation decision; repeated denial/security anomaly |
| Tenant and workspace administration | organisation/workspace created or settings changed; membership invited/accepted/rejected/suspended/removed; role assigned/changed/removed; delegation granted/changed/revoked/expired |
| Documents and derived workflows | document uploaded/processed/failed/deleted; authorised download/export; chat, comparison or research operation created/stopped/completed/failed where it creates or exposes protected derived content; source-resource access denial |
| Internal and external sharing | internal access grant created/changed/revoked; external invitation created/accepted/rejected/expired/revoked; ShareGrant created/changed/revoked/expired; recipient verification outcome |
| Audit access | audit query/view requested and completed/denied; filters and time range applied; export requested/approved/generated/downloaded/failed/denied; export expiry/deletion |
| Platform support (D-017) | support case/access requested; platform second-person approval/denial; Owner approval/denial; access started/stopped; resource touched; access expired/revoked; renewal; exceptional access; post-event review completed |
| Ownership and account recovery (D-018) | recovery case opened; evidence reference added/withdrawn; reviewers assigned; notification/challenge sent/responded; decision approved/denied; ownership recovery completed; obsolete sessions/credentials revoked |
| Security and governance configuration | security policy or permission configuration changed; retention policy changed; legal hold placed/released; audit/export permission delegated/revoked; integrity verification run/failed; signing/integrity key rotated; deletion/retention execution completed/failed |

Events should be emitted for material state transitions and sensitive access decisions, not for every internal function call. For long-running streams/downloads and sensitive derived workflows, record initiation, relevant access/revalidation denial or termination, and completion/failure with correlation to the source resources. Do not duplicate entire application traces in the audit ledger.

### 19.3 Required event envelope

Every ledger record must contain, where applicable:

| Field | Requirement |
|---|---|
| Event ID | Globally unique, immutable identifier |
| Schema version | Versioned event type and envelope schema |
| Event time | occurred_at and recorded_at in UTC; preserve clock-source/uncertainty metadata where material |
| Tenant scope | Stable organisation ID; workspace ID where applicable; platform-global events explicitly marked |
| Actor | Principal type and stable internal ID; distinguish human, service and platform-support principals |
| Effective actor | Only for separately governed delegation; identify both initiating and acting principal |
| Action | Stable event type/action code and outcome (success, denied, failed, expired, cancelled) |
| Target | Resource type and stable resource ID; avoid embedding document content or personal data |
| Reason | Allow-listed reason/result code and minimal explanatory metadata |
| Correlation | Request, trace and workflow correlation IDs; do not use them as authorisation credentials |
| Session/authentication | Internal application session reference; assurance tier and verified method when relevant; never raw tokens/cookies |
| Approval | Approval IDs, approver principal references, support ticket/case reference and approval timestamps where applicable |
| Change summary | Allow-listed before/after metadata for material changes, redacted and bounded; never a full object dump |
| Client context | Purpose-limited source network/client metadata subject to privacy and access controls |
| Integrity | Tenant sequence, previous-record digest, current-record digest and checkpoint/signature reference |

Fields that do not apply to a given event may be null; the event type must still enforce its required field set. IDs must be stable and non-recycled. Timestamps must not be accepted from an untrusted client as authoritative event time.

### 19.4 Integrity, immutability and availability

- Use an append-only logical ledger. Application roles must not update or delete committed audit events.
- Corrections are represented by a new event referencing the original event and explaining the correction; preserve the original record.
- Use canonical serialization and cryptographic hash chaining with a monotonically ordered sequence per tenant (and a separately defined platform stream). Periodically create signed checkpoints so a verifier can detect truncation, reordering, alteration or deletion.
- Protect integrity-signing keys separately from ordinary application credentials; restrict signing, verification and rotation privileges; retain old verification material for the full record-retention period.
- Separate audit-writer, tenant-reader, exporter, platform-investigator and integrity-verifier permissions. No single tenant operator or application role may silently rewrite history or self-authorise export.
- Record and alert on sequence gaps, hash/checkpoint mismatches, unexpected deletion attempts, clock anomalies and failed integrity checks.
- Replicas and backups must preserve integrity metadata and follow the approved retention/deletion schedule. Backup expiry and restore verification must be specified before implementation.

The exact database, object-storage, WORM or managed-ledger technology, key-management service and partitioning strategy are intentionally undecided. Hash chaining and signed checkpoints are design requirements to evaluate, not a claim that a selected technology already provides them.

### 19.5 Access, query and export controls

D-016 remains authoritative:
- Owner: read all tenant security and administrative audit events.
- Admin: no default access. An Owner may delegate audit:read with explicit event/time/resource scope, expiry or review date, revocation and audit. No onward delegation or self-grant.
- Member, Reviewer and External Collaborator: no default audit access.
- Export: Owner-only in the initial release, separate from read access. Admin audit:read never implies export.

Every audit query/view and export attempt must itself generate an audit event. Record the requesting principal, tenant, event categories, filters/time range, outcome, result count and export artifact reference. Do not recursively include the newly generated query event in its own result snapshot; define a deterministic snapshot boundary and record its watermark. Tenant views and exports must exclude other tenants and platform-internal secrets. Platform support is a separate principal domain governed by D-017 and does not gain tenant audit access by implication.

### 19.6 Approved default retention schedule

The user approved the following ContractLens default retention schedule on 2026-12-06. These periods are product-policy defaults, not representations of statutory minima or maxima. Before implementation and customer rollout, legal/privacy and customer-contract review must identify any applicable requirement that supersedes a default; any deviation must be documented, scoped, approved and auditable.

| Record class | Proposed retention | Start point |
|---|---:|---|
| Tenant administrative, access-control, sharing, resource-governance and audit-access/export events | 7 years | Event time |
| Authentication, MFA, session and security-decision events | 2 years | Event time |
| Platform-support and ownership-recovery events | 7 years | Case closure or event time, whichever is later |
| Operational diagnostics/telemetry outside the authoritative audit ledger | 90 days | Record time |

Where applicable legal/regulatory obligations, customer contracts, limitation periods, data residency or privacy requirements demand a different period, use a formally approved, documented category-specific policy. No operator may silently shorten a mandatory period or retain personal data longer without an approved purpose.

Legal holds must suspend scheduled deletion only for the scoped records and documented matter. The final policy must also define tenant termination, export-artifact expiry, backup expiry, deletion verification, exceptions and evidence of completed deletion. Expired records must not remain indefinitely in replicas, indexes or backups beyond the explicitly approved backup-expiry process.

### 19.7 Write ordering and failure behaviour

For security-critical state changes—role/delegation changes, ShareGrant changes, MFA factor resets, ownership-recovery decisions, support approvals/access, and retention/legal-hold changes—the state change and its audit event must commit atomically or through a proven transactional-outbox design. The application must not report success until durable audit capture is assured. If required audit capture cannot be secured, fail closed for the protected change.

Audit query/export actions must produce their own durable audit records. Export generation must record a stable snapshot watermark, record count, requester, scope, approval and artifact reference. Export artifacts must be access-controlled and expire according to the approved policy.

### 19.8 Data minimisation and privacy

Never place passwords, OTP values, authenticator seeds, private keys, access/refresh tokens, session cookies, document contents, full prompts/responses or unnecessary personal data in audit records. Prefer stable resource references, allow-listed change summaries and reason codes. Source IP and user-agent collection must be purpose-limited, restricted to authorised investigators, disclosed as required and covered by retention/privacy review. Do not copy full request bodies, model context or stack traces into the audit ledger.

### 19.9 Approval status and exclusions

The user explicitly approved this catalogue, integrity model, access boundaries and default retention schedule on 2026-12-06. D-016 access boundaries remain approved and controlling; D-022 does not alter them. Legal/privacy/customer-contract review remains a pre-implementation and customer-rollout control for identifying overriding obligations and documenting any approved deviations.

No source code, schema, migration, database, storage service, dependency, key, environment, provider, deployment or production resource is selected or changed. Implementation remains unauthorised.


## 20. Resource lineage and derived-analysis access policy (D-023)

### 20.1 Core rule and lineage

A derived artifact must never become an alternate access path to a source resource. Access to a complete derived artifact requires current authorisation to its parent artifact and every required source resource, plus permission for the requested operation. Effective access is the intersection of those permissions; derived artifacts never grant broader access than their sources.

Every derived artifact must retain stable, explicit provenance to its parent context and all substantively used sources. This applies to multi-document chat answers, comparison outputs, research results and tool outputs, citations, exports, reports and generated artifacts. Document chunks link to their parent document; messages link to their chat and analysis context; citations link to the message, source document and verified passage. Mentioning an identifier in generated text is not lineage. Source membership and relationship integrity require server-side validation.

### 20.2 Workflow-specific enforcement

- **Multi-document chat:** independently authorise every selected source; all sources must belong to a permitted common organisation/workspace context. Preserve the source set used for each resulting answer.
- **Comparison:** independently authorise both documents. Access to only one side is insufficient to reveal the complete comparison or its evidence.
- **Research:** preserve lineage for every execution and tool invocation. Subsequent rounds remain within the authorised source scope; inaccessible or failed lookups must not be represented as proof that a clause or fact does not exist.
- **Citations:** opening a citation or source highlight performs fresh authorisation. A previously generated quotation is not continuing permission to view its source; restricted surrounding content must not be exposed.

### 20.3 Revocation and fail-closed behaviour

If any required source becomes inaccessible, deny access to the complete dependent artifact by default. Partial redaction or recomputation is not permitted without a separately approved and verified design. Re-evaluate affected chats, messages, comparisons, research outputs, citations, caches, exports and active streams after source permission, membership, suspension, deletion or ShareGrant changes. Previously generated content in memory or history is not exempt.

Preserve D-014: authorisation caches no longer than five seconds; in-flight streams/downloads revalidate at least every five seconds; global denial within 30 seconds after successful revocation commit. A derived artifact, cache or stream must not bypass these bounds.

### 20.4 Sharing derived artifacts

Source ShareGrants do not automatically authorise derived-artifact sharing. Derived artifacts are private to their authorised tenant/workspace by default. Sharing requires a separate scoped grant identifying recipient, artifact, permitted actions and expiry, plus current access to every required source. Revocation of the derived-artifact grant independently removes recipient access. No membership, unrelated chat/document/citation, comparison, research or administrative permission is implied.

### 20.5 Deletion, exports and temporary artifacts

Source deletion triggers dependency evaluation. Export creation requires current authorisation to the artifact and all relevant sources. Download artifacts/links must be scoped, access-controlled, short-lived and revocable where supported. Previously downloaded copies cannot reliably be recalled; this limitation must be disclosed in the export workflow. Caches, temporary research data and generated exports must not become alternate access paths. Audit retention preserves appropriate event references without retaining unnecessary source content.

### 20.6 Audit and acceptance criteria

Apply D-022 to record analysis creation/access, source selection, comparison/research execution, tool invocations, citation access/source-opening attempts, derived-artifact sharing/revocation, source-driven denial/invalidation, export creation/download/expiry, background cancellation/invalidation and lineage/scope changes. Capture stable resource references and outcomes; do not copy contract contents, full prompts/responses, credentials or tokens into the audit ledger.

Acceptance criteria:
- **RL-01:** No cross-tenant source enters an analysis.
- **RL-02:** Every multi-document source is independently authorised.
- **RL-03:** Comparison requires access to both documents.
- **RL-04:** Research execution remains within authorised scope.
- **RL-05:** Citations revalidate access when opened.
- **RL-06:** Source revocation invalidates dependent artifacts.
- **RL-07:** Caches and active streams cannot bypass revocation.
- **RL-08:** Derived-artifact sharing requires explicit permission.
- **RL-09:** Exports cannot outlive the authorised access window.
- **RL-10:** Security-relevant lineage and access decisions are auditable.

### 20.7 Approval and exclusions

The user explicitly approved D-023 and this Section 20 policy on 2026-12-06. D-006–D-014, D-016–D-018 and D-021–D-022 remain independently controlling. Design approval only: no source, schema/migration, database, storage, dependency, provider, key, environment, deployment, production change or implementation is authorised. P1-A remains a draft pending its remaining architecture decisions and full design approval.


## 21. Legacy-record ownership, tenant/workspace mapping and reconciliation

### 21.1 Purpose and decision

Existing records predate the target verified-principal and tenant model. They must not become tenant-accessible merely because a migration assigns an organisation identifier. This section defines design policy for establishing ownership and reconciling existing Documents, DocumentChunks, Chats, Messages and Citations. It does not authorise schema changes, migrations or data modification.

The user approved this policy and D-024 on 2026-12-06. The policy is evidence-first, deny-by-default and preserves original record identity and provenance.

### 21.2 Evidence classifications

- **E1 — Verified:** authoritative, independently verified account and organisation ownership evidence. Eligible for controlled mapping.
- **E2 — Corroborated:** multiple consistent records independently reviewed against an authoritative source. Eligible only after authorised approval.
- **E3 — Indicative:** filenames, email text, timestamps, document contents and usage patterns. Investigation only; never sufficient ownership proof.
- **E4 — Unknown/conflicting:** missing, ambiguous or contradictory evidence. Quarantine and deny customer access pending resolution.

Possession of a document, knowledge of its contents, an email address appearing in a record, or a contract's named parties do not independently prove identity, organisational authority or ownership. Unsupported user assertions are insufficient. Evidence must be minimised and handled without unnecessary disclosure of confidential contract contents.

### 21.3 Resource mapping and inheritance

- **Documents:** map each accessible document to one verified organisation and authorised ownership context. Preserve original identifier and metadata. Do not infer ownership from contract parties.
- **DocumentChunks:** inherit only the verified tenant/ownership context of the parent document. Chunks cannot be independently reassigned. Orphan chunks are quarantined.
- **Chats:** inherit only verified parent-document context. A chat cannot be independently moved to another organisation. Chats whose parent document is unresolved remain inaccessible.
- **Messages:** inherit the verified chat context. Preserve available authorship and timestamps; message text is not identity evidence.
- **Citations:** independently validate message-to-chat and citation-to-document relationships and prove that the source document belongs to the authorised analysis source set. A citation's two existing foreign-key relationships alone do not establish this lineage.

No child record may independently establish ownership or override its parent context. Where a record has multiple relevant source parents, every required source and common authorised context must be validated consistently with D-023.

### 21.4 Quarantine and conflict handling

Unowned, ambiguous, conflicting, orphaned or inconsistent records and dependent records are quarantined and denied customer access. Quarantine preserves original records and evidence; it is not destructive deletion. Conflicting claims require investigation and authorised review. No automatic repair, reassignment, ownership inference or partial exposure is permitted. Any future partial recovery/redaction/recomputation requires a separately approved and verified design consistent with D-023.

### 21.5 Reconciliation governance

1. Read-only inventory of records, relationships, timestamps, statuses, identifiers and orphan references.
2. Collect independently verifiable ownership and organisation evidence, minimising confidential-content exposure.
3. Classify evidence E1–E4 and record conflicts and unresolved items.
4. Prepare a record-to-organisation/workspace mapping proposal with evidence references and classification.
5. Obtain independent authorised review and approval, with exceptions documented.
6. Under separate authorisation, conduct a non-mutating dry run and validate expected mappings and exceptions.
7. Execute any production migration only after separate explicit authorisation and approved recovery plan.

A future migration design must preserve original IDs, timestamps and provenance; check referential integrity; detect duplicates, orphans and conflicts; be idempotent; reconcile source/destination counts and checksums; audit mapping decisions and exceptions; and define backups, recovery, monitoring and rollback criteria. No record becomes accessible solely because a migration assigned it a tenant identifier.

### 21.6 Acceptance criteria

- **LM-01:** Every accessible legacy document has verified tenant ownership.
- **LM-02:** Ownership is never inferred solely from filenames, content or email possession.
- **LM-03:** Chunks inherit only verified parent-document context.
- **LM-04:** Chats inherit only verified parent-document context.
- **LM-05:** Messages inherit their verified chat context.
- **LM-06:** Citations pass independent relationship and source-scope validation.
- **LM-07:** Orphaned and conflicting records are quarantined.
- **LM-08:** Original identifiers, timestamps and provenance are preserved.
- **LM-09:** Mapping decisions have reviewable evidence and audit history.
- **LM-10:** Migration reconciliation and rollback can be independently verified.
- **LM-11:** No record becomes tenant-accessible before ownership approval.
- **LM-12:** D-023 lineage and D-014 revocation requirements remain enforced.

### 21.7 Approval and exclusions

D-024 is approved policy. It complements D-023 and does not relax D-006–D-014, D-016–D-018 or D-021–D-023. Approval is design-only: no source, schema, migration, database, data, storage, dependency, provider, key, environment, deployment, production or account changes are authorised. P1-A remains a draft pending remaining architecture decisions and full design approval; P0 remains in progress.


## 22. Approved initial role/action matrix and route-level enforcement — D-025

**Approval date:** 2026-12-06  
**Status:** Approved product/security policy; implementation NOT STARTED and NOT AUTHORISED.

The user approved the proposed initial enterprise role/action matrix and all five RM-01–RM-05 rules. This section is normative design policy for the initial enterprise release. It does not authorise implementation.

### 22.1 Permission model

Every operation requires a verified principal, active organisation membership (except separately governed external access), correct workspace context, resource-level authorisation and an explicit operation permission. Role membership is a permission bundle, never a tenant-isolation or object-authorisation bypass. Apply retention/legal-hold, audit, D-021 assurance, D-014 revocation and D-023 source-lineage controls independently.

### 22.2 Approved initial role/action matrix

| Capability | Owner | Admin | Member | Reviewer | External Collaborator |
|---|---|---|---|---|---|
| Read authorised documents | Yes | Yes | Permitted workspace | Explicit review assignment | Exact active grant only |
| Create/upload documents | Yes | Yes | Yes, permitted workspace | No | No |
| Update document metadata | Yes | Yes | No by default | No | No |
| Delete documents | Yes, subject to retention/legal hold | Yes, subject to retention/legal hold | No | No | No |
| Q&A, multi-document analysis, comparison and research | Yes, authorised sources | Yes, authorised sources | Yes, authorised workspace sources | No generation by default | No by default |
| Contract-data export | Yes, with current source authorisation and A2 step-up | Separate explicit Owner delegation, with A2 step-up | No | No | Only if a separate explicit grant permits it |
| Internal sharing | Yes, within organisation/workspace policy | Within delegated organisation/workspace policy | Only colleagues already authorised to the exact document in the same workspace | No | No onward sharing |
| Invite external counterparties | Yes | Only separate Owner delegation | No | No | No |
| Create external ShareGrants | Yes | Only separate Owner delegation | No | No | No |
| Modify external ShareGrants | Yes | Only separate Owner delegation | No | No | No |
| Revoke external ShareGrants | Yes | Only separate Owner delegation | No | No | No |
| Manage internal membership | Yes | Yes, but no Owner transfer/final-Owner removal | No | No | No |
| Manage workspace configuration | Yes | Within organisation policy | No | No | No |
| Manage organisation security/ownership | Yes | Limited; no ownership transfer | No | No | No |
| Read tenant audit records | Yes | Only separately delegated audit:read | No | No | No |
| Export tenant audit records | Yes, subject to D-022 | No; Owner-only under D-016 | No | No | No |
| Stop an active generation | Own generation; Owner authority remains subject to the same default initiator rule | Own generation; no default override | Own generation only | No generation to stop | No generation to stop |

All external collaborator permissions are limited to the exact recipient-bound resource/action/expiry in a current ShareGrant. The table does not grant chat, message, citation, derived-analysis, download or export access by implication. Any additional external action must be separately specified in the grant and satisfy D-023.

### 22.3 Approved resolutions RM-01–RM-05

- **RM-01 — Member document creation:** Members may upload/create documents in their authorised workspace. The server derives tenant, workspace and creator from verified context; client-supplied identifiers are not proof of authority.
- **RM-02 — Member analysis:** Members may generate Q&A, comparison and research outputs within their authorised workspace. Every source must be independently authorised before retrieval/provider invocation. All outputs and citations remain governed by D-023.
- **RM-03 — Admin export:** Contract-data export is Owner-controlled by default. Admin export requires separate explicit, revocable and audited Owner delegation. A2 step-up, current source authorisation and D-023 lineage checks remain mandatory. Audit export remains Owner-only under D-016.
- **RM-04 — Reviewer capability:** Reviewers may inspect explicitly assigned review material only. They cannot generate their own Q&A, research or analysis outputs under the initial baseline.
- **RM-05 — Generation cancellation:** Only the initiating user may stop their own active generation by default. No general Owner/Admin override is included in the initial baseline. Any broader cancellation authority requires a separately approved policy.

### 22.4 Route-level enforcement mapping

Apply the role/action policy to the ten inspected API handlers across eight route files:

| Handler | Permission and mandatory relationship checks |
|---|---|
| GET /api/documents | documents:read; tenant/workspace-scoped listing |
| POST /api/documents | documents:create; derive tenant/workspace/creator from verified server context |
| GET /api/documents/[id] | documents:read; authorise before returning document text/chunks |
| DELETE /api/documents/[id] | documents:delete; enforce retention/legal hold and audit |
| GET /api/documents/[id]/chats | chats:read; independently authorise chat, messages and citations; document-only external grants do not expose history |
| POST /api/chat | chats:create or chats:continue; supplied chat must belong to the requested document and same authorised context |
| POST /api/chat/multi | analysis:multi_document; authorise every source before retrieval or provider invocation and preserve full lineage |
| POST /api/chat/stop | messages:stop; resolve message to parent chat and resource; caller must be generation initiator |
| POST /api/compare | analysis:compare; authorise both documents and permitted common context |
| POST /api/research | analysis:research; constrain every research round to authorised source scope and revalidate while streaming |

Permission keys are conceptual policy identifiers, not an approved database schema or final API contract. Route and service implementation details remain subject to later design and separate implementation approval.

### 22.5 Cross-cutting enforcement and acceptance

1. Authentication and tenant/workspace context are server-derived; no client-supplied user, role, organisation or workspace value is trusted as proof.
2. Every route uses service/data-access enforcement with tenant/resource predicates; middleware or UI checks alone are insufficient.
3. Validate document→chat, chat→message and citation→message/document relationships.
4. Authorise all multi-document sources before content retrieval or provider calls; derived content and citations retain source lineage.
5. Revalidate citation access at open; enforce D-023 denial/invalidation when a required source becomes inaccessible.
6. External collaborators resolve only the exact active ShareGrant; no implicit access to chat history, messages, citations, derived analysis, downloads or exports.
7. Preserve D-014: maximum five-second authorisation cache lifetime, in-flight stream/download revalidation at least every five seconds, and global denial within 30 seconds after successful revocation commit.
8. Preserve D-021 A2 step-up for contract-data export and all other sensitive actions; audit export remains Owner-only under D-016.
9. Deletion must respect retention, legal holds and audit requirements; role authority cannot bypass these controls.
10. Background work uses explicit service identity and tenant context; no global bypass.
11. Test every handler for unauthenticated denial, cross-tenant and cross-workspace ID substitution, role/action denial, relationship mismatch, expired/revoked grants, source revocation during streaming, and preservation of existing authorised workflows.
12. Generation stop must reject another user's message/generation by default, including attempts using a guessed message ID.

### 22.6 Relationship to prior decisions and approval boundary

D-025 complements and does not relax D-006–D-018 and D-021–D-024. In particular: D-014 controls revocation; D-016 audit read/export; D-017 support access; D-018 owner recovery; D-021 MFA; D-022 audit capture/retention; D-023 derived-source lineage; and D-024 legacy ownership.

This is design approval only. No source, schema, migration, database, data, storage, dependency, provider, key, environment, deployment, production, account or implementation changes are authorised. P1-A remains a draft pending remaining architecture decisions and full design approval; P0 remains in progress.


### 17.8 Current provider-documentation revalidation — 2026-12-06

The current official documentation confirms the central D-021 distinction. WorkOS Hosted AuthKit can enforce TOTP for supported non-SSO sign-in paths and accepts a user-verified passkey as satisfying MFA, but its backend token/session does not expose built-in amr, acr or a session-bound MFA-completion record. Its environment-wide Required MFA does not generally cover SSO. A custom backend TOTP challenge can establish fresh A2 evidence, but does not alone satisfy the approved phishing-resistant A3 requirement. A verified passkey ceremony or trusted upstream SSO assurance record must be demonstrated.

Auth0's current MFA guidance describes amr: mfa in the ID token after successful MFA, and Post Login Actions can add namespaced claims to ID and access tokens. This is a stronger starting point for D-021 evidence than WorkOS's default hosted token contract. It remains incomplete proof: ContractLens must establish which factor was used, whether it satisfies A3 phishing resistance, how SSO is treated, and how freshness and evidence are bound to the same user, session, organisation and protected operation. An ID token must not be substituted for an API access token.

Both vendors document Next.js 16 proxy.ts integration. WorkOS documents session.revoked events and session list/revoke APIs. Auth0's own support guidance confirms that its tenant session and the Next.js application session are distinct and are not automatically synchronised by the SDK. Neither provider's session API/event alone demonstrates D-014 compliance for ContractLens local sessions, caches or in-flight streams.

WorkOS's current public security review still states AWS us-east-1 for customer data and us-west-2 for replicated backups. Its public pricing currently lists AuthKit free up to one million monthly active users, $2,500/month per additional million, first-tier SSO/Directory Sync at $125 per connection/month, custom domain at $99/month, SIEM log streaming at $125/month per connection and event retention at $99 per million events stored. These are published list prices, not a negotiated quote.

Auth0's current pricing page distinguishes Free, Essentials, Professional and Enterprise tiers and B2B feature entitlements; Enterprise advertises a 99.99% SLA and enterprise support, while private deployment is an add-on. The exact applicable B2B/MFA/SSO price, support terms and regional deployment quote remain unknown. Public pricing cannot substitute for a written quote.

### 17.9 Provider-selection gate evidence matrix

| Gate | WorkOS AuthKit | Auth0 | Disposition |
|---|---|---|---|
| D-021 A1/A2 MFA evidence | TOTP/passkey support; backend session-bound proof needs explicit challenge/evidence design | Post-MFA ID-token amr and Actions provide a stronger starting point; exact flow remains untested | OPEN |
| D-021 A3 phishing-resistant proof | Hosted passkey support exists, but factor-specific session-bound backend proof is not established | Passkeys and MFA evidence capabilities exist; factor-specific A3 claim/session proof not established | OPEN |
| SSO assurance | Environment-wide Required MFA does not generally apply; per-connection upstream assurance must be proven | Exact enterprise SSO assurance and post-MFA claim semantics must be proven | OPEN |
| Token validation | aud absent by default; validate trusted issuer and client_id, or configure/validate audience | Validate issuer, audience, signature, token type and any custom claim; ID/access token distinction is mandatory | OPEN |
| Next.js/Vercel | Next.js 16 proxy.ts documented; exact ContractLens 16.3.6 and deployment paths untested | Next.js 16 SDK v4 proxy.ts documented; exact ContractLens 16.3.6 and deployment paths untested | OPEN |
| D-014 revocation | Session API and session.revoked event documented; local session/cache/stream enforcement remains ContractLens responsibility | Tenant/app sessions differ; explicit local-session synchronisation and stream/cache controls required | OPEN |
| Data/backup residency and DPA | Publicly documented US East primary and US West replicated backup; executed terms and customer acceptance outstanding | Public/private deployment choices; actual region, backup/DR and executed terms unverified | OPEN |
| Pricing/support/SLA | Public list pricing available; exact projected quote and selected support/SLA terms absent | Tiered/B2B pricing and Enterprise quote required; exact quote absent | OPEN |
| D-018 recovery compatibility | Provider recovery cannot establish organisation ownership | Provider recovery cannot establish organisation ownership | Application policy D-018 controls |

### 17.10 Gate conclusion and next evidence required

**No provider is selected.** WorkOS remains the conditional preferred candidate for evaluation under D-019, but Auth0 is now explicitly recognised as a credible alternative with a stronger documented starting point for MFA evidence. This does not reverse D-019 or approve either vendor.

Before provider selection can be requested, the following evidence is required:
1. A written, factor-by-factor D-021 proof design covering A1/A2/A3, SSO and the exact same-session/organisation/action binding. It must identify a phishing-resistant A3 path and reject unverified claims.
2. Vendor-confirmed primary, backup and disaster-recovery regions; applicable DPA, subprocessors, retention/deletion and incident terms; and customer-residency acceptance.
3. Like-for-like written WorkOS and Auth0 B2B quotes using the same MAU, SSO connections, MFA factors, domains, audit/log volume, support and SLA assumptions.
4. A bounded staging proof plan for the exact Next.js 16.3.6/Vercel configuration, token validation, API routes, streaming, Server Actions, preview domains, cookie forwarding and cache isolation.
5. A multi-instance D-014 test plan proving local-session invalidation, five-second cache/stream checks and global denial within 30 seconds.

Until these are obtained and reviewed, D-020 remains OPEN and P1-A remains a draft. No account connection, contract, procurement, paid plan, SDK/dependency, source, schema, migration, environment, secret, deployment or production change is authorised.


### 17.11 Additional Auth0 regional, recovery and factor-evidence findings

Current Auth0 support material states that public-cloud tenant sub-regions are assigned by Auth0 architecture and cannot be manually selected. Private Cloud offers region selection from supported locations. A region-specific tenant hostname must not be represented as proof that ContractLens can choose the exact underlying sub-region or control backup/DR placement.

Auth0 further states that public-cloud tenant backup and restore services are not provided by Auth0; tenant owners/administrators are responsible for user-data and tenant-configuration backups using export/import and configuration tooling. Private Cloud restoration is an additional SKU. This creates explicit customer-side recovery duties and must be evaluated against P1-I backup/DR policy, identity recovery, recovery-point objectives, recovery-time objectives, restore testing and password-hash portability constraints. No backup/restore capability is assumed unless contractually confirmed and tested.

Auth0 states that JWT access tokens cannot be revoked and remain valid until expiry. Refresh-token revocation does not invalidate an already issued access-token copy. Enterprise OIDC back-channel logout may trigger application session-clearing procedures, but exact plan entitlement and tested application integration remain unknown. D-014 must therefore be enforced by ContractLens local session state and authorisation checks, not by relying on provider logout or access-token revocation.

Auth0's current Post-Login Action guidance exposes passkey use through event.authentication.methods with a method whose name is passkey. This is a potentially useful factor-specific signal. It is not, by itself, sufficient D-021 A3 evidence: staging proof must establish validated token issuer/audience/type, user and organisation binding, session/transaction correlation, event freshness, successful user verification, authenticator properties and resistance to downgrade/replay. A generic amr: mfa claim is not enough to identify a phishing-resistant factor.

WorkOS AuthKit documents that a user-verified passkey satisfies its MFA requirement, and describes WebAuthn user verification, but Hosted AuthKit still does not expose a built-in session-bound MFA-completion/factor claim. A backend proof record remains necessary for protected A3 actions.

### 17.12 Provider evidence request and acceptance package

This is a design-stage evidence package for a future authorised vendor evaluation. It is not an instruction to contact vendors, create accounts, accept terms, or purchase services.

**A. Security and identity evidence — request from both providers**
- Current technical description of supported MFA factors, including exact evidence available to the relying application after authentication.
- Factor-specific proof for passkey/WebAuthn user verification, including what the application can validate and how the result is bound to a user, session, organisation, client and authentication transaction.
- SSO-specific MFA assurance semantics, upstream claims, supported trust configuration, issuer/audience validation, freshness and behaviour when assurance is absent or ambiguous.
- Token type, issuer, audience/client binding, key rotation, refresh behaviour, claim persistence and downgrade/replay protections.
- Session lifecycle, logout, administrative session revocation, event delivery guarantees, event retries, ordering, latency and limitations.
- Written confirmation of any feature/plan dependencies, including OIDC back-channel logout and factor-specific passkey signals.

**B. Privacy, residency and resilience evidence — request from both providers**
- Exact service and tenant region; whether customer can select region/sub-region; primary, replica, backup and disaster-recovery locations; cross-region transfer paths; and any failover-region changes.
- Executable DPA and current subprocessor list, including locations, processing purposes and change-notification rights.
- Data retention, deletion timelines, backup expiry, legal hold, incident notification and data-subject request handling.
- Backup/restore responsibility matrix: provider-managed versus customer-managed data/configuration, supported export/import, password-hash portability, backup frequency, RPO/RTO, restoration support and test evidence.
- Availability/SLA, support escalation, incident communications and service-continuity commitments for the exact proposed plan.

**C. Commercial evidence — request on an identical ContractLens scenario**
- Written 12- and 36-month quotes using the same assumed monthly active users, organisation count, enterprise SSO connections, Directory Sync/SCIM, MFA/passkey use, custom domains, audit/log volume, environments, support tier, SLA and deployment region.
- Itemised recurring and one-time fees, overages, minimum commitments, annual uplift, taxes/currency, implementation/support charges, renewal and termination terms.
- Identify every capability that requires Enterprise, private deployment, add-on, minimum spend or separate contract.

**D. Staging proof acceptance — no provider may pass by documentation alone**
- Demonstrate A1/A2/A3 and SSO evidence against D-021, including negative cases for missing/invalid assurance, stale evidence, wrong session/user/org, refresh, replay and factor downgrade.
- Validate tokens server-side: signature/algorithm, trusted issuer, intended audience or application client binding, expiry/not-before, token type, key rotation and exact claim semantics.
- Demonstrate D-014 under multiple app instances: session termination/revocation, stale access tokens, maximum five-second authorisation cache, stream/download revalidation at least every five seconds, and global denial within 30 seconds of committed revocation.
- Exercise Next.js 16.3.6 on the actual Vercel topology: proxy.ts, server actions, route handlers, cookies/headers, streaming, preview/production hostnames, caching and failure paths.
- Demonstrate tenant/user export, configuration backup, restore, account/factor recovery and identity-provider outage scenarios. Record evidence, limitations and operational owner.

**E. Decision rule**
- A provider is ineligible if it cannot satisfy D-021 A3 and SSO assurance, D-014 revocation, tenant isolation, contractual data handling or required recovery obligations.
- Among eligible providers, compare total cost, operational burden, portability, regional control, support/SLA and customer requirements using like-for-like evidence.
- Public marketing pages, generic MFA claims, availability statements, unexecuted DPAs, indicative pricing and SDK quickstarts are not acceptance evidence.
- Record every unmet item as OPEN or BLOCKED; do not convert absence of evidence into a pass.

### 17.13 Updated selection disposition

No provider is selected. WorkOS remains the conditional preferred candidate for continued evaluation under D-019. Auth0 remains a credible alternative for factor-specific passkey detection but now has an explicit public-cloud backup/restore and tenant sub-region control gap requiring customer-side mitigation or a separately priced Private Cloud proposal. Neither provider has passed the D-021, D-014, contractual residency, recovery, exact-stack compatibility or commercial gates.

The next bounded activity is to turn the evidence package into a vendor-neutral comparison/decision worksheet with evidence owners and pass/fail criteria. Actual vendor outreach, account creation, procurement, contract review/acceptance, paid plans, staging connections, code/dependency changes, environment/secrets, deployment or production changes require separate explicit authorisation.


### 17.14 Evaluation worksheet and current execution boundary

The vendor-neutral evaluation worksheet is now maintained at `docs/product-vision/P1_A_IDENTITY_PROVIDER_EVALUATION_WORKSHEET.md`. It contains the mandatory eligibility gates, evidence ownership, acceptance criteria, D-021 assurance cases, D-014 revocation cases, commercial comparison inputs and decision method. Treat it as the working evidence ledger; keep it synchronised with this architecture and the Decision Log.

The worksheet does not change the selection gate: no provider is selected. Current public documentation is only a baseline. Missing vendor-specific, contractual and staging evidence remains OPEN/BLOCKED. Vendor outreach, account creation, contract acceptance, procurement, paid plans and staging connections require separate explicit authorisation.

The remaining internal prerequisite before a comparable commercial quote can be requested is a documented ContractLens scenario: expected monthly active users, customer organisations, enterprise SSO connections, Directory Sync/SCIM scope, MFA/passkey population, custom domains, audit/log volume, environments, support/SLA and region requirements. These values are not inferred from current application traffic or deployment metadata. They must be supplied or explicitly approved by the product owner.


### 17.15 D-021 MFA and enterprise SSO assurance evidence update — 2026-12-06

The current official-documentation review and detailed acceptance update are recorded in `P1_A_IDENTITY_PROVIDER_EVALUATION_WORKSHEET.md`, Section S. This section synchronises the architecture baseline.

**WorkOS AuthKit**
- Required Hosted AuthKit MFA enforces TOTP on supported non-SSO sign-in flows; user-verified passkeys satisfy the MFA requirement.
- Environment-wide Required MFA does not apply to SSO. An organisation's own MFA requirement is waived only for SSO through that organisation's own connection. This is a connection-policy rule, not factor-specific proof.
- AuthKit access tokens and SDK Session objects do not expose built-in `amr`, `acr` or MFA-completion evidence. `auth_time` is not a factor-verification timestamp.
- The Authenticate API response exposes an `authentication_method` transaction value, including `Passkey` and `SSO`. This is a useful server-observed transaction signal, but it must not be treated as proof of an SSO upstream factor. For a passkey, the server must validate the code exchange/token and establish exact session and operation correlation before creating an A3 record.
- WorkOS documents a backend TOTP challenge flow with explicit successful verification. This can support A2 when ContractLens stores a short-lived server-side evidence record bound to the validated identity, provider/application session, tenant, factor and operation.
- Hosted passkey support is not a backend-verifiable A3 proof by itself. The fresh protected-operation ceremony and session correlation remain unproven.

**Auth0**
- Post-Login Actions expose authentication methods and timestamps, including passkey use. Auth0 documents that `api.multifactor.enable()` can omit the completed MFA method from the first-login Action event; the newer `api.authentication.challengeWith()` / `challengeWithAny()` flow is required for subsequent Actions to observe the completed method.
- Actions can emit custom token claims, but claims must be transaction-derived, factor-specific, correctly bound and freshness-limited. Static or stale claims are not assurance.
- Upstream enterprise IdP MFA remains controlled by the upstream IdP. OIDC claim mapping and SAML authentication-context handling must be explicitly configured and validated per connection. SSO success or generic `amr:mfa` is insufficient for A3.

**Normative assurance direction for design review**
1. ContractLens, not the identity provider, remains authoritative for protected-operation assurance.
2. Normalise accepted evidence into a server-side record bound to provider issuer/subject/session, internal user, ContractLens session, tenant, exact operation, factor, verification time, expiry and replay state.
3. A2 requires fresh server-verifiable step-up evidence within 10 minutes.
4. A3 requires a fresh phishing-resistant passkey/WebAuthn event with user verification within five minutes, bound to the same user, session, tenant and operation. TOTP, generic MFA, SSO success and passkey enrollment are not A3.
5. For SSO, allow only explicitly trusted per-connection issuer and factor/assurance semantics. Missing, ambiguous, stale or unsupported evidence fails closed; require a separate step-up where upstream proof is inadequate.
6. Token refresh, SSO session reuse, tenant/action changes, factor reset, logout, membership suspension and identity recovery must not extend or transfer assurance evidence.
7. D-014 local session denial and its five-second cache/stream and 30-second global denial requirements remain independent.

**Gate disposition after this review:** IDP-02 WorkOS PARTIAL / Auth0 PARTIAL; IDP-03 WorkOS PARTIAL / Auth0 PARTIAL; IDP-04 WorkOS PARTIAL / Auth0 PARTIAL. Public documentation improves the design evidence but no provider gate is passed. IDP-01, IDP-05 and IDP-10 still require exact token/session and ContractLens-stack proof. Contractual, residency, support, recovery and commercial gates remain open as recorded in the worksheet.

**Decision impact:** retain D-019's conditional WorkOS evaluation preference and Auth0 fallback. No provider is selected. Do not calculate a weighted score before mandatory gates are evidenced or formally dispositioned. This is a design update only and does not authorise vendor outreach, accounts, procurement, contracts, paid plans, SDKs, source, schema, secrets, environments, deployment or production changes.


## 23. P1-A architecture completeness review — 2026-12-06

### 23.1 Approved design baseline

The following product/security decision set is approved and forms the normative P1-A design foundation: D-007, D-015–D-018 and D-021–D-025. D-019 approves only the preference to continue WorkOS evaluation with Auth0 as fallback. It does not select a provider. D-023 governs derived-resource lineage and D-024 governs legacy ownership/reconciliation; D-025 maps the approved initial role/action boundaries to the inspected API handlers.

### 23.2 Remaining design closure items

| Item | Current state | Closure evidence |
|---|---|---|
| D-020 final identity provider | OPEN | Mandatory A1/A2/A3 and SSO gates; exact token/session validation; contractual residency/DPA; backup/recovery; support/SLA; like-for-like 12-/36-month quotes; exact-stack proof |
| Account linking | APPROVED | Section 24 policy and acceptance criteria approved; provider-specific A1 integration remains under D-020 |
| Data classification/customer content lifecycle | APPROVED (design policy) | Exact retention periods, processor-specific terms, region, export/deletion SLAs and backup-expiry details remain implementation/legal inputs |
| Legacy-record implementation mapping | BLOCKED by P0-R02 evidence | Authoritative production schema/history and independently reviewed provenance; D-024 policy remains approved |

### 23.3 Acceptance-criteria review status

The design checklist in Section 11 distinguishes specification from execution. Policy and acceptance criteria for tenant isolation, roles, external sharing, lineage, audit, support, revocation and regression are specified in the approved decision sections. The test suite has not been implemented or executed. No control is represented as technically verified or production-ready.

### 23.4 Design 1.0 exit conditions

P1-A Design 1.0 is ready for complete-design approval only after:
1. D-020 is resolved or the product owner explicitly accepts a documented, bounded provider limitation and revised provider decision.
2. All policy decisions, including account linking, data classification/customer-content lifecycle and RA-01–RA-07, remain incorporated as approved policy.
3. The architecture, decision log, evaluation worksheet, progress tracker and master roadmap are reconciled with no contradictory open/approved statuses.
4. All acceptance criteria are traceable to a decision, architecture section and future verification case.
5. All P0 dependencies are clearly separated from P1-A design approval; P0-R02 may block implementation/backfill without silently reopening or changing approved D-024 policy.

Formal P1-A Design 1.0 approval must be obtained explicitly from the user. Approval of individual decisions, including RA-01–RA-07, does not by itself approve the complete design.

**Implementation boundary:** No source, dependency, schema, migration, database, storage, provider, key, environment, deployment, production or implementation action is authorised. P0 remains frozen under the user's direction.


### 17.16 A1 token-validation evidence update — 2026-12-06

The provider-specific A1 validation contract and negative acceptance cases are recorded in the evaluation worksheet, Section T.

**WorkOS AuthKit:** access tokens are JWTs verified using the environment's trusted discovery metadata and JWKS. Validate the exact configured issuer; alternate/legacy issuer modes require a separately configured expected issuer because discovery may publish only the default issuer. The token includes `sub`, `sid`, `iss`, `client_id`, `exp`, `iat` and `auth_time), with optional provider organisation/role context. The default token omits `aud`; enforce the intended application through exact `client_id` binding or configure and validate an explicit audience. The discovery issuer can differ from the application Client ID. Do not derive trust from an unverified token. Provider `org_id`, role and permissions never replace ContractLens tenant/membership/authorisation records.

**Auth0:** request a JWT access token for a registered ContractLens custom API and validate its exact issuer, expected API audience, signature, pinned algorithm, expiry and applicable time claims, plus required scopes. Access tokens can be opaque depending on the requested resource; Management API tokens are not ContractLens API credentials. Validate OIDC ID tokens separately for the client using signature, issuer, client-ID audience, expiry and nonce; never accept an ID token as an API access token.

**Normative provider-neutral rule:** token purpose, issuer and intended application/API must be selected from trusted environment configuration. Validate keys only from the trusted JWKS endpoint; enforce algorithm allowlists, expiry/not-before/time sanity, callback state/nonce/PKCE, token-type separation and stable issuer/subject mapping. Provider organisation and role claims are context only. Negative tests must reject wrong issuer/client/audience/type, invalid or unsigned signatures, disallowed algorithms, unknown keys, expired/not-yet-valid tokens, cross-environment tokens, replayed callbacks and mismatched state/nonce/PKCE. Token refresh must not extend D-021 assurance freshness or replace D-014 local revocation.

**Disposition:** IDP-01 remains OPEN for both providers. The provider contracts are documented, but exact ContractLens environment configuration, selected token profile, key rotation and negative staging tests have not been performed. No provider selected and no implementation authorised.


## 24. Approved account-linking policy — product-owner approval recorded 2026-12-06

**Status:** APPROVED by explicit product-owner decision on 2026-12-06. This approval closes the account-linking policy design decision for P1-A. It approves the policy and acceptance criteria below only; it does not authorise implementation.

### 24.1 Identity-link model

- ContractLens owns one stable internal `User.id`. Provider identities are separate verified identity links, uniquely identified by the exact configured issuer plus immutable provider subject (`issuer + sub`).
- One provider identity may link to exactly one internal user. An internal user may have more than one verified identity link only after completing the controlled linking process below.
- Email address, email domain, display name, phone number, organisation name and matching profile attributes are not identity keys and do not establish account equivalence.
- A verified email is a contact/profile attribute. It does not prove that two provider subjects belong to the same ContractLens user.
- Provider organisation IDs, group claims, roles and permissions do not create or merge ContractLens users, organisations, memberships or workspaces.

### 24.2 Registration and sign-in

1. Validate the provider response and token under the selected provider's approved A1 contract.
2. Resolve the identity by exact trusted `issuer + sub`.
3. If the identity is already linked, authenticate the existing internal user subject to account and membership state.
4. If the identity is not linked, create a new internal user through the approved registration flow. Do not automatically merge it with an existing account because an email address or domain matches.
5. If the submitted email may already be associated with another account, use a generic response that does not disclose account existence. Direct the person to the approved existing-account sign-in or D-018 recovery path; do not silently merge identities.

### 24.3 Linking a second identity

- Linking must be initiated from an already authenticated ContractLens account. A user cannot nominate another internal user ID or link an identity to an account they do not control.
- Require fresh A2 step-up under D-021 before starting the link transaction.
- Create a server-side, single-use link attempt bound to the current internal user, current ContractLens session, expected provider/issuer, nonce/state/PKCE transaction, creation time and short expiry. Do not place the internal user ID or authority decision in client-controlled callback state.
- Require a complete authentication transaction with the new identity provider. Validate the callback, issuer, application/client binding, token purpose, nonce/state/PKCE and immutable subject using the approved A1 rules.
- Link only the verified `issuer + sub`. Do not use email equality, domain membership, name similarity or provider organisation membership as a substitute.
- Enforce uniqueness atomically. If the identity is already linked to a different internal user, deny the link; do not merge users, transfer memberships or reassign resources.
- On success, record the actor, old and new identity-link references, provider/issuer, verification time, session, outcome and correlation ID in the D-022 audit ledger. Notify existing verified contact channels, rotate the ContractLens session identifier and require a fresh authentication state before continuing sensitive work.
- Identity linking does not create, transfer or broaden organisation membership, workspace membership, Owner status, permissions or ShareGrants.

### 24.4 Unlinking, conflicts and recovery

- Require fresh A2 and an audit event before unlinking an identity.
- Do not permit removal of the last usable authentication identity. The user must first add and verify a replacement identity, or follow the approved recovery process.
- After unlinking, invalidate sessions and assurance records that depend on the removed identity; notify the remaining verified contact channels.
- If an identity is linked to another internal user, treat it as a security conflict. Do not allow self-service merge or administrator reassignment.
- If the user cannot authenticate to the existing internal account, follow D-018 recovery and its independent organisational-authority, two-person review and notification requirements. Support staff must not bypass the process by manually linking identities.
- A provider account recovery or email-address change does not transfer ContractLens identity ownership.

### 24.5 Account-linking acceptance criteria

| Case | Expected result |
|---|---|
| New provider identity with no existing link | Create a new internal user through registration; do not merge by email |
| New identity has same verified email as an existing user | No automatic merge; generic response and existing-account recovery/sign-in route |
| Link initiated without authenticated existing session | Deny |
| Link initiated without fresh A2 | Deny |
| Link callback has wrong issuer/client/audience/token purpose or invalid signature | Deny and audit |
| Link callback has mismatched, expired or replayed state/nonce/PKCE | Deny and audit |
| Identity already linked to same internal user | Idempotent safe result; do not create duplicate link |
| Identity already linked to another internal user | Deny; no merge or ownership transfer |
| Client submits a different internal user ID | Ignore client identity claims; use server-bound link attempt |
| User attempts to unlink last usable identity | Deny until a replacement is verified or D-018 recovery is completed |
| Identity is unlinked | Invalidate dependent sessions/assurance; audit and notify |
| Provider email changes but issuer+subject remains stable | Preserve identity link; update contact attribute only after verification |
| Provider account recovery occurs | Restore the same verified identity; do not transfer ContractLens ownership |
| Identity linking completes | No automatic organisation/workspace membership, role, Owner or ShareGrant change |

### 24.6 Approval boundary

This approved policy is intentionally conservative and avoids email-based account takeover/merging. Product-owner approval closes the account-linking design gap. It does not resolve D-020, select an identity provider, or authorise source/schema/dependency, account, provider, environment, deployment or production changes.


## 25. Data classification and customer-content lifecycle policy — APPROVED

**Status:** APPROVED by explicit product-owner decision on 2026-12-06. This is a design-policy approval; implementation and operational rollout remain separately unauthorised. This section addresses the P1-A gap identified in Section 12. D-022's approved audit-event retention schedule remains separate and does not establish customer-content retention.

### 25.1 Classification levels

| Level | Meaning | Examples | Minimum handling |
|---|---|---|---|
| Public | Explicitly approved for unrestricted public disclosure | Published product material; public legal/regulatory source material with appropriate rights | Integrity and source/licensing controls; no customer-specific content |
| Internal | Non-public ContractLens business or operational information not containing customer contract content or credentials | Internal procedures, non-sensitive product/operational planning | Authenticated workforce access; least privilege; no public sharing |
| Confidential | Customer or business information whose unauthorised disclosure could harm a customer, counterparty or ContractLens | Uploaded contracts, extracted text/chunks, document metadata, parties/terms, chats, prompts/responses, citations, comparison/research outputs, annotations, customer exports and tenant-scoped audit records | Tenant/workspace isolation; least-privilege access; encryption in transit and at rest; controlled processing, sharing, export and deletion; no general-purpose logging |
| Restricted | Credentials, cryptographic material or highly sensitive security/recovery information whose exposure could enable account or system compromise | Passwords, API keys, access/refresh tokens, session cookies, OTPs, authenticator seeds, private keys, signing/encryption keys, recovery codes, privileged support credentials and unredacted recovery proof | Never log or expose to ordinary users; dedicated secret/key handling; narrowly scoped access; encryption and rotation; audited privileged operations; short-lived use where possible |

**Default classification:** customer-uploaded content and all content derived from it are Confidential unless a stricter classification applies. Customer contract text, extracted chunks, citations, prompts/responses and generated analysis inherit the highest classification of their required sources. Credentials and authentication/recovery secrets are Restricted. No customer content is Public merely because it is accessible to a tenant member or external collaborator.

### 25.2 Classification and access rules

- Every stored or processed data family must have an owner, purpose, classification, authorised access roles, processing locations, retention rule and deletion behaviour.
- Classification does not grant access. Existing tenant, workspace, role, resource-lineage, ShareGrant, D-021 assurance and D-014 revocation checks remain mandatory.
- Derived artifacts inherit the highest classification among their required source materials. Reclassification to a lower level requires an authorised, documented review; AI-generated summaries or redaction do not automatically declassify source content.
- External collaborators receive only the exact content/actions allowed by their active ShareGrant. A grant does not permit access to unrelated metadata, chat history, citations, derived analysis, exports or audit records by implication.
- Confidential and Restricted data must be encrypted in transit and at rest. Key custody, rotation, access separation, recovery and cryptographic deletion requirements must be specified in the implementation design. Encryption does not replace access control.
- Logs, traces, analytics, error reports and support tooling must use allow-listed metadata and correlation references. Do not copy customer contract contents, full prompts/responses, tokens, credentials, authenticator data or private keys into general logs.
- Restricted data must not be returned to browser JavaScript or exposed in client-side storage. Provider secrets and signing keys remain server-side.
- Data classification and handling rules apply consistently to primary storage, replicas, backups, caches, search indexes, temporary files, generated exports, telemetry and third-party processors.

### 25.3 AI and other third-party processing

- Sending Confidential customer content to an AI, OCR, storage, analytics or other third-party processor is a distinct processing operation, not an automatic consequence of user upload.
- Before enabling a processor for customer content, document the service, purpose, data categories, region(s), subprocessors, retention/deletion behaviour, security controls, incident terms and applicable DPA/contractual commitments.
- Default policy proposal: customer content is not used to train or improve a third-party general-purpose model unless the customer has explicitly opted in under reviewed contractual terms. Do not claim that a provider does not train on or retain data unless the applicable plan and executed terms prove it.
- Provider processing must be limited to the authorised source set and operation. Do not send content from another tenant or from a source the initiating principal is not authorised to access.
- If the processor's region, retention, access, training-use or deletion terms cannot meet the applicable customer policy, block that processing path or require a separately approved exception. Do not silently downgrade classification.
- Record processor invocation metadata and outcomes under D-022 without recording full content or credentials.

### 25.4 Customer-content retention, legal hold and deletion

- Keep customer-content retention separate from D-022 audit-event retention. The approved audit defaults (seven years, two years, seven years and 90 days for their respective audit/telemetry categories) must not be applied to contracts, extracted text, chats or derived analysis.
- Each customer-content data family must have a documented retention trigger, retention period or event-based rule, legal-hold behaviour, export rights, deletion authority and backup-expiry treatment before production rollout.
- Proposed default for review: retain customer content only while the tenant's service relationship and approved business purpose remain active, or until an authorised Owner requests deletion, subject to documented contractual, legal-hold and statutory obligations. Do not retain customer content indefinitely by accident.
- Tenant termination must trigger a documented export window, access restriction, active-system deletion schedule and backup-expiry schedule. Exact grace periods and deletion SLAs remain OPEN until provider capabilities, contractual commitments and applicable legal/customer requirements are reviewed.
- Legal hold suspends scheduled deletion only for the scoped records and documented matter. It must not silently expand to unrelated tenant data. Hold placement, change and release are authorised and audited.
- Deletion must account for source documents, extracted chunks, messages, citations, derived artifacts, indexes, caches, exports, temporary processing data and third-party copies where deletion is contractually available. D-023 governs source-dependent artifact denial and lineage.
- Backups may expire on a separate documented cycle. Restored data must reapply deletion tombstones and legal holds before customer access is enabled. Do not claim immediate deletion from immutable backups unless technically and contractually proven.
- Data-subject requests and customer exports must be identity-verified, tenant-scoped, audited and reviewed against legal holds and other parties' rights. Export artifacts are Confidential by default, A2-protected where required, time-limited and access-controlled.

### 25.5 Proposed acceptance criteria

| Case | Expected result |
|---|---|
| New customer document uploaded | Classified Confidential by default before processing or storage |
| Chat, citation, comparison or research derived from Confidential sources | Inherits Confidential or stricter source classification |
| Attempt to downgrade a derived artifact without authorised review | Deny and audit |
| Cross-tenant access to Confidential content | Deny regardless of classification label or provider claims |
| External collaborator requests ungranted content | Deny; no metadata or existence leakage |
| General logs or traces receive customer content or Restricted secrets | Redact/omit before persistence; test verifies absence |
| Restricted credential requested by client-side code | Deny; never expose |
| AI/third-party processing lacks approved purpose, DPA/terms or required region | Block processing or require separately approved exception |
| Customer content would be used for provider model training without explicit opt-in and reviewed terms | Deny by default |
| Retention period expires without legal hold | Trigger authorised deletion workflow and record evidence |
| Legal hold applies to a scoped record | Suspend deletion only for that scope and audit the hold |
| Tenant termination begins | Apply approved export window, access restriction, active deletion and backup-expiry process |
| Backup restore reintroduces previously deleted data | Reapply tombstones/holds before enabling customer access |
| Customer export requested by unauthorised role or without required A2 | Deny and audit |
| Data-subject request conflicts with legal hold or another party's rights | Route for authorised review; do not silently purge or disclose |

### 25.6 Approval boundary and unresolved implementation inputs

The product owner explicitly approved all four policy areas in this section on 2026-12-06: (1) the four-level classification scheme and Confidential default for customer content and derived artifacts; (2) no-training-by-default for third-party general-purpose AI processors absent explicit customer opt-in under reviewed contractual terms; (3) the customer-content retention principle, with exact termination/export/deletion/backup periods to be defined before rollout; and (4) scoped legal holds, controlled exports and deletion verification.

Approval does not set a statutory retention period, promise a deletion SLA, certify a provider's no-training position or approve a processing region. Those remain subject to legal/privacy review and applicable vendor/customer terms. Exact retention periods, export windows, deletion SLAs, backup-expiry cycles, processor-specific terms and regional controls remain unresolved implementation inputs and must be evidenced before production rollout.

**Approval boundary:** Section 25 and its acceptance criteria are APPROVED as design requirements. No data, provider, account, contract, source, schema, environment, deployment or production change is authorised.


### 17.17 Commercial, DPA, support and residency evidence revalidation — 2026-12-06

The current public pricing and Trust & Compliance review is recorded in the evaluation worksheet, Section W.

- WorkOS public pricing lists AuthKit free up to 1 million monthly active users, SSO and Directory Sync at $125 per connection for the first 15 (with volume discounts), custom domain at $99/month, log streaming at $125/month per SIEM connection and event retention at $99 per million events. Support ranges from included email/in-dashboard to Scale guaranteed response SLAs and Enterprise 24x7x365 support. These are public prices, not a ContractLens quote.
- The published WorkOS DPA is dated 27 June 2023 and includes a service-optimisation processing clause and backup/archive deletion by retention schedule. The current security review identifies AuthKit user/session/MFA data and US East customer data with US West replicated backups. Obtain written clarification of current service-specific terms, no-training/use, retention, backup/restore, subprocessors and support before selection.
- Auth0's current public pricing page shows Free up to 25,000 MAU, Essentials at $35/month up to 500 MAU, Professional at $240/month up to 500 MAU and Enterprise as custom. The page has a B2B/B2C selector; visible headline prices are not a ContractLens B2B quote. B2B plan requirements, SSO/SCIM/Enterprise Connections, support, MFA and account-linking entitlements must be priced together.
- Auth0's current Okta DPA is Rev 011426 (14 January 2026) and applies to Auth0 Customer Identity Cloud. It is not binding on ContractLens until the applicable customer entity executes it under the stated process. The May 2026 subprocessor list identifies broad selectable Public Cloud regions (USA, Canada, UK, EU, Japan and Australia), but public-cloud sub-regions remain architecture-assigned and the listed CDN/support/subprocessor paths may process data outside the selected region.
- Auth0 public-cloud backup/restore remains customer-administered; Private Cloud restoration is a separate SKU. WorkOS backup/restore RPO/RTO and service-specific commitments also require written confirmation.

**Gate dispositions:** IDP-07 residency PARTIAL / PARTIAL; IDP-08 DPA/subprocessors PARTIAL / PARTIAL; IDP-09 backup/restore OPEN / OPEN; IDP-11 support/SLA PARTIAL / PARTIAL; IDP-12 commercial fit OPEN / OPEN. Neither provider has a ContractLens-executed DPA, a written comparable B2B quote or a verified operational commitment. No provider selected.


## 25.7 Product-owner approval record — 2026-12-06

**Decision: APPROVED.** The product owner explicitly approved Section 25 and its acceptance criteria on 2026-12-06, including the four-level classification model; Confidential-by-default treatment for customer content and derived artifacts; no-training-by-default for third-party general-purpose AI processors unless the customer explicitly opts in under reviewed terms; customer-content retention limited by the active service relationship/approved purpose or authorised Owner deletion subject to legal, contractual and statutory obligations; separation from D-022 audit retention; scoped and audited legal holds; tenant-scoped exports; deletion across primary/derived/processor copies where contractually available; and backup tombstone/hold reapplication on restore.

Exact retention periods, termination windows, deletion SLAs, backup expiry, processor-specific guarantees and regional commitments remain unresolved inputs and are not implied by this approval. This is design approval only, not implementation, provider selection, legal certification or production authorisation. P0 remains frozen.


### 17.18 Session revocation and exact-stack compatibility evidence — 2026-12-06

The provider evaluation worksheet Section X records the current official-documentation review.

**WorkOS:** AuthKit exposes APIs to list and revoke sessions and emits `session.revoked` events. Its Next.js SDK documents Next.js 16 `proxy.ts`, automatic session refresh, protected internal headers and no-store handling for authenticated requests. The SDK's local session-cookie authentication path does not itself make a network call; ContractLens must not assume that local cookie unsealing alone detects a remotely revoked session. Provider event delivery, event-processing delay and ContractLens denial latency have not been verified end to end.

**Auth0:** JWT access tokens cannot be revoked after issuance and remain valid until expiry. Refresh-token revocation is asynchronous/eventually consistent, and back-channel logout does not automatically invalidate every refresh token. OIDC Back-Channel Logout is documented for eligible Enterprise configurations and is only a supplemental signal to ContractLens local session denial. Auth0's Next.js SDK v4 documentation describes the Next.js 16 `proxy.ts` pattern and server-side session access.

**ContractLens design consequence:** D-014 remains provider-neutral and mandatory. Provider session events/logout, short token lifetime and refresh-token revocation cannot replace the local deny/session-version mechanism, maximum five-second authorisation-cache lifetime, at-least-every-five-second active stream/download revalidation or 30-second global denial bound. Delayed, duplicate, out-of-order and missing provider events must fail safely.

**Gate status:** IDP-05 remains OPEN for both providers pending ContractLens multi-instance/cache/stream acceptance tests and applicable provider commitments. IDP-10 remains OPEN for both pending exact Next.js 16.3.6 and Vercel topology tests covering route handlers, Server Actions, cookies/headers, streaming, preview domains, caching and failure paths. IDP-13 remains OPEN pending complete recovery/factor-reset evidence and D-018 bypass tests. No provider selected; no implementation or provider change authorised.


## 17.19 Provider account recovery, factor reset and D-018 separation

The D-020 public-evidence review confirms that provider account recovery and ContractLens organisational ownership recovery are separate trust domains.

WorkOS documents password-reset-driven revocation of all active WorkOS sessions, AuthKit TOTP MFA, a Widgets API operation to remove all TOTP factors using an elevated access token, permanent factor deletion through the MFA API, and administrator-side passkey deletion. The reviewed public documentation does not establish a complete built-in lost-factor recovery-code journey or the exact assurance, notification, audit and invalidation semantics for a ContractLens recovery process. AuthKit's documented passkey management currently lacks an end-user self-service management screen.

Auth0 documents recovery-code login when enabled, Management API recovery-code regeneration and full MFA reset operations, and a support-mediated reset path where all authenticators and the recovery code are unavailable. Auth0's support documentation states that recovery-code login does not automatically trigger MFA re-enrollment. Password reset expires the provider-side session, but the application session may remain active unless the application clears it. Auth0 Dashboard administrator identities and application end-user identities are distinct.

**Architectural rule:** No provider recovery code, password reset, MFA reset, passkey deletion, provider support action, email change or provider administrator action may grant or imply ContractLens tenant ownership, membership, legal authority or billing authority. D-018 remains the sole independent ContractLens organisational ownership-recovery authority. Provider account recovery cannot satisfy or bypass D-018.

**Proposed acceptance controls (not implementation authorization):**
- Require ContractLens's independently approved re-verification before a ContractLens-initiated factor reset or identity-recovery action.
- Invalidate all affected ContractLens A2/A3 assurance records after recovery or factor reset; require fresh authentication and factor verification before protected actions.
- Notify the affected user through an independently established channel and create a tamper-evident audit record without storing credentials, factor secrets or recovery codes.
- Keep provider support recovery separate from ContractLens support/admin authority; no support override of D-018.
- Verify that provider recovery cannot transfer identity links, tenant memberships, owner status or privileges.
- Test recovery, reset, stale local sessions, outstanding tokens, replay, event delay/duplication and cross-tenant substitution in isolated staging before provider acceptance.

The WorkOS and Auth0 public references, comparative findings and outstanding questions are recorded in the D-020 evaluation worksheet Section 8. IDP-02 and IDP-03 remain PARTIAL for both providers; IDP-05 and IDP-13 remain OPEN for both. No new provider choice or implementation approval is made by this section.


## 17.20 D-020 evidence ownership and closure sequence

D-020 closure requires two distinct evidence streams: (1) written provider evidence for contractual, regional, operational and provider-specific semantics; and (2) ContractLens-owned tests proving that the application enforces its own identity, assurance, tenant-isolation, recovery and revocation controls. Neither stream can substitute for the other.

Provider-response topics include upstream OIDC/SAML assurance semantics; session/revocation event and token behaviour; factor-reset and support-assisted recovery proofing; exact data/backup/DR/support/subprocessor locations; DPA and AI-processing terms; backup/restore/portability commitments; SLA/support terms; and like-for-like commercial quotes. The complete question register is in the evaluation worksheet Section 9.

ContractLens-owned tests include exact token issuer/audience/type validation; A2/A3 session/action binding and freshness; cross-tenant/workspace isolation; D-014 local denial and active-stream handling; D-018 recovery-bypass rejection; identity-link uniqueness; exact Next.js 16.3.6/Vercel compatibility; and restore/export validation. These tests require separate approval and an isolated environment; they are not authorised by this planning record.

**Sequencing:** continue read-only public evidence review; reconcile the written-response questions and internal test matrix; obtain explicit authorisation before vendor outreach; obtain separate approval and isolation evidence before staging tests; evaluate all mandatory gates without weighted-score compensation; only then prepare a D-020 recommendation. No provider is selected and no implementation is authorised.


## 17.21 Source-backed tenant-isolation traceability review — 2026-12-06

### Evidence baseline and scope

A read-only review was performed against the authoritative application branch `main`, source baseline commit `9d1e4a5ff300920fcd28cf28b838cab795c88c8f`, with direct inspection of the Prisma schema and all eight API route handlers in the current P1-A enforcement map. This is source inspection, not a penetration test, deployed-runtime inspection or proof of live exposure. Hosting-side access controls remain unverified.

The current Prisma schema (`prisma/schema.prisma`, blob `addf11df95b5a87afa8b509074d14f16be960f79`) defines only `Document`, `DocumentChunk`, `Chat`, `Message` and `Citation`. It contains no User, verified identity link, Organization, Workspace, Membership, WorkspaceMembership, role/permission, ShareGrant, audit or service-principal model. Tenant ownership cannot currently be expressed or enforced by these records.

### Source-backed route findings

| Route | Inspected source behaviour | Tenant-isolation implication |
|---|---|---|
| `GET /api/documents` | Calls `document.findMany` without a tenant predicate | No server-derived tenant boundary is visible on document listing |
| `POST /api/documents` | Creates a Document from upload metadata/content without organisation, workspace or creator association | New content has no persisted tenant/creator provenance |
| `GET /api/documents/[id]` | Uses `findUnique({id})`; returns extracted text and chunks | Identifier-only lookup is not scoped to a verified principal or tenant |
| `DELETE /api/documents/[id]` | Reads and deletes by document ID | Destructive operation has no visible tenant or permission predicate |
| `GET /api/documents/[id]/chats` | Resolves document by ID, then retrieves chat history by document ID | No visible principal, membership or resource-level authorization |
| `POST /api/chat` | Resolves document by ID and optional chat by ID independently; if the supplied chat exists, no explicit `chat.documentId === document.id` relationship check appears before writing messages | In addition to absent tenant authorization, the selected document and message-owning chat can be inconsistent; relationship validation is required before any content retrieval or write |
| `POST /api/chat/multi` | Fetches all caller-supplied document IDs and checks only count/status before building the cross-document prompt | No verified common tenant/workspace check before extracted content is loaded; mixed-scope selection must be denied before retrieval/provider invocation |
| `POST /api/chat/stop` | Finds assistant message by message ID and updates it using client-supplied accumulated content | No visible authorization through message → chat → document → tenant; the caller-controlled content update also requires separate integrity review |
| `POST /api/compare` | Fetches both documents independently by ID and checks existence/status | No visible common-tenant/workspace authorization before comparison content is processed |
| `POST /api/research` | Fetches document and chunks by caller-supplied document ID | No visible tenant-scoped document authorization before retrieval/research |

The route handlers above contain no visible principal/session/membership/tenant/permission enforcement calls. This statement is limited to the inspected source paths; it is not a claim about uninspected hosting controls or a live exploit result. The exact file blob SHAs and review matrix are recorded in worksheet Section 10.

### Data-model integrity gaps

- `Document` has no tenant, workspace or creator foreign key.
- `Chat` points to one Document but carries no tenant/workspace key of its own; its selected document relationship is not checked against the caller's document in the current single-chat handler.
- `Message` derives its data relationship through Chat, but current stop and generation lookups use message/chat IDs without a verified tenant context.
- `Citation` independently references Message and Document. The schema does not express a composite invariant proving that the citation document is the same document or an explicitly permitted source in the message's chat/analysis context.
- `DocumentChunk` derives from Document, but the source route retrieves it after an unscoped document lookup.
- There are no tenant-aware query repositories, shared authorization service, tenant-aware cache/storage boundary or explicit service identity in the inspected route handlers.

### Required target invariants and implementation constraints

1. Resolve a verified principal and current active organisation/workspace membership before any protected data lookup. A provider `org_id`, role, permission or workspace claim is context evidence only; it must map to authoritative ContractLens membership and never grant access by itself.
2. Treat client-supplied organisation/workspace IDs as selectors only. Verify selection against the current principal's active membership and the resource's authoritative tenant relationship on every protected operation.
3. Scope reads and mutations in the database operation itself wherever practical: resource ID plus authorised tenant/workspace and required parent relationship. Do not perform a global fetch followed by an optional UI check.
4. Enforce parent-child consistency for Document→Chunk, Document→Chat, Chat→Message and Message→Citation. A Citation must be tied to a source document that was authorised and included in that specific analysis; an FK to each parent independently is insufficient.
5. For single chat, reject a supplied chat whose document/tenant/workspace scope differs from the requested authorised document/context. For stop-generation, resolve and authorize the entire message→chat→document chain before updating anything; do not trust client-provided accumulated text as authoritative persisted content without a separate approved integrity rule.
6. For multi-document chat and comparison, authorize every requested document before loading extracted text, chunks or invoking an AI provider; require a common permitted scope or an explicit, reviewed sharing policy. Reject mixed-scope requests without disclosing the existence or metadata of inaccessible records.
7. Research tools, citations, downloads, exports, signed URLs, caches, search indexes, temporary processing files and future background jobs must inherit the same verified scope. A tenant ID in a cache key, object path or queued payload is not authorization by itself.
8. Use explicit, least-privileged service identities for genuinely cross-tenant administration or scheduled processing. Ordinary request paths must not possess a global bypass. Support access remains separately ticket/purpose/operator/resource-bound and audited under the approved policy.
9. If PostgreSQL RLS is selected as defence in depth, prove the runtime role cannot bypass it; set tenant context transaction-locally or prove reliable pool reset/reuse; cover jobs, migrations and administrative paths. RLS selection remains an implementation-design decision, not an assumption.
10. Log allow/deny outcomes with actor, tenant, action, resource, correlation and reason metadata without logging customer content or Restricted secrets.

### Design questions still requiring explicit disposition

- Decide whether WorkspaceMembership is a mandatory separate relationship in the initial enterprise release or whether organisation membership grants default workspace access under an explicit inheritance rule. The current phrase “if adopted” is not sufficiently deterministic for authorization implementation. No implicit inheritance should be assumed.
- Decide the canonical active-workspace selection and switching contract, including how the server rejects stale, suspended or no-longer-authorized selections.
- Confirm the exact relational strategy for citation source-context consistency and chat/document consistency (composite constraints, service-level transactional invariants, or both).
- Confirm the intended isolation tier: shared PostgreSQL with tenant-scoped queries plus optional RLS, schema/database separation, or a documented hybrid for regulated customers. Do not choose based solely on provider organisation features.

### Acceptance evidence required for IDP-06

The complete positive/negative matrix is in provider worksheet Section 10. It includes cross-tenant and cross-workspace guessed-ID substitution; list/search/count isolation; upload/read/update/delete/export; document/chat/message/citation parent substitution; single-chat mismatched chat/document; multi-document mixed-scope; comparison mixed-scope; research and tool isolation; stop-generation ownership; external ShareGrant scope; stale provider claims; suspended/revoked membership; support/service principal separation; cache/storage/object URL isolation; and concurrency/revocation cases.

**Disposition:** The target architecture already specifies deny-by-default tenant and resource authorization, but source-backed evidence shows the current application baseline does not implement those controls in the inspected schema/routes. IDP-06 remains OPEN for both provider candidates because provider selection cannot resolve ContractLens's own tenant boundary. No tests were executed, and no source, schema, dependency, database, environment, provider, deployment or production changes were made. P0 remains frozen; this is a P1-A design/evidence review only.


## 17.22 D-025 role/action matrix consistency review — delegated authority, external collaborators and platform support

**Review date:** 2026-12-06  
**Review status:** Traceability review completed; clarification decisions remain OPEN.  
**Scope:** Compare approved D-025 with Sections 4, 6–9, 20–22 and decisions D-007–D-018, D-021–D-023. This is design review only; no implementation is authorised.

### 17.22.1 Overall consistency result

The approved role matrix is directionally consistent with the architecture's deny-by-default, tenant-scoped and resource-scoped authorization model. In particular, D-025 correctly preserves D-014 revocation, D-016 audit read/export separation, D-017 privileged support separation, D-018 ownership recovery, D-021 step-up and D-023 derived-source lineage.

However, several phrases remain too broad or underspecified to translate into deterministic policy checks. The following items must be resolved before Design 1.0:

1. Admin's approved ability to "manage internal membership" is broader than D-015's explicit statement that Admin authority does not imply membership creation. The exact permitted membership actions need an enumerated boundary.
2. WorkspaceMembership is optional in Section 4.3, while D-025 and the route map require a verified workspace context. D-007 limits the initial release to one default workspace per organisation, but the membership-to-default-workspace rule is not stated.
3. The architecture does not yet define whether active workspace membership grants baseline read access to all workspace documents or merely makes a user eligible for separately granted document access. Owner/Admin document-access management cannot be implemented consistently until this default is explicit.
4. External ShareGrant actions are recipient/document/action/expiry-bound, but the exact meaning of document:read—metadata, rendered content, extracted text/chunks and original-file access—needs to be distinguished from download/export and from derived-artifact access.
5. Admin's separately delegated powers are correctly separated conceptually, but a common delegation lifecycle and non-transitivity rule are not fully specified.
6. D-017 defines support approval, scope and duration, but its exceptional legal/incident pathway is expressly dependent on a separate procedure that has not yet been approved. Support access to derived artifacts also needs explicit D-023 lineage treatment.

### 17.22.2 Admin membership and delegated authority

**Existing approved constraints:** D-025 permits Admin membership management within organisation policy but prohibits Owner transfer and removal of the final Owner. D-015 explicitly says that internal-sharing authority does not imply membership creation. D-008 makes external-counterparty invitation a separate Owner-delegated capability. D-016 makes audit reading separately delegable and audit export Owner-only. D-025 separately delegates Admin contract-data export and each external ShareGrant lifecycle action.

**Required clarification:** The phrase "manage internal membership" must not be interpreted as blanket authority to create/invite members, change roles, assign Owners, change security policy or grant privileged capabilities. The proposed conservative interpretation for approval is:

- Admin may view and administer existing non-Owner membership records only within the organisation and scope assigned by organisation policy, using individually enumerated actions such as suspend or revoke where policy permits.
- Membership creation/invitation is not included by default. If required, it must be a separately named, Owner-granted capability with its own scope, expiry/review, revocation and audit trail.
- Admin cannot create, promote, transfer or remove an Owner; remove or suspend the final active Owner; grant itself permissions; or delegate its permissions onward.
- Role changes and changes that increase another user's privilege must be explicitly enumerated rather than inferred from generic membership management.
- An Admin's workspace configuration authority does not include changing organisation security policy, weakening tenant isolation, altering default access policy, changing retention/legal-hold controls or expanding the Admin's own scope.

The following capabilities must remain distinct and independently represented; no capability implies another:

| Capability | Default authority | Admin delegation boundary |
|---|---|---|
| Internal membership administration | Owner; Admin only within approved D-025 scope | Enumerate permitted actions; creation/invitation not implied |
| External-counterparty invitation | Owner | Separate explicit Owner delegation |
| External ShareGrant creation | Owner | Separate explicit Owner delegation |
| External ShareGrant modification | Owner | Separate explicit Owner delegation |
| External ShareGrant revocation | Owner | Separate explicit Owner delegation |
| Contract-data export | Owner | Separate explicit Owner delegation plus A2 and D-023 checks |
| Tenant audit read | Owner | Separate scoped, time-bounded or periodically reviewed audit:read delegation |
| Tenant audit export | Owner only | Never included in Admin audit:read delegation |
| Ownership transfer/recovery | Approved Owner/D-018 process | Never delegated to Admin or support |

**Proposed common delegation record:** grantor, grantee, organisation, optional workspace/resource scope, exact capability, permitted actions, reason, creation time, effective time, expiry or review date, status, revocation actor/time and audit correlation. Delegations must be Owner-issued, non-transitive, non-self-grantable, fail closed on expiry/revocation and checked at use time. A delegation cannot exceed the Owner's authority or bypass A2, D-014, D-016, D-018, D-021 or D-023. This is a proposed common model, not an approved schema.

### 17.22.3 Workspace and internal document-access semantics

D-007 establishes one default workspace per organisation in the initial release; multiple workspaces are a future release requiring separate approval. The design should therefore avoid inventing a multi-workspace product requirement for initial launch while preserving a workspace-aware security model.

**Proposed initial-release rule for approval:** every active organisation membership is automatically associated with that organisation's single default workspace through a deterministic server-controlled relationship. The server derives the workspace; the client cannot choose an arbitrary workspace. If a workspace-membership record is persisted, it is created/maintained by the membership lifecycle and cannot be self-assigned. If membership is derived instead, the rule must be explicit and tested. A later multi-workspace release requires explicit workspace membership and a separate approved membership/selection policy.

**Open access-policy decision:** clarify whether workspace membership is (a) a baseline grant to read all workspace documents, subject to document-level restrictions, or (b) only an eligibility boundary, with each document requiring a separate resource grant. D-025's phrase "read permitted workspace resources" and Owner/Admin document-access management do not uniquely settle this. The chosen model must specify default allow/deny, resource-specific allow/deny precedence, grantor authority, recipient eligibility and revocation behaviour. No broad access should be inferred until approved.

### 17.22.4 External collaborator and ShareGrant boundaries

The approved design is consistent on the central rule: an External Collaborator is not an organisation member and receives no tenant/workspace discovery or onward-sharing authority. Access is resolved through the exact current recipient-bound ShareGrant and remains subject to recipient verification, expiry, revocation and D-014.

The following distinctions must be explicit in the permission catalogue and acceptance tests:

- document:read must specify whether it includes document metadata, rendered contract content, extracted text and chunks. It must not imply original-file download, export, annotations, document history or other resources unless separately specified.
- Download and export are separate actions. A document read grant does not imply either.
- A document ShareGrant does not grant chat history, messages, citations, comparison, research, tool execution, derived analysis, other documents, tenant audit data, membership or administration.
- D-023 applies to every derived artifact. A source-document grant does not authorise a derived artifact. Derived sharing requires a separate grant to the exact artifact/actions and current access to every required source. If any required source is inaccessible, the complete dependent artifact is denied by default.
- Citation opening revalidates the recipient's access to the source and passage. Generated quotations or cached text cannot become a substitute access path.
- Member sharing is notification/linking to colleagues already authorised for the exact document; it creates no grant or membership. Reviewer and External Collaborator onward sharing remains denied.
- Invitation, pending grant creation, invitation acceptance, grant activation, modification, revocation and expiry are distinct state transitions. Invitation acceptance cannot broaden the pre-authorised grant.

**Open permission-definition item:** approve the exact action vocabulary and content envelope for external document:read, including whether original-file viewing is possible without download and how extracted text/chunks are exposed. Until resolved, do not assume a document grant authorises binary download or any derived artifact.

### 17.22.5 Privileged platform-support access

D-017 is consistent with D-025 only if support is implemented as a separate platform principal and a separate just-in-time support-access grant—not as an Owner/Admin role, customer session impersonation or tenant-wide bypass.

Every support grant must bind the named operator, separate platform approver, verified ticket, purpose, exact tenant, exact resources, permitted actions, customer approval where required, start time and expiry no later than 60 minutes. Renewal requires fresh approvals and a new audit event. Support access must be independently revocable and subject to D-014-equivalent prompt denial controls; a support session cannot survive its grant's expiry/revocation.

- Default support scope is operational metadata/diagnostics only, excluding contract contents, credentials, tokens and unnecessary personal data.
- Customer-confidential content requires recorded approval by an authorised Owner for the exact ticket, operator, resources and purpose, plus approval by a second authorised platform staff member. Content access is read-only by default; download, export, mutation, deletion, sharing, membership administration and policy changes are excluded.
- A document-content approval does not automatically authorise chats, messages, citations, research, derived analysis or exports. Apply D-023: every derived artifact requires its own explicit resource scope and current access to every required source.
- Support cannot act as the customer, change customer permissions, approve its own request, bypass Owner authority or use support access to complete customer-only actions.
- All requests, approvals, denials, starts/stops, resource access, expiry, renewal, revocation and exceptional use must be tamper-evidently audited. Owner-facing audit visibility must follow D-016 and D-022 without exposing platform secrets or other tenants.
- Exceptional access without prior customer approval remains non-operational until a separate legal/active-security-incident procedure is documented and approved. It must define authority, necessity threshold, exact scope, two-person approval, notification, audit, post-event review and prohibited uses. This review does not create that authority.

### 17.22.6 Cross-domain consistency and acceptance tests

The final role/action policy must be enforced as an intersection, not a union, of: verified identity; active organisation membership or exact external grant; active workspace scope; resource relationship; operation permission; delegation status; current source lineage; retention/legal hold; D-021 assurance; D-014 revocation; and any separate support-access grant.

Required negative tests include:

1. Admin attempts membership creation/invitation without a separately approved capability.
2. Admin attempts Owner promotion/transfer, final-Owner removal, self-delegation or onward delegation.
3. Admin uses one delegated external-share capability to modify/revoke a grant or invite a different counterparty.
4. Admin with audit:read attempts audit export or reads outside delegated scope/after expiry.
5. Admin export attempts to bypass A2 or export a source/derived artifact whose access is revoked.
6. An active organisation member attempts an unapproved workspace selection; stale/suspended membership must deny.
7. Workspace membership is tested against the selected default document-visibility policy, including resource-specific denial and revocation.
8. External collaborator guesses tenant, workspace, document, chat, message, citation, export or audit IDs; only exact active grant actions succeed.
9. External collaborator uses a document grant to open a chat, citation, derived analysis, research result, original-file download or export without separate authorization.
10. A derived artifact is denied when any required source becomes inaccessible, even if the artifact itself was previously visible or cached.
11. Support operator attempts access without ticket, purpose, second platform approver, required Owner approval, exact resource scope or unexpired grant.
12. Support operator attempts impersonation, customer permission changes, download/export, mutation, access to unrelated derived artifacts or access after expiry/revocation.
13. Emergency support pathway is denied unless the separately approved procedure and required evidence are present.
14. All delegated and support access paths are audited without copying contract content or Restricted secrets into the audit ledger.

### 17.22.7 Disposition and decisions still required

The approved D-025 role/action matrix is not being changed by this review. The following clarifications remain OPEN and require explicit decision before Design 1.0:

- **RA-01:** Exact Admin membership-administration actions, especially membership creation/invitation and privilege/role changes.
- **RA-02:** Initial one-default-workspace membership derivation and future multi-workspace membership boundary.
- **RA-03:** Default document visibility for workspace members and precedence between workspace access and document-level grants/denials.
- **RA-04:** Exact external document:read content envelope and separation from download/export/derived-artifact access.
- **RA-05:** Common delegation lifecycle, scope, expiry/review, non-transitivity and revalidation requirements.
- **RA-06:** Support grant object/lifecycle, customer-facing audit visibility and D-023 treatment of derived artifacts.
- **RA-07:** Separate legal/active-incident exceptional-support procedure; D-017 prohibits operationalising the exception before this is approved.

**Conclusion:** No contradiction required reversing the approved Owner/Member/Reviewer/External Collaborator role principles. The Admin wording conflict and RA-02–RA-07 specification gaps were resolved by product-owner approval of RA-01–RA-07 in Section 17.23. Section 17.22 remains the historical evidence record; its open-item disposition is superseded by approved Section 17.23. D-025 remains approved and unchanged. No source, schema, database, provider, environment, support account, deployment or production changes were made. P0 remains frozen.

## 17.23 Approved RA-01–RA-07 resolutions and consolidated authorization policy

**Date:** 2026-12-06  
**Status:** APPROVED by explicit product-owner approval on 2026-12-06. RA-01–RA-07 are normative clarifications to D-025 and D-007–D-023; D-025 remains unchanged. Implementation NOT AUTHORISED.  
**Scope:** Resolves the seven specification gaps identified in Section 17.22 and consolidates their interaction with identity, tenant/workspace/resource authorization, sharing, delegation, support, audit, MFA and revocation. Design only; no implementation is authorised.

### 17.23.1 RA-01 — Admin membership boundary

**Approved resolution:** Interpret Admin's D-025 phrase "manage membership" as administration of existing non-Owner membership records only, within the Admin's organisation scope and applicable workspace policy.

Admin may:
- View the organisation's existing membership roster and permitted membership status fields.
- Suspend or revoke an existing non-Owner membership where organisation policy permits, with reason and audit event.
- View the effective role and separately delegated capabilities of an existing member where needed for administration.
- Request Owner action for membership creation, invitation, role elevation, Owner appointment or other actions outside this bounded capability.

Admin may not, by virtue of the Admin role alone:
- Create or invite an internal member; invite an external counterparty; or create/activate a new membership.
- Change a member's role, elevate privileges, assign Admin, grant a delegated capability or change the Admin's own authority.
- Create, promote, transfer, suspend or remove an Owner, or remove/suspend the final active Owner.
- Delegate membership administration onward, change organisation security policy, weaken isolation, or alter retention/legal-hold rules.

D-008 remains the separate Owner-delegated external-counterparty invitation capability. D-025's individually delegated external invitation, ShareGrant create/modify/revoke and contract-data export capabilities remain independent. D-016 audit:read remains separate and audit export remains Owner-only. Membership suspension/revocation changes take effect under D-014; sensitive membership/delegation changes require D-021 A2.

This is a narrow interpretation of existing D-025 authority, not a new permission to invite or elevate members. If a future release needs Admin membership creation or role changes, those must be introduced as separate named capabilities through a new explicit decision.

### 17.23.2 RA-02 — Initial workspace membership and selection

**Approved resolution:** For the D-007 initial release, each active organisation membership is associated with exactly one server-resolved default workspace for that organisation. This association is derived from active organisation membership or maintained automatically by its lifecycle; it is not a user-selectable entitlement and cannot be self-created by a client.

- The organisation is the security tenant boundary; the default workspace is a collaboration/resource partition inside it.
- A user with multiple organisation memberships receives a separate server-resolved default workspace context for each organisation. Membership in one organisation never implies membership in another.
- The active organisation is explicit in the authenticated request context. The server resolves that organisation's default workspace from trusted membership/configuration data; a client-supplied workspace ID is only a selector and must be checked against that resolved context.
- Suspension, revocation or expiry of organisation membership immediately removes the derived default-workspace eligibility and invalidates associated sessions/assurance as required by D-014/D-021.
- No independent workspace invitation or workspace self-enrolment exists in the initial release. Multiple workspaces, explicit WorkspaceMembership administration and user workspace switching are future-release scope requiring a separate approved decision.

This resolves the Section 4.3 optional WorkspaceMembership ambiguity for the initial one-workspace product without approving a permanent one-workspace data model. The implementation may persist a derived association or resolve it through a trusted relation, but must preserve the same lifecycle and authorization semantics.

### 17.23.3 RA-03 — Workspace boundary and document visibility

**Approved resolution:** Workspace membership is an eligibility and isolation boundary, not a blanket grant to read every document in that workspace. Document access is default-deny and resource-specific.

Initial-release document-read policy:
- The organisation Owner may read documents within the organisation's default workspace for governance and continuity, subject to tenant isolation, retention/legal holds, audit and D-021 where the operation is sensitive.
- The document creator/uploader receives read access to the document they created, subject to current organisation/workspace membership and resource state.
- Other Members and Admins receive document read access only through an explicit internal resource grant or assignment. Admin role alone does not grant content read access.
- Reviewers receive read/review access only to explicitly assigned review resources and actions.
- External Collaborators receive only the exact active ShareGrant actions; they are not workspace members.
- An Admin's separately delegated internal-sharing administration authority allows it to create/revoke resource grants only within its organisation/workspace scope and only for eligible active members. It does not itself confer read access to the document being administered.
- Member sharing remains notification/linking to a colleague who already has access; it does not create a grant or alter ACLs.

An internal document grant must identify recipient, organisation, workspace, exact document, allowed actions, grantor, reason, effective time, status and revocation state. It cannot cross organisations or workspaces. The Owner and an Admin acting under approved internal-sharing policy may grant/remove access within their scope; no grant may override tenant membership, workspace eligibility, resource state, D-014 revocation, legal hold or D-023 source lineage. No implicit inheritance from a folder, chat, citation or related document is permitted unless separately defined.

**Precedence:** deny if identity, organisation membership, workspace eligibility, resource relationship, operation permission, grant validity, retention/legal hold, assurance or source lineage fails. An explicit resource grant can supply the resource-level allow for an eligible principal; it cannot override a higher-level deny. Membership revocation, workspace/organisation suspension, grant revocation and source access loss trigger D-014 revalidation and D-023 dependent-artifact invalidation.

This initial-release visibility rule is approved. It does not alter D-025's role/action catalogue; it defines the resource-level enforcement needed to apply it.

### 17.23.4 RA-04 — External document-read content envelope

**Approved resolution:** In the initial release, a ShareGrant action document:read authorises in-application viewing of the exact granted document, including the minimum metadata needed to identify it and its rendered page/content representation, extracted text and chunks necessary to provide that view.

It does not authorise:
- Retrieval or download of the original uploaded binary/source file.
- Download, export, print-to-file, bulk extraction or generation of a portable copy.
- Chat history, messages, citations, comparisons, research, tool execution, derived analysis, reports or exports.
- Other documents, attachments, versions, audit records, tenant/workspace discovery, membership or administrative functions.
- Onward sharing or creation/modification of any ShareGrant.

The viewer must not expose hidden surrounding passages, other documents, ungranted attachments or source content through search, metadata, errors, previews, caches, URLs or citation links. Citation/source opening performs fresh authorization and remains unavailable to the External Collaborator unless a separate exact grant is approved for that resource/action. Download/export actions are not part of the initial External Collaborator baseline; adding them requires a separate decision and explicit action permission. A read grant remains recipient-bound, exact-resource-bound, time-limited and revocable.

### 17.23.5 RA-05 — Owner delegation lifecycle and non-transitivity

**Approved resolution:** Use one provider-neutral, server-authoritative delegation lifecycle for every D-025 capability separately delegated to an Admin.

Each delegation records:
- Unique delegation ID and exact capability/action key; never a generic unrestricted Admin override.
- Owner grantor and Admin grantee, each bound to verified internal identities.
- Organisation plus optional workspace and exact resource scope.
- Purpose/reason, creation/effective time, mandatory expiry, status and review metadata.
- Grantor, revocation actor/time, approval/step-up reference, correlation ID and immutable audit reference.

Lifecycle rules:
1. Only an active Owner may create, change or revoke an Admin delegation, and only within that Owner's authority.
2. Grant, material scope change and revocation require fresh A2 assurance under D-021 and a durable audit event.
3. Every delegation must have an explicit expiry; no permanent or indefinite delegation. A delegation is invalid outside its exact scope and after expiry.
4. Delegations are non-transitive: an Admin cannot delegate, subdelegate, copy or use one capability to grant another. An Admin cannot grant authority to itself or another Admin.
5. The grantor cannot delegate a capability it does not possess. A delegation cannot override Owner-only actions, D-016 audit export, D-018 ownership recovery, D-017 support boundaries, D-014 revocation, D-021 assurance, retention/legal holds or D-023 lineage.
6. Suspension/revocation of the grantee's organisation membership, Owner authority loss, delegation expiry or explicit revocation invalidates the delegation. The system must re-check delegation state at each protected action; no stale authorization cache may exceed D-014.
7. A delegated capability is limited to the named action. For example, external invitation does not include ShareGrant creation/modification/revocation; audit:read does not include audit export; contract-data export does not include membership or retention administration.
8. Any renewal is a new or explicitly renewed Owner decision with fresh A2 and audit evidence; no silent auto-renewal.

D-008, D-016 and D-025 continue to define which capabilities may be delegated. This section defines their common lifecycle, not a new list of delegable capabilities.

### 17.23.6 RA-06 — Privileged support grant, audit visibility and derived resources

**Approved resolution:** Implement D-017 as a distinct just-in-time SupportAccessGrant domain. It never creates an organisation membership, customer role, customer session or impersonated identity.

A grant binds the named platform operator, a different authorised platform approver, verified ticket, documented purpose, exact tenant, exact resources and actions, customer Owner approval where required, approval evidence, start time, expiry no later than 60 minutes, status and revocation state. Routine renewal requires fresh approvals and a new audit event. The named support operator must complete fresh A3 phishing-resistant step-up, normally within five minutes, bound to the support grant, tenant, resources and intended actions; platform approvers must separately satisfy the privileged approval controls. Support access is denied by default and checked on every request; expiry/revocation terminates active support sessions and dependent access under D-014.

- Default access is operational metadata and diagnostics only; exclude contract contents, credentials, tokens and unnecessary personal data.
- Customer-confidential content requires explicit recorded approval by an authorised Owner for the named ticket, operator, resources and purpose, plus separate platform dual-control approval. Content access is read-only. Download/export, mutation, deletion, sharing, membership administration, permission changes and policy changes are not granted.
- The support grant enumerates each permitted resource/action. Approval for a document does not imply approval for chats, messages, citations, comparisons, research, exports or other derived artifacts.
- For a derived artifact, D-023 applies: the grant must name the exact artifact and its required source resources, and support authorization must cover the artifact and every required source. If any source is outside the grant or no longer available under the approved support scope, deny the complete derived artifact.
- Support cannot approve its own request, use a customer account, act as the customer, perform customer-only actions or use support access to bypass Owner/tenant/resource policy.
- The tenant-facing audit view includes support request, approval/denial, operator identity, ticket reference, purpose category, tenant/resource identifiers, action, start/stop, expiry, renewal, revocation and outcome. It excludes platform secrets, internal security notes, other-tenant information and unnecessary personal data. D-016 governs who can read/export the tenant audit view; D-022 governs integrity and retention.
- Platform-internal audit retains the additional approval and operational evidence required for oversight, separately access-controlled and without duplicating customer content.

### 17.23.7 RA-07 — Exceptional legal/active-incident support procedure

**Approved resolution:** Exceptional access without prior customer Owner approval is permitted only under a separately governed, documented legal-compulsion or active-security-incident procedure. It is not a general break-glass support feature and cannot be used for convenience, ordinary troubleshooting, customer delay or provider support requests.

Minimum procedure:
1. Record the legal instrument/obligation or active incident, necessity, urgency, affected tenant, exact resources, exact actions, expected harm avoided, alternatives considered and why prior Owner approval cannot be obtained without violating law or materially compromising the incident response.
2. Obtain approval from two distinct authorised platform approvers, neither of whom is the requesting operator. The operator must complete fresh A3 phishing-resistant step-up, normally within five minutes, bound to the exact exceptional grant and action scope; each approver must authenticate and record their independent decision. Where legally relevant, obtain Legal/Privacy review or record why it cannot be obtained before action. No single operator can self-authorise.
3. Issue a separate exceptional SupportAccessGrant bound to the named operator, case, tenant, minimum resources/actions and short duration, never exceeding D-017's 60-minute maximum. Any renewal requires fresh two-person approval and a new audit event.
4. Limit activity to the documented necessity. Read-only access is the default. Customer permission changes, ownership changes, export, deletion, sharing and impersonation remain prohibited. Any platform containment action outside ordinary customer authorization must be governed by a separate incident-response authority and must not be disguised as customer support access.
5. Record all access and denied attempts in the tamper-evident platform audit trail. Preserve the legal/incident evidence, approvals, exact resource/action list, timestamps, results and reasons without copying customer content into general logs.
6. Notify the organisation Owner through an established channel as soon as legally and operationally permissible; document any delay or prohibition and the authority for it.
7. Complete an independent post-event review, including necessity, scope, actions, notification, data accessed, policy deviations and corrective actions. The review must be recorded and attributable to personnel other than the requesting operator.
8. If the legal basis, active-incident necessity, approvers, scope or audit capability cannot be established, deny access and escalate through the approved legal/security governance route.

This procedure is approved as a design requirement, not a statement that ContractLens currently has legal authority, operational capability or a validated incident-response process to perform exceptional access. It must be reconciled with applicable law and customer contracts before operationalisation.

### 17.23.8 Consolidated authorization decision rule

For every protected request, the authorization service must evaluate the intersection of all applicable conditions:

1. Verified active principal and session; valid provider token and exact issuer/subject binding.
2. Active organisation membership for the requested tenant, or a separately authorised external ShareGrant/SupportAccessGrant principal path.
3. Server-resolved workspace context; client-supplied tenant/workspace/resource IDs are selectors only.
4. Exact resource ownership and parent-child relationship integrity.
5. Role permission for the operation, plus any separately delegated capability or resource grant.
6. Resource state, document ACL, recipient verification, grant scope, expiry and revocation.
7. Retention, deletion, legal hold and lifecycle restrictions.
8. D-023 parent/required-source lineage for every derived artifact, citation, comparison, research result, message and export.
9. D-021 A2/A3 assurance, freshness, factor and operation binding where required.
10. D-014 session/permission revocation and cache/stream revalidation limits.
11. For platform support, a separate valid SupportAccessGrant and D-017/D-022 controls; no customer-role fallback.

Any missing, ambiguous, stale, inconsistent or failed condition results in denial. No role, provider claim, client ID, URL, cached response, prior generated quotation, support ticket or approval record alone grants access.

### 17.23.9 Consolidated acceptance matrix

| Test family | Required negative and positive cases |
|---|---|
| Identity and tenant | Unauthenticated, wrong issuer/subject, cross-tenant selector, suspended membership and stale session deny; active member in the selected organisation resolves only that organisation's default workspace |
| Admin membership | Admin can inspect existing non-Owner membership and perform permitted suspension/revocation; cannot invite/create, elevate, assign Admin/Owner, alter self or remove final Owner |
| Workspace | Client cannot choose another organisation's workspace; membership revocation removes derived workspace eligibility; future multi-workspace paths remain disabled until separately approved |
| Document visibility | Creator and Owner read within approved scope; Member/Admin require exact internal resource grant; Reviewer requires assignment; resource grant cannot cross tenant/workspace or override higher-level deny |
| Internal sharing | Admin sharing authority is independently checked; Member link/notification does not create access; grant revocation denies within D-014 limits |
| External collaborator | Recipient sees only exact in-app document read scope; no binary download, export, chat, message, citation, analysis, research, tenant discovery or onward share |
| Derived lineage | Every required source is checked; loss of any source denies complete artifact and invalidates caches/streams under D-014 |
| Delegation | Wrong capability, scope, grantee, expired/revoked grant, self-grant, subdelegation and privilege escalation deny; A2 and audit are mandatory |
| Support | No standing access or impersonation; routine support requires ticket, separate operator/approver, exact scope, expiry and A3 operator step-up; content requires Owner plus platform approval; no write/export/membership/policy actions |
| Exceptional support | No access without documented legal/incident basis, two distinct approvers, exact scope, A3 operator step-up, 60-minute maximum, audit and notification/review obligations |
| Audit | Tenant sees its own support/delegation events; Admin audit:read cannot export; audit queries/exports are themselves recorded; no platform secrets or other-tenant events leak |
| Derived export/cache/stream | Source permission, artifact permission, export permission, assurance and revocation are rechecked at creation and use; no cache, temporary file, URL or active stream bypasses denial |

### 17.23.10 Final design disposition

RA-01 through RA-07 are approved design policy. Section 17.22 remains the historical record of the issues that prompted this resolution; its open-item disposition is superseded by this approved Section 17.23 and is not deleted from the decision history.

The approved policy is internally consistent with D-007, D-008, D-014–D-018, D-021–D-023 and D-025. It does not resolve D-020 provider selection or its evidence gates, and does not authorise implementation, schema changes, tests, vendor outreach, accounts, environments, deployment or production access. P0 remains frozen.

## 17.24 Consolidated authorization model and final P1-A consistency review

**Review date:** 2026-12-06  
**Review status:** Final authorization-policy consistency review completed after explicit approval of RA-01–RA-07 on 2026-12-06. No direct policy contradiction remains across the approved D-007–D-025 baseline. P1-A Design 1.0 remains pending complete-design approval because D-020 provider selection/evidence gates remain OPEN.  
**Review scope:** D-007–D-025, architecture Sections 4, 6–9, 17.15–17.23 and the D-025 role/action matrix. No implementation or test execution.

### 17.24.1 Consolidated authorization model

The authorization design is a deny-by-default intersection of principal, tenant, workspace, resource, operation, grant/delegation, lifecycle, lineage, assurance and revocation controls. It is not a role-only decision.

**Request evaluation sequence:**
1. Validate the session and token against the configured issuer, client/audience policy, signature, algorithm, expiry and environment. Resolve the immutable provider issuer/subject to one internal ContractLens principal.
2. Establish the principal type: ordinary customer user, external collaborator with a ShareGrant, or platform support operator with a SupportAccessGrant. These principal domains do not substitute for one another.
3. Resolve the active organisation from trusted server-side context and verify active membership. Client tenant/workspace/resource identifiers are selectors only.
4. Resolve the organisation's single default workspace for the initial D-007 release. The client cannot create, choose or substitute a workspace outside the principal's active organisation context.
5. Resolve the resource through a tenant/workspace-scoped query and validate every parent-child relationship (Document→Chunk, Document→Chat, Chat→Message, Message→Citation and derived artifact→all required sources).
6. Evaluate the role's operation permission and any separately required resource grant or Owner delegation. No capability implies another.
7. Check recipient identity, grant/delegation scope, status, expiry and revocation; apply document visibility, resource state, retention and legal-hold constraints.
8. For derived resources, enforce D-023 against the parent and every required source. A missing source permission denies the complete dependent artifact.
9. Require D-021 A2/A3 step-up, freshness, factor and operation/resource binding for sensitive/privileged actions.
10. Apply D-014 revocation and revalidation to sessions, grants, delegations, caches, streams, downloads and active work.
11. For platform support, require the independent support grant and D-017 approvals; never fall back to customer role or impersonation.
12. Commit required D-022 audit events for security-critical changes and record relevant allow/deny outcomes without copying customer content or secrets.

Any absent, invalid, stale, ambiguous or inconsistent condition denies the request. The decision must be enforced at shared service/data-access boundaries, not only in UI, middleware or route-specific role checks.

### 17.24.2 Consolidated principal and role boundaries

| Principal/role | Baseline authority | Explicit exclusions and independent conditions |
|---|---|---|
| Organisation Owner | Organisation governance and membership; read tenant documents within its default workspace; manage internal resource grants; approved external invitations and ShareGrants; tenant audit read/export; contract-data export | D-014, D-021, D-023, D-022, retention/legal hold and D-018 always apply; cannot use Owner role to bypass evidence or recovery controls |
| Admin | Read authorised resources; create documents; workspace configuration and bounded membership administration; internal resource-sharing administration within policy | No Owner transfer/final-Owner removal, member creation/invitation, role elevation, self-grant or onward delegation by implication; external invitation, each ShareGrant lifecycle action, contract export and audit:read require separate Owner delegation; audit export remains Owner-only |
| Member | Create/upload documents; read own created documents and other documents with explicit resource access; Q&A/comparison/research only over independently authorised sources; notify/link colleagues already authorised for the exact document | No new access grant, membership/policy administration, metadata update by default, delete, export or external sharing |
| Reviewer | Read/review exact assigned resources and permitted review actions | No general workspace discovery, upload, metadata update, deletion, message generation, sharing, audit or onward access by default |
| External Collaborator | In-app read of exact document content under a current recipient-bound ShareGrant, as defined by RA-04 | No membership, tenant/workspace discovery, binary download/export, chat/message/citation/analysis/research, derived artifact or onward sharing by implication |
| Platform support operator | Exact operational metadata or approved read-only customer-content scope under a time-limited SupportAccessGrant | Separate platform principal; no customer role, impersonation, standing access, write/export/delete/share/membership/policy actions; A3 step-up and D-017 approvals mandatory |

The Owner and creator read defaults in this table are the approved RA-03 semantics. Admin's ability to administer an ACL does not itself confer read access to the governed document.

### 17.24.3 Capability and grant separation

The following are separate authorization capabilities or grant types and must never be inferred from one another:

- Internal membership read/administration versus membership creation/invitation and role/privilege assignment.
- External-counterparty invitation.
- External ShareGrant creation, modification and revocation.
- Internal document read grant versus document update/delete.
- Contract-data export versus audit read and audit export.
- Audit read versus audit export; D-016 reserves export to Owner.
- External in-app document read versus original-file download/export.
- Derived-artifact access versus source-document access; D-023 requires independent lineage checks.
- Owner delegation versus customer membership or platform support authority.
- Routine SupportAccessGrant versus exceptional legal/active-incident SupportAccessGrant.
- Ownership recovery under D-018 versus provider credential recovery or support access.

Every capability is checked at use time and is limited by principal, tenant, workspace, resource, operation, expiry and revocation state.

### 17.24.4 Step-up and revocation consistency

- A2: fresh session-bound MFA, normally within ten minutes, for sensitive actions including external ShareGrant lifecycle, membership/delegation changes, export and organisation security/access changes.
- A3: fresh phishing-resistant verification, normally within five minutes, for privileged actions including ownership transfer/recovery, MFA reset/removal, high-impact security authority changes, exceptional account recovery and platform-support access.
- Support operator A3 is bound to the exact SupportAccessGrant, tenant, resources and intended action scope. Platform approvals are separate and independently authenticated; Owner approval for customer content remains an additional requirement, not a substitute for A3 or platform dual control.
- Invalidate assurance on session termination/revocation, factor reset/removal/compromise, recovery, identity-link change, membership/authority suspension or material security change.
- D-014 remains controlling: authorization caches no longer than five seconds, active streams/downloads revalidate at least every five seconds, and global denial within 30 seconds after successful revocation commit. No provider event or token expiry alone substitutes for local denial enforcement.

### 17.24.5 Final consistency findings

| Review dimension | Result | Reason |
|---|---|---|
| Principal and identity binding | Consistent at design level | Provider identity maps to internal principal; provider roles/claims do not grant tenant access |
| Organisation/tenant boundary | Consistent at design level | Tenant is authoritative; client identifiers are selectors only |
| Workspace model | Consistent under approved RA-02 | One server-resolved default workspace per active organisation membership; multi-workspace deferred |
| Role/action matrix | Consistent under approved RA-01/03 | Capability separation and bounded Admin; document visibility defaults are now approved |
| External collaborator | Consistent under approved RA-04 | Exact recipient/resource/action grant; no implied tenant or derived access |
| Delegated Admin authority | Consistent under approved RA-05 | Owner-issued, scoped, expiring, A2-protected, non-transitive and revocable |
| Privileged support | Consistent under approved RA-06/07 | Separate platform principal/grant, dual control, Owner approval for content, A3, time limit and audit |
| Derived-resource lineage | Consistent | D-023 intersects parent and all required sources; applies to external and support paths |
| Audit and governance | Consistent | D-016/D-022 preserve tenant visibility, export separation, integrity and retention |
| Recovery and ownership | Consistent | D-018 remains separate; neither Admin nor support can assume ownership |
| Provider-specific identity assurance | Not yet proven | D-020 remains OPEN; token, SSO, MFA, recovery, revocation, residency, contract and operational gates remain incomplete |
| Implementation evidence | Not yet proven | Route-level negative/positive tests, exact-stack integration, data-model enforcement and production-independent evidence remain outstanding |

### 17.24.6 Final P1-A disposition

**Authorization architecture:** Final design-policy consistency pass. No unresolved contradiction has been identified between the approved RA-01–RA-07 policy and the approved D-007–D-025 controls.

**Approval dependency:** RA-01–RA-07 were explicitly approved by the product owner on 2026-12-06 and are incorporated as normative policy without changing D-025's role/action catalogue.

**P1-A overall:** Design 1.0 baseline consolidated; complete-design approval remains outstanding. D-020 identity-provider selection and evidence gates remain OPEN. No provider is selected. This review does not mark provider gates PASS, certify legal/privacy compliance or claim implementation readiness.

**Implementation boundary:** No source/schema/database changes, tests, staging connections, vendor outreach, provider/account/environment changes, deployment or production access were performed or authorised. P0 remains frozen.


## 26. P1-A Design 1.0 consolidation and RA-01–RA-07 approval record — 2026-12-06

**Baseline status:** Consolidated Design 1.0 baseline; complete-design approval remains pending.  
**Product-owner approval:** RA-01 through RA-07 explicitly approved on 2026-12-06. Sections 17.23 and 17.24 are normative policy and the final authorization-policy consistency record. D-025 remains approved and unchanged; the clarifications define its resource-access and privileged-authority enforcement semantics.

### 26.1 Normative approved policy set

The consolidated P1-A baseline includes D-007–D-008 and D-014–D-025, with D-019 limited to a conditional provider-candidate preference and D-020 still open; D-021 authentication assurance; D-022 audit-event catalogue, integrity and retention; D-023 resource lineage; D-024 legacy-record ownership/reconciliation; D-025 initial role/action matrix; Section 24 account linking; Section 25 data classification/customer-content lifecycle; and Sections 17.23–17.24 approved RA-01–RA-07 clarifications and consolidated authorization model.

### 26.2 Remaining P1-A gates

D-020 remains OPEN. No provider is selected. Mandatory provider gates include exact A1 token/session validation, A2/A3 factor-specific evidence, enterprise SSO assurance, D-014 revocation behaviour, tenant-isolation evidence, exact Next.js 16.3.6/Vercel compatibility, residency, DPA/subprocessors, backup/restore/portability, support/SLA, recovery compatibility and comparable commercial evidence. Public documentation is not staging acceptance or contractual proof. Vendor outreach, provider accounts, procurement, contracts, paid plans and staging tests remain unauthorised unless separately approved.

The route-level positive/negative acceptance matrix is specified but not executed. No technical control is claimed as implemented or verified. P0 remains frozen; P0-R02 is an implementation/backfill dependency and must not be reopened as part of this design-only consolidation.

### 26.3 Complete-design approval boundary

This consolidated Design 1.0 baseline is ready for product-owner review, but it is not approved as a complete P1-A design until the D-020 selection/evidence gate is resolved or the product owner explicitly accepts a documented bounded provider limitation and revised decision, and then explicitly approves the complete Design 1.0. No implementation, schema/migration, database, source, dependency, provider, account, environment, secret, deployment or production changes are authorised.

## 27. D-020 consolidated provider-evidence closure register and decision boundary — 2026-12-06

The controlling per-gate D-020 register is provider worksheet Section 15. It reconciles all 13 IDP gates, WorkOS/Auth0 evidence, evidence ownership, exit conditions and authorisation dependencies. No gate is PASS for either provider: each candidate has six PARTIAL gates (IDP-02, IDP-03, IDP-04, IDP-07, IDP-08, IDP-11) and seven OPEN gates (IDP-01, IDP-05, IDP-06, IDP-09, IDP-10, IDP-12, IDP-13).

### 27.1 Gate ownership

- **Provider-owned written evidence:** IDP-01 token/issuer and key behaviour where public docs are ambiguous; IDP-02/03 factor and recovery semantics; IDP-04 per-connection SSO assurance; IDP-05 event/revocation semantics and applicable commitments; IDP-07 full processing/residency footprint; IDP-08 executed DPA, subprocessors, AI/deletion/transfer terms; IDP-09 backup/restore/portability commitments; IDP-11 applicable SLA/support; IDP-12 comparable B2B quotes; IDP-13 recovery proofing/reset/support semantics.
- **ContractLens-owned evidence:** IDP-01 exact token configuration and negative validation; IDP-02/03 assurance-record binding/freshness/replay/invalidation; IDP-04 trusted per-connection claim mapping; IDP-05 local deny/cache/stream/global revocation; IDP-06 tenant/workspace authorization and route/data isolation; IDP-09 export/restore rehearsal; IDP-10 exact Next.js 16.3.6/Vercel compatibility; IDP-13 D-018 separation and recovery-bypass rejection.
- **Product-owner/legal/operations decisions:** IDP-07 data-location acceptance; IDP-08 DPA and processor risk acceptance; IDP-11 operational SLA/support fit; IDP-12 workload assumptions and cost acceptance; final residual-risk disposition and provider selection.

### 27.2 Gate status

| Gate family | WorkOS | Auth0 | Current disposition |
|---|---|---|---|
| A1 token validation (IDP-01) | OPEN | OPEN | Public token profiles documented; exact ContractLens configuration and negative tests absent |
| A2/A3 and SSO (IDP-02–04) | PARTIAL | PARTIAL | Mechanisms documented; factor-specific, session/action-bound and per-connection proof absent |
| D-014 revocation (IDP-05) | OPEN | OPEN | Provider mechanisms documented; local denial and latency acceptance absent |
| Tenant/workspace isolation (IDP-06) | OPEN | OPEN | Source review and target matrix exist; no implementation or tests |
| Residency/DPA (IDP-07/08) | PARTIAL | PARTIAL | Public materials reviewed; binding service-specific commitments and acceptance absent |
| Backup/restore/portability (IDP-09) | OPEN | OPEN | Responsibility, RPO/RTO and restore evidence incomplete |
| Exact-stack compatibility (IDP-10) | OPEN | OPEN | Next.js 16 documentation exists; ContractLens exact-stack staging test not performed |
| SLA/support (IDP-11) | PARTIAL | PARTIAL | Public tier descriptions only; applicable order-form commitments absent |
| Commercial fit (IDP-12) | OPEN | OPEN | No approved workload assumptions or comparable 12/36-month B2B quote |
| D-018 recovery compatibility (IDP-13) | OPEN | OPEN | Public recovery behaviour reviewed; written assurances and ContractLens bypass tests absent |

### 27.3 D-020 closure order and authorisation boundary

1. Continue only read-only public-evidence reconciliation and internal design/assumption preparation.
2. Obtain product-owner approval of representative workload/segment assumptions before quote comparison.
3. Obtain separate explicit authorisation before any vendor outreach, support/sales request, quote request, DPA negotiation or procurement communication.
4. Obtain separate explicit authorisation and an isolated test plan before provider account/connection creation or staging tests.
5. Obtain separate implementation authorisation before source/schema/dependency/secret/environment/deployment changes.
6. Only after evidence review, mark each gate PASS, FAIL or a formally accepted bounded exception with rationale, owner, compensating controls and review date. Then present the provider-selection decision and complete P1-A Design 1.0 for explicit approval.

**Current result:** D-020 remains OPEN; no provider is selected; no IDP gate is PASS. This register does not authorise vendor outreach, staging, provider accounts/connections, implementation, procurement, contract execution or production changes. P0 remains frozen.

## 28. P1-A no-numbers provider commercial workload assumptions baseline — 2026-12-06

The internal qualitative provider commercial workload baseline is maintained in `docs/product-vision/P1_A_PROVIDER_COMMERCIAL_WORKLOAD_ASSUMPTIONS.md` and was approved by the product owner on 2026-12-06. It provides one provider-neutral comparison frame for the approved segment priorities: mid-sized organisations and large enterprises are primary; small law firms remain secondary.

The baseline defines tenant/identity populations, authentication and session patterns, SAML/OIDC federation, Directory Sync/SCIM, MFA/passkeys/A2/A3, domains/environments, audit/logging, residency/DPA, support/SLA, backup/recovery/portability, qualitative routine/peak event patterns and quote-normalisation rules. It deliberately contains no numeric workload quantities, budget, forecast, capacity ceiling or customer commitment.

Existing P0 capacity scenarios are synthetic and unvalidated; they are not silently adopted as P1-A commercial quantities. The blank numeric input template is `docs/product-vision/P1_A_PROVIDER_COMMERCIAL_NUMERIC_ASSUMPTIONS_SCHEDULE.md`; any numeric entry requires separate evidence provenance and explicit product-owner approval. IDP-12 remains OPEN for WorkOS and Auth0. No vendor outreach, quote request, provider connection, staging test, procurement, implementation or production activity is authorised. D-020 remains OPEN; P0 remains frozen.


**Approval clarification:** Product-owner approval covers the qualitative workload baseline only. No numeric workload, budget, forecast, capacity or provider pricing assumptions are approved. The blank controlled numeric schedule is a documentation template, not an instruction to populate unsupported values.

## 29. Product-owner free-only identity direction and revised implementation path — 2026-12-06

**Product-owner direction:** Only free packages/services may be used. Do not purchase or activate a paid identity-provider plan, connection, managed infrastructure add-on or upgrade. If a required capability cannot be delivered safely without payment, defer that capability and continue development without it.

### 29.1 Managed provider disposition

WorkOS and Auth0 managed production plans are **NOT SELECTED**. WorkOS AuthKit user management and staging are available without charge, but production SSO and Directory Sync connections are charged per connection. Auth0 Free publishes five organisations and one Enterprise Connection; this does not cover the approved base-case forecast of seven organisations and three SSO connections. The previous WorkOS/Auth0 public-price comparison is retained as historical evidence only and is no longer an active procurement path.

D-020's managed-provider selection activity is therefore **CLOSED FOR THE CURRENT RELEASE SCOPE AS DEFERRED / NO MANAGED PROVIDER SELECTED**. This is not a PASS of any WorkOS/Auth0 IDP gate and is not an acceptance of their paid terms. Reopen only if the product owner later changes the free-only direction.

### 29.2 Free self-hosted framework direction

Use the free, MIT-licensed Better Auth packages as the self-hosted application authentication framework, subject to compatibility and security preflight:

- `better-auth` for core authentication and session lifecycle.
- `@better-auth/sso` for self-managed OIDC and SAML 2.0 customer connections.
- `@better-auth/scim` for inbound SCIM 2.0 provisioning.
- The Better Auth Organization plugin may be used only after its organisation/membership semantics are reconciled with the approved ContractLens tenant/workspace model.

The core and SSO/SCIM packages are MIT-licensed. This is a software-library decision, not selection of a managed identity provider. Better Auth Infrastructure is paid and expressly excluded. The open-source SSO/SCIM plugins permit operator-managed connections; customer self-service SSO onboarding is deferred because the official documentation places that capability under Better Auth Infrastructure.

Official references:
- https://github.com/better-auth/better-auth
- https://www.npmjs.com/package/@better-auth/sso
- https://www.npmjs.com/package/@better-auth/scim
- https://better-auth.com/docs/adapters/prisma
- https://better-auth.com/docs/plugins/sso
- https://better-auth.com/docs/plugins/scim

### 29.3 Required architecture constraints

The free-only direction does not relax D-007–D-025 or the approved RA-01–RA-07 rules. ContractLens remains authoritative for user-to-tenant identity mapping, organisation membership, workspace membership, roles, permissions, resource lineage, audit, recovery and revocation. SSO identities must be bound by issuer plus subject; email/domain alone never merges identities or grants membership. SCIM provisioning does not create a sign-in method or application permission; provisioning lifecycle must be separately mapped to ContractLens membership and session invalidation.

The SSO plugin's provider-registration path must be restricted to authorised ContractLens operators, with domain verification, tenant binding, audit, secret rotation and mutation controls. The SCIM plugin supports multiple isolated connections but requires native interactive database transactions. The exact Prisma 7.10/PostgreSQL adapter must be proven to satisfy this before SCIM is enabled. Better Auth defaults or plugin roles may not override the approved ContractLens role/action matrix.

### 29.4 Cost boundary

MIT licence fees are zero; total operating cost is not thereby zero. Existing hosting/database limits, transactional email, SMS, support, monitoring, backup/recovery and customer IdP licensing remain separate costs. No paid email/SMS provider, Better Auth Infrastructure, managed identity provider, audit/log drain or infrastructure upgrade may be introduced. If no safe no-cost delivery method exists for an email-dependent workflow, defer that workflow and use only a separately approved secure bootstrap/recovery design.

### 29.5 Revised P1-A closure and development sequence

The prior WorkOS/Auth0-specific IDP evidence matrix is historical for this release scope. Replace it with a Better Auth self-hosted acceptance matrix covering A1 token/session validation; A2/A3 factor-specific proof and freshness; OIDC/SAML connection trust; D-014 local revocation; tenant/workspace isolation; D-018 recovery; D-021 assurance; D-022 audit; D-023 lineage; SCIM deprovisioning; backup/restore and exact-stack compatibility.

The implementation plan is `P1_A_FREE_ONLY_AUTHENTICATION_IMPLEMENTATION_PLAN.md`. Its sequence is read-only compatibility preflight, core authentication/session foundation, tenant/resource authorization, assurance/audit/recovery, optional operator-managed SSO/SCIM, then release acceptance.

**Current implementation blocker:** the inspected `main` source has no authentication/session package or user/organisation/membership/permission models. Root `AGENTS.md` requires version-matched local Next.js documentation review before source edits. The P0 freeze, existing database/migration inconsistency, isolated non-production database requirement and explicit P1-A complete-design approval boundary remain in force. This decision authorises the free-only design/preflight path; it does not assert package installation, migration, test or source implementation has occurred.

**Disposition:** free-only self-hosted Better Auth path selected for detailed implementation design; WorkOS/Auth0 managed plans NOT SELECTED; Better Auth Infrastructure NOT USED; self-service SSO deferred; P1-A revised design approval and F0 preflight remain outstanding.
