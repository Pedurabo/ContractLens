# P1-F3 — Workflow Integration Detailed Baseline

**Status:** Approved baseline  
**Version:** 1.0  
**Approval date:** 7 December 2026  
**Phase:** P1-F3 — Workflow Integration  
**Predecessor:** P1-F2 — Tenant and Resource Authorization (accepted)  
**Implementation status at approval:** Not started

## 1. Approval and authority

The product owner approved this baseline on 7 December 2026. It governs P1-F3 scope, architecture principles, sequencing, dependencies, acceptance criteria and controls.

Approval authorizes implementation within this baseline, beginning with the shared F3 foundation and W1 document ingestion. It does not authorize production deployment, production/shared database changes, infrastructure changes, migration-history changes, or removal of any HTTP 503 gate. Each operation requires its own acceptance evidence and separate explicit enablement approval.

P0 remains frozen indefinitely unless explicitly unfrozen. PR #1 remains open, draft and unmerged. Preserve all .vercel/ contents and unrelated working-tree changes; never stage .vercel/.

## 2. Purpose and outcomes

P1-F2 established trusted identity/session resolution and tenant/resource authorization. P1-F3 reconnects application workflows to that foundation so authorized users can ingest documents and perform supported analysis without weakening tenant isolation, document-level authorization, auditability or source traceability.

Every accepted workflow must resolve identity from trusted server-side session state; establish authorized organization/workspace context; authorize every document and related resource before protected access; prevent unauthorized content reaching retrieval or providers; persist outputs with verified ownership and source lineage; produce required audit events; handle failure, revocation and concurrency safely; and remain gated until separately enabled.

## 3. Scope and operation inventory

| Work package | Scope | Current gate / target |
|---|---|---|
| F3 foundation | Shared trusted context, authorization, lineage, audit, error and idempotency contracts | Does not enable endpoints |
| W1 Document ingestion | Secure upload, tenant-bound registration, processing, failure handling and safe availability | Upload remains HTTP 503 until separately approved |
| W2 Single-document chat | Authorized retrieval, provider execution, persisted messages and verified citations | HTTP 503 until separately approved |
| W3 Multi-document chat | Independent authorization of every source and complete source-set lineage | HTTP 503 until separately approved |
| W4 Document comparison | Authorization of every source and traceable comparison output | HTTP 503 until separately approved |
| W5 Document research | Authorized source scope, controlled document tools, bounded execution and verified evidence | HTTP 503 until separately approved |
| W6 Chat stopping | Resolve persisted operation relationships and authorize cancellation | HTTP 503 until separately approved |
| W7 Document deletion | Lifecycle, retention, audit, derived-data and recovery policy | Deferred; HTTP 503 remains |

Explicit non-goals: P1-F4 hardening; P1-F5 release readiness; reopening P0; changing PR #1 status; production deployment/traffic; shared or production DB changes; infrastructure or migration-history changes; broad UI redesign; bypassing authorization; and enabling an operation solely because implementation or unit tests pass.

## 4. Mandatory design principles

### 4.1 Server-derived identity and tenant context
Resolve the principal from trusted server-side session state. Client-supplied user IDs, organization/workspace IDs, roles, permissions or membership claims are not proof of authorization. Organization/workspace IDs may be selectors only; the server independently establishes access.

### 4.2 Authorization before protected access
Authorize before reading document contents, retrieving chunks/embeddings, invoking an AI provider with document-derived content, creating comparisons, running research tools, returning protected history/citations, or controlling persisted workflows. Authorization after protected access is insufficient.

### 4.3 Complete server-verified lineage
Persist trusted relationships establishing organization/workspace ownership, initiating principal, authorized documents and versions where applicable, chat/message/comparison/research relationships, and citation/evidence sources. Validate client-supplied relationships server-side.

### 4.4 Tenant isolation and fail-closed behavior
Prevent cross-tenant access to documents, chunks, messages, citations, comparisons, research results and workflow state. Missing identity, authorization, lineage or required state stops the operation. No less-restrictive fallback is permitted.

### 4.5 Auditability and consistency
Record security-relevant decisions and workflow outcomes without logging document contents, credentials, session secrets or unnecessary sensitive payloads. Reuse F2 audit conventions. Do not rely on process-local caches as the authorization source of truth. If caching is used, define and test invalidation and revocation. Define authorization consistency for long-running work.

## 5. Target request lifecycle

Reuse the accepted F2 authorization foundation; do not introduce a parallel authorization system.

Every protected request: (1) validate request shape; (2) resolve principal from trusted session; (3) resolve organization/workspace context; (4) verify membership and permissions; (5) resolve target resources; (6) verify relationships and lineage; (7) record required authorization decision; (8) execute workflow; (9) persist output and lineage transactionally where feasible; (10) record completion/failure; (11) return only authorized data.

Logical architecture: client → trusted request/session boundary → authorization and resource resolution → workflow services → protected data services, with controlled provider/tool boundaries and correlated audit/telemetry. This is a target model, not an assertion that every concern already exists as a separate module.

## 6. Workflow designs and acceptance

### W1 — Document ingestion
Authenticate and authorize organization/workspace; validate metadata, type and size; create tenant-bound registration; accept file through approved storage; process; associate chunks/derived records with trusted document and tenant; record state/audit; expose only after readiness and integrity checks.

Acceptance: authorized upload succeeds; unauthorized/cross-tenant registration is denied; client tenant/owner tampering cannot change ownership; document/chunk/processing ownership remains consistent; retries are idempotent or produce defined conflict; failed/interrupted processing is not marked ready; workers verify trusted registration rather than trusting queued tenant identifiers; multi-instance processing preserves authorization; audit avoids file contents.

### W2 — Single-document chat
Authenticate; resolve and authorize document; verify readiness; retrieve only its chunks; construct provider input from authorized retrieval; invoke provider; validate citations; persist messages, response and citation relationships; return verified references.

Acceptance: authorization precedes retrieval/provider call; unauthorized requests do not retrieve or invoke provider; retrieval is constrained to authorized source; response/citations have correct lineage; history rechecks parent authorization; provider failure or invalid citations cannot produce falsely complete evidence-backed output; audit distinguishes denial, failure and completion.

### W3 — Multi-document chat
Independently resolve and authorize every source before retrieving any content. Baseline behavior is atomic source authorization: if any requested source is missing, inaccessible or has invalid lineage, reject the entire request. Do not silently drop inaccessible sources and continue.

Acceptance: no source is authorized by another; mixed authorized/unauthorized lists fail atomically; no content reaches provider until all checks pass; complete source set is persisted; citations identify actual sources; revocation follows defined consistency point; unauthorized metadata is not leaked.

### W4 — Document comparison
Authenticate and resolve workspace; validate source set/options; independently authorize all documents; verify readiness/integrity; retrieve authorized content; execute comparison; validate evidence; persist comparison/source relationships; authorize result retrieval.

Acceptance: all sources authorized before comparison; missing/unauthorized sources fail closed; output links to all contributing documents; evidence maps to valid sources; retries do not create ambiguous lineage; history rechecks authorization; provider failure does not leave false success.

### W5 — Document research
Authenticate and authorize initial source scope; establish server-controlled research context; revalidate every document tool operation against that scope; enforce execution limits; validate evidence/citations; persist research run, sources, state and evidence; reauthorize stored-result retrieval.

Acceptance: provider/client identifiers cannot expand scope; every tool operation is source-constrained; invalid tool requests fail closed; output distinguishes supported evidence from unsupported conclusions; source/evidence lineage is persisted; limits, timeout and cancellation are defined; failures cannot create false completion.

### W6 — Chat stopping
Authenticate; resolve target through persisted chat/message/workflow relationships; verify parent/source authorization; authorize control; confirm stoppable state; request cancellation through controlled mechanism; persist outcome/audit; return truthful accepted/completed state.

Acceptance: cannot stop another tenant's or unauthorized user's operation; client message ID alone is insufficient; completed/nonexistent operations are not reported as stopped; repeated requests are consistent; completion/cancellation races have defined terminal state; lineage remains consistent.

### W7 — Document deletion (deferred)
No implementation or gate removal until a separate policy defines authorization, soft/logical/physical deletion, chunks/embeddings/citations/chat/comparison/research dependencies, legal retention/evidence preservation, audit tombstones, running workflow behavior, storage/database consistency, retries, partial failure and proof of deletion.

## 7. Sequencing and dependencies

Implement one work package at a time:
0. F3 shared foundation and contracts.
1. W1 document ingestion.
2. W2 single-document chat.
3. W3 multi-document chat.
4. W4 comparison.
5. W5 research.
6. W6 chat stopping.
Deferred: W7 deletion.

Before advancing, the current package must have scoped implementation complete, focused regression passing, positive/negative/cross-tenant tests passing, relevant multi-instance and revocation tests passing, audit and lineage evidence reviewed, no unresolved critical authorization defect, and acceptance evidence presented.

## 8. Error semantics and security boundaries

Preserve F2's established indistinguishable-not-found behavior for unrelated-principal denials where applicable. Distinguish unauthenticated, authorization denial, invalid lineage/state, validation failure and internal/provider failure without disclosing protected metadata.

For authorization failures, prove no protected document read, chunk retrieval, provider invocation, unauthorized persistence or successful workflow state occurred. Provider output is untrusted and cannot establish authorization, tenant ownership, document identity or lineage. Persistence derives ownership and relationships server-side. Use transactions or explicit recoverable states for multi-record workflows.

Audit records should include appropriate principal, action, resource identifiers, authorization result, timestamp and correlation/workflow ID. Avoid protected content and secrets. Define whether security-critical operations stop when required audit persistence fails.

## 9. Acceptance and regression test strategy

Every workflow requires unit, integration, HTTP and database-backed coverage appropriate to its boundary.

Minimum dimensions: positive authorization; missing/invalid session; unrelated principal; cross-tenant/workspace isolation; client ID/tenant/lineage tampering; invalid/missing lineage; revocation; multi-instance consistency; no protected read/provider call before authorization; correct ALLOW/DENY/failure/completion audit; provider/tool failure; duplicate requests/idempotency; revocation and completion/cancellation races; no information leakage.

Minimum regressions:
1. Authorized principal accesses authorized resource: allowed.
2. Unrelated principal attempts access: denied.
3. Client changes tenant selector: denied unless independently authorized there.
4. Cross-tenant document ID: denied before retrieval.
5. Invalid chat/document relationship: denied.
6. Authorized plus unauthorized source list: atomic rejection.
7. Subsequent request after revocation: denied.
8. Second application instance after revocation: same denial.
9. Provider failure: no false completed result.
10. Corrupt/missing lineage: fail closed.
11. Repeated unauthorized requests: no incremental leakage.
12. Gated operation: HTTP 503 remains.

Retain test names/results, CI run and commit SHA, HTTP/database acceptance evidence, provider spy/mock evidence, audit/lineage assertions and known limitations. Evidence must correspond to the exact commit reviewed.

## 10. Gate-lifting policy

HTTP 503 is a security boundary. For each operation independently: complete implementation; pass automated, HTTP, database and security regressions; review authorization ordering, lineage, audit, failure and concurrency; present exact operation/evidence; obtain separate explicit product-owner approval; change only that operation's gate and run focused regression proving other gates remain.

Implementation approval is not enablement approval. Approval to enable one operation does not authorize another.

## 11. Database and migration strategy

No migration or migration-history change is authorized by this baseline. Inspect and reuse current schema first. Assess only if necessary: ingestion status/idempotency, processing state, workflow execution state, multi-source relationships, comparison/research lineage, citation relationships, cancellation state and audit references.

Any proposed schema change must document the gap, why existing schema is insufficient, exact change, compatibility, existing-record handling, rollback/forward recovery, tests and shared/production impact. Obtain separate explicit approval before creating migration files or changing migration history. No production/shared DB execution is authorized.

## 12. Observability

Emit structured correlated events for request receipt, authentication, authorization, lineage validation, workflow start, provider/tool operation, persistence, completion/failure/cancellation. Useful fields include correlation/workflow ID, principal, organization/workspace, resource identifiers, workflow type, authorization result, state, provider outcome category, duration and failure category. Never log raw document text, secrets, tokens or unnecessary provider prompts.

## 13. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Authorization after retrieval | Enforce authorization before every protected read/provider call |
| Incomplete multi-source checks | Independently authorize every source; atomic rejection |
| Client-controlled lineage | Server-derive and validate relationships |
| Stale authorization cache | Define invalidation; test revocation across instances |
| Partial persistence | Transactions or recoverable state transitions |
| Provider output treated as evidence | Verify citations against authorized sources |
| Research scope expansion | Server-controlled tool scope and limits |
| Stop/completion race | Explicit state machine and concurrency tests |
| Premature gate removal | Separate per-operation enablement approval |
| Unplanned schema expansion | Schema-first assessment and separate approval |

## 14. Open decisions

Resolve against actual repository architecture before the affected workflow:
1. Authoritative upload storage path and current size/type constraints.
2. Canonical document processing states, retry rules and readiness definition.
3. Duplicate upload policy: deduplicate, version or separate registration.
4. Citation representation and document-version guarantees.
5. Provider retry and idempotency guarantees.
6. Revocation during long-running execution: terminate, stop using revoked sources, or finish from an authorized snapshot.
7. Research execution/token/tool-call/time limits.
8. Authoritative chat execution state and cancellation mechanism.
9. Deletion, retention and evidence-preservation policy.

Do not silently replace unresolved decisions with assumptions that weaken security.

## 15. Milestone completion

P1-F3 completes only when all approved in-scope workflows are individually implemented and accepted; authorization-before-access, tenant isolation and source lineage are proven; required audit and multi-instance/revocation/security tests pass; provider and concurrency failures are defined; evidence is tied to reviewed commits; no critical authorization/data-isolation defects remain; every enabled operation has separate explicit approval; and deferred deletion remains gated unless separately approved.

P1-F3 completion does not authorize P1-F4, P1-F5, production deployment or P0 changes.

## 16. Governance record

- P0: frozen indefinitely unless explicitly unfrozen.
- P1-F2: accepted and closed.
- P1-F3: approved baseline; implementation to proceed in sequence.
- P1-F4/P1-F5: not yet baselined.
- PR #1: open, draft and unmerged.
- .vercel/: preserve; never stage.
- Production/shared DB, infrastructure, deployment and migration history: separate explicit approval required.
- HTTP 503 gates: remain until individual acceptance and enablement approval.
- Local working tree: preserve unrelated changes; no destructive cleanup.

**Approval record:** Product owner approved the detailed P1-F3 baseline on 7 December 2026.
