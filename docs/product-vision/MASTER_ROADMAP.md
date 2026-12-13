# ContractLens Enterprise Platform — Master Roadmap

**Programme status (2026-12-13):** P0 is ADMINISTRATIVELY COMPLETE and INDEFINITELY FROZEN. P1-A Design 1.0 is APPROVED / CLOSED; F0 is COMPLETE / CLOSED; P1-F1 is COMPLETE within its defined scope; P1-F2 Tenant and Resource Authorization is COMPLETE / ACCEPTED; P1-F3 Workflow Integration is ACTIVE under its approved detailed baseline. **W1 Document Ingestion is ACCEPTED / COMPLETE (2026-12-12)** following owner-confirmed implementation, migrations, live private-storage provider verification and completed acceptance evidence. W2 Single-Document Chat is ACCEPTED / COMPLETE (2026-12-12); W3 core automated acceptance evidence is recorded but formal acceptance is pending; W4–W6 remain subsequent workflow packages; W7 deletion remains deferred. P1-F4 Security and Operational Hardening and P1-F5 Release and Deployment Readiness remain planned. W3 core automated acceptance evidence passed on 2026-12-13 (PostgreSQL 7/7, HTTP handler 3/3, regression 132/132 and production build), but W3 FORMAL ACCEPTANCE remains PENDING because the live Next.js POST smoke test did not complete within its 45-second deadline; see `W3_ACCEPTANCE_RECORD.md`. The wider P1 Enterprise Foundations phase remains IN PROGRESS. Each workflow requires bounded acceptance and separate enablement approval.
**Planning rule:** No phase is considered complete until its exit criteria are evidenced and accepted.

## Latest programme checkpoint — 2026-12-13 — W3 acceptance evidence

W3's isolated PostgreSQL suite passed 7/7, including separate-operating-system-process revocation; HTTP handler/gate tests passed 3/3; full regression passed 132/132; and the Next.js production build/TypeScript passed. The live Next.js POST smoke test did not complete within 45 seconds, so W3 is **NOT ACCEPTED / FORMAL ACCEPTANCE PENDING**. The public multi-document chat route remains closed with its no-store HTTP 503 gate. The isolated CI run used `npm install` after `npm ci` exposed package manifest/lockfile drift; the lockfile remains to be reconciled. See [W3 Acceptance Record](W3_ACCEPTANCE_RECORD.md) and [Progress Tracker](PROGRESS_TRACKER.md). No production or shared-database changes were made or authorized.

## Latest programme checkpoint — 2026-12-07 — P1-F2 accepted; P1-F3 activated

### P1-F2 — Tenant and Resource Authorization: COMPLETE / ACCEPTED

P1-F2 was explicitly accepted by the product owner on 2026-12-07. The accepted implementation is on `feature/p1-f2-tenant-resource-authorization` at `a125bb91df3069558cd01aee691b685e1e44d26e`, following `09e4d4b94b2af5db7b06d7f056cac6fdcca2f209`. GitHub Actions [run #145](https://github.com/Pedurabo/ContractLens/actions/runs/47891480697) passed the complete P1-F2 authorization workflow: 118 pure tests, 54 database-backed tests and 2 runtime regressions. HTTP acceptance covered two application instances, three users, tenant/document/chunk/grant/chat lineage, authorized recipient access, indistinguishable 404 denials for unrelated principals, ALLOW/DENY audit events, invalid lineage denial, cross-instance grant revocation, and DELETE remaining HTTP 503 with the document unchanged. The final result was `P1-F2 HTTP ACCEPTANCE TEST PASSED`.

The accepted scope does not imply that every application workflow is enabled. Document upload, delete, chat execution/streaming, multi-document chat, chat stop, comparison, research and downloads remain unavailable behind their operation-specific no-store HTTP 503 gates until each is implemented, independently accepted and explicitly authorized for enablement. The F2 acceptance evidence does not prove multi-region production behavior or authorize production deployment, migrations, infrastructure changes or shared/production database operations.

### P1-F3 — Workflow Integration: ACTIVE (baseline and architecture assessment)

P1-F3 is the next active milestone: **Workflow Integration**. A read-only architecture assessment was completed against the accepted F2 source head `a125bb91df3069558cd01aee691b685e1e44d26e`. The assessment found that the F2 identity, trusted-principal, tenant/workspace and resource-authorization foundation is in place, while upload, chat execution, multi-document chat, comparison, research, chat stopping and deletion remain gated. F3 is currently at the baseline and architecture-assessment stage: its detailed implementation baseline, ordered scope and acceptance criteria still require formalization. No F3 application implementation has started. The local branch `feature/p1-f3-workflow-integration` exists at the accepted F2 head; it has not yet been pushed and currently tracks the F2 remote branch, so its upstream must be corrected before any push.

The architecture assessment identifies the following workflow areas for F3 baseline definition, not yet as an approved implementation sequence: secure document ingestion and processing; single-document chat; multi-document chat; document comparison; document research; chat stopping; and deletion only after its authorization, audit and lifecycle requirements are fully specified. Each workflow must authorize every source before retrieval, provider execution, reads or writes; preserve complete source/document/message lineage; and include positive, negative, cross-tenant and required audit regressions. Do not remove any operation's 503 gate until its own acceptance is complete and the product owner authorizes enablement.

**Continuing controls:** P0 remains ADMINISTRATIVELY COMPLETE / INDEFINITELY FROZEN. PR #1 remains open, draft and unmerged. Do not merge/ready PR #1, deploy, change infrastructure, alter migration history, or modify shared/production databases without separate explicit approval. Unsupported operations retain their no-store HTTP 503 fail-closed gates until each operation independently passes acceptance and the product owner authorizes enabling it. The `.vercel/` directory remains outside source staging and must be preserved.

## Roadmap overview

| Phase | Name | Primary outcome | Dependency |
|---|---|---|---|
| P0 | Product and technical baseline | Verified understanding of the existing product and delivery constraints | Strategic direction |
| P1 | Enterprise foundations | Secure, operable multi-tenant platform foundation | P0 |
| P2 | Contract intelligence | Enterprise-grade repository, extraction, analysis and risk workflows | P1 plus preserved existing capabilities |
| P3 | Contract lifecycle management | Governed drafting, negotiation, approvals and execution lifecycle | P1, P2 |
| P4 | Obligations and compliance | Operational control of commitments and mapped requirements | P1, P2 |
| P5 | Specialist intelligence | Counterparty, jurisdiction and dispute/evidence capabilities | P1–P4 foundations |
| P6 | Integrations and commercialisation | Enterprise connectivity, subscription controls and customer operations | P1–P5 as applicable |
| P7 | Hardening and acceptance | Demonstrably secure, reliable, usable and supportable release | All agreed scope |

Phases may overlap only where dependencies and risk are understood. The roadmap is not permission to skip prerequisites.

---

## P0 — Product and technical baseline

**Status: ADMINISTRATIVELY COMPLETE / INDEFINITELY FROZEN — 2026-12-07**

**Owner direction:** P0 is closed for programme tracking and remains indefinitely frozen until the product owner explicitly instructs otherwise. Do not resume P0 work, Vercel retries/settings changes, P0 source/dependency/schema/migration/environment/production changes, or P0 investigations while frozen. This is administrative closure, not a claim that every historical technical finding was repaired. Preserve the workstream details below as the historical P0 baseline only; they are not an active task list. P1-F2 proceeds independently under its approved scope.

**Objective (historical):** establish what ContractLens actually is today before expanding it.

### Workstreams
- Confirm authoritative GitHub repository, local working directory and relationship of any companion/Anna integration code.
- Record current branch, commit, working-tree state and deployment topology.
- Inventory routes, pages, components, services, data models, migrations and background jobs.
- Map upload, extraction, chunking, retrieval, Q&A, citation verification, comparison and research workflows.
- Inspect authentication, authorisation, tenant boundaries and data access patterns.
- Inspect storage, database, provider configuration, secrets handling and environment references without exposing secret values.
- Review tests, linting, type checking, build pipeline, CI and deployment history.
- Record known limitations, technical debt, risks and existing customer-facing behaviour.
- Map existing billing/Paddle work and Anna integration status without duplicating or assuming completion.
- Identify data preservation and backwards-compatibility constraints.

### Deliverables
- Architecture and deployment diagrams.
- Verified feature inventory and workflow map.
- Data model and API inventory.
- Test and CI baseline.
- Security and operational risk register.
- Existing-versus-target capability matrix.
- Prioritised implementation backlog with dependencies.

### Exit criteria
- Every major existing capability is classified as implemented and verified, implemented but unverified, partial, designed only, missing or deferred.
- Critical data and production constraints are documented.
- No roadmap item duplicates an existing capability unknowingly.
- The first implementation milestone is selected from evidence.

## P1 — Enterprise foundations

**Objective:** create the security, governance and operational substrate required by every module.

### P1-A identity, tenant and server-side access-control milestone status — 2026-12-06

| Sub-milestone | Status | Evidence / boundary |
|---|---|---|
| D-026 free-only identity direction and provider-path reconciliation | **COMPLETE** | Self-hosted Better Auth selected for detailed design; managed WorkOS/Auth0 deferred/not selected. Historical D-020 provider evaluation is not the active selection path. |
| Approved policy and authorization baseline reconciliation | **COMPLETE** | D-007–D-026 decisions applicable to the design, RA-01–RA-07, account-linking policy and data-classification/customer-content lifecycle policy retained. |
| P1-A consolidated Identity, Tenant and Server-Side Access-Control Design 1.0 | **APPROVED / COMPLETE** | Explicit product-owner approval recorded 2026-12-06 in the architecture document, Section 31. |
| F0 — Compatibility and Repository Preflight | **COMPLETE / CLOSED** | Product-owner closure 2026-12-06. Includes Next.js docs 5/5, Better Auth adapter packaging resolution, isolated disposable PostgreSQL 17, and exact Prisma 7.10.0 interactive commit/rollback acceptance. The PostgreSQL/SQLite migration inconsistency is tracked separately as a deferred P0 risk for later isolated CI/non-production validation. |
| Authentication implementation and SCIM enablement | **NOT STARTED / NOT AUTHORISED** | Requires separate explicit implementation authorisation and safe resolution of the PostgreSQL/SQLite migration inconsistency under P0 controls. SCIM remains disabled; transaction compatibility is now verified. |

**Milestone closure:** P1-A Design 1.0 and F0 Compatibility and Repository Preflight are closed. This does not close the overall P1 Enterprise Foundations phase or itself authorise application implementation. P0 remains frozen; the PostgreSQL/SQLite migration inconsistency is a deferred P0 risk to be validated through a separately scoped isolated CI/non-production workstream. No package, source, schema, migration, shared database, provider, environment, deployment or production changes are authorised by this closure.


### Workstreams
- Tenant model and strict tenant-scoped data access.
- Authentication, sessions, user lifecycle, invitations and account recovery.
- Role-based and, where needed, attribute-based permissions.
- Organisation, workspace and team administration.
- Document access control and secure non-public storage.
- Audit event model, actor attribution and administrative history.
- Data classification, retention, deletion, export and privacy controls.
- Encryption in transit and at rest; key and secret management.
- Background job reliability, idempotency, retries and observability.
- Backup, restore and disaster-recovery procedures.
- Usage metering and entitlement architecture.
- Secure API conventions and rate limiting.

### Exit criteria
- Cross-tenant access tests demonstrate isolation.
- Authorisation is enforced server-side, not merely hidden in the UI.
- Sensitive file access is controlled and verified.
- Important administrative and data-access actions are auditable.
- Backup restoration is exercised and documented.
- Operational alerts and failure handling are tested.

## P2 — Contract intelligence

**Objective:** make contract understanding reliable, repeatable and useful at portfolio scale.

### Workstreams
- Repository metadata, folders/tags, ownership and search.
- Version lineage, amendments and relationship mapping.
- OCR and scanned-document processing where supported.
- Structured extraction of parties, dates, values, clauses and defined terms.
- Clause taxonomy and configurable extraction schemas.
- Organisation-approved playbooks and clause standards.
- Risk findings with source passage, rationale, impact, confidence/limitations and review status.
- Portfolio search and analytics.
- Improved comparison across versions, templates and portfolios.
- AI evaluations, regression datasets and source-grounding quality measures.
- Human review and correction feedback loops.

### Exit criteria
- Existing verified Q&A, citation, comparison and research functionality remains intact.
- Extracted fields can be traced to source evidence.
- Risk findings are reviewable and cannot silently become legal conclusions.
- Version and amendment relationships are represented correctly.
- Quality is measured against an agreed evaluation set.

## P3 — Contract lifecycle management

**Objective:** support governed contract work from request through execution.

### Workstreams
- Contract request and intake.
- Templates, clause library and approved fallback language.
- Draft generation and controlled document editing.
- Redlining and version-aware negotiation.
- Playbook deviation detection and negotiation guidance.
- Approval routing, delegation and separation of duties.
- Counterparty collaboration with scoped access.
- E-signature provider integration, if selected and legally appropriate.
- Execution package and final signed-version registration.
- Renewal, termination and notice workflow handoff to obligations.

### Exit criteria
- Contract states and transitions are explicit and auditable.
- Approval authority is enforced.
- Negotiation history and versions remain reconstructable.
- Executed records are preserved and linked to the correct agreement.
- External signing integrations are verified independently.

## P4 — Obligation and compliance management

**Objective:** convert contract language and compliance requirements into monitored, evidence-backed work.

### Workstreams
- Obligation extraction and human confirmation.
- Obligation register with owner, counterparty, trigger, due date and source.
- Recurring and event-driven obligations.
- Milestones, renewals, notice windows and deadlines.
- Evidence submission, review and acceptance.
- Reminders, escalation and delegation.
- Performance history and exception management.
- Compliance requirement and control mapping.
- Assessment workflows, findings and remediation tracking.
- Regulatory change intake and review process.

### Exit criteria
- Every managed obligation links to its source and accountable owner.
- Due-date calculations and recurrence rules are tested.
- Notifications are reliable, deduplicated and auditable.
- Evidence acceptance and completion require authorised actions.
- Compliance assessments disclose scope, source currency and limitations.

## P5 — Specialist intelligence

**Objective:** add differentiated capabilities after core evidence, workflow and governance foundations are dependable.

### Workstreams
- Counterparty due diligence using authorised sources and licensed datasets.
- Verification status, source date and confidence for external facts.
- Jurisdiction-aware legal knowledge, initially scoped to validated jurisdictions.
- Primary-source legal and regulatory content with effective dates and provenance.
- Cross-border contract context and configurable jurisdiction selection.
- Dispute and evidence workspaces.
- Evidence chronology, source links, hashes, access history and controlled export.
- Industry-specific workflows selected through customer validation.

### Exit criteria
- External data rights and provenance are documented.
- Legal source coverage and update processes are governed.
- No AI-generated material is misrepresented as original evidence.
- Evidence export preserves integrity and access history.
- Specialist features have validated users and acceptance criteria.

## P6 — Integrations and commercialisation

**Objective:** make ContractLens deployable and commercially operable for target customers.

### Workstreams
- Complete and verify billing/subscription integration, including Paddle if retained as the selected provider.
- Server-side payment verification and webhook authenticity/idempotency.
- Entitlements enforced by backend services.
- Usage metering, plan limits and billing administration.
- API and webhook developer experience.
- Integrations with identity providers, document stores, e-signature, email and business systems.
- Import/export and migration tooling.
- Enterprise onboarding, tenant provisioning and support tooling.
- Deployment and data-residency options based on customer demand.
- Commercial packaging and pricing validation.

### Exit criteria
- Billing events cannot grant entitlements without verified server-side confirmation.
- Subscription state and access controls remain consistent under retries and failures.
- Integrations have documented scopes, permissions and failure behaviour.
- Onboarding and support workflows are repeatable.

## P7 — Hardening and acceptance

**Objective:** demonstrate that the agreed platform scope is ready for sustained enterprise use.

### Workstreams
- Threat modelling and security testing.
- Tenant-isolation and authorisation regression suites.
- Dependency, static analysis and dynamic testing.
- Load, latency and large-document performance tests.
- Accessibility and usability evaluation.
- Backup/restore and disaster-recovery exercises.
- Monitoring, alerting, incident response and support runbooks.
- Data lifecycle and privacy verification.
- User acceptance testing against real workflows.
- Documentation, training and release governance.

### Exit criteria
- No unresolved critical security or data-integrity defects.
- Agreed performance and reliability thresholds are met.
- Recovery procedures have been exercised.
- Core user journeys pass acceptance tests.
- Operational ownership and support documentation are in place.
- Release approval is explicit and evidence-backed.

---

## Programme-wide work management

Every implementation milestone must have:
- A unique ID and bounded scope.
- Problem statement and user outcome.
- Dependencies and affected modules.
- Explicit included and excluded work.
- Data/security implications.
- Test plan and acceptance criteria.
- Rollback or recovery consideration where relevant.
- Evidence of completion.
- Progress tracker update and decision-log entry when decisions change.

## Sequencing and prioritisation rules

1. Preserve and understand before replacing.
2. Security and tenant isolation precede broad enterprise rollout.
3. Shared foundations precede duplicated module-specific implementations.
4. Source evidence precedes automated recommendations and workflows.
5. Human approval precedes consequential legal or commercial actions.
6. Validate customer demand before investing in expensive specialist capabilities.
7. Prefer thin vertical slices that prove complete workflows.
8. Do not mark a phase complete because its UI exists; backend enforcement, data integrity and tests must also pass.

## Roadmap change control

The roadmap may evolve as repository evidence, customer discovery, legal requirements and technical constraints emerge. Changes must be recorded in [Decision Log](DECISION_LOG.md), and the progress tracker must identify the revised next step.


## Execution update — 2026-12-06

**Historical sequencing note — superseded by the later user direction recorded below:** P0 remains incomplete and is now temporarily **FROZEN** until the agreed Vercel 30-hour waiting period expires. No P0 evidence work is to be resumed during the freeze. P1-A design-only review is the active workstream; this does not waive P0 gates or authorise implementation.

### P1-A identity-provider direction

- WorkOS AuthKit is the approved preferred candidate for further due diligence; Auth0 is the fallback candidate (D-019).
- Provider selection remains OPEN. This is not procurement, account connection, a paid-plan decision or implementation approval.
- Continue with a provider-neutral identity adapter and server-side application-session architecture. ContractLens remains authoritative for internal identity mapping, tenant/workspace membership, permissions, resource grants, audit and account recovery.
- Resolve WorkOS's session-bound MFA evidence and default token audience limitations, Next.js 16 proxy compatibility, data-processing/region/support/pricing terms, and end-to-end revocation behaviour before asking for final provider selection.
- Do not implement authentication, add dependencies, change schemas/migrations, connect a provider, alter environments or deploy until P1-A design approval and separate implementation authorisation.

The Progress Tracker is the authoritative session hand-off for active P1-A design work and the frozen P0 workstream. Each meaningful work session must update it with completed evidence, unresolved blockers and one next bounded task.


## Identity-provider due-diligence outcome — 2026-12-06

The bounded WorkOS/Auth0 comparison is recorded in D-020 and P1-A section 17. WorkOS remains the preferred candidate for continued evaluation, conditionally; Auth0 remains the fallback. **No provider is selected.**

The comparison identified the following selection gates:
- WorkOS requires a ContractLens-controlled, session-bound MFA evidence mechanism for protected actions; Hosted AuthKit's default token/session representation does not prove MFA completion for a specific session, and its environment-wide MFA requirement does not generally apply to SSO.
- WorkOS tokens require exact trusted issuer validation and application binding through `client_id` unless an explicit audience claim is configured.
- Both WorkOS and Auth0 document Next.js 16 `proxy.ts` support, but the exact ContractLens Next.js 16.3.6/Vercel routes, streaming, Server Actions, cookies and cache behaviour remain untested.
- Provider revocation alone does not prove D-014. ContractLens must enforce local server-side session invalidation and the five-second cache/stream checks and 30-second global denial bound.
- WorkOS's published data location is AWS us-east-1 with backups in us-west-2. Confirm customer acceptability, DPA/subprocessors, deletion/retention and contractual terms. Obtain comparable written support/SLA and total-cost quotes for both vendors.
- D-018 account recovery remains ContractLens-governed regardless of provider.

**Recommendation:** continue WorkOS evaluation only if the MFA evidence design and US data/backup residency are acceptable; otherwise elevate Auth0 for final comparison. Do not select, connect, procure, add dependencies, implement, change schemas/migrations, alter environments or deploy until the user explicitly approves provider selection and the P1-A design is approved.

## MFA assurance policy approval — 2026-12-06

The user approved the ContractLens MFA assurance policy recorded as D-021 and P1-A Section 18. The approved policy establishes application assurance tiers A1/A2/A3; MFA for human accounts; passkeys as the preferred phishing-resistant factor with TOTP as an alternative where permitted; step-up requirements for sensitive and privileged actions; explicit SSO assurance validation; server-controlled session-bound verification evidence; 12-hour absolute session lifetime, one-hour inactivity timeout, 10-minute A2 and five-minute A3 freshness; evidence invalidation; audit and fail-closed behaviour.

These are ContractLens policy requirements, not NIST AAL claims. D-014, D-016, D-017 and D-018 remain independently controlling.

The approval resolves the MFA-policy design gate for provider evaluation. It does **not** select an identity provider or authorise provider connection, procurement, implementation, dependencies, schemas/migrations, environment/secrets, deployment or production changes. WorkOS remains preferred for further evaluation, Auth0 fallback, provider selection OPEN. P1-A remains a draft pending remaining architecture decisions and full design approval; P0 remains in progress.

## Approved audit-event catalogue and retention policy — 2026-12-06

The user explicitly approved D-022 and P1-A Section 19. The approved provider-neutral policy defines the minimum event families and event envelope; append-only/tamper-evident integrity controls; separation of writer, reader, exporter and verifier privileges; D-016 tenant audit read/export boundaries; audit-query/export self-auditing; durable capture/fail-closed behaviour; and data minimisation.

Approved ContractLens default retention periods are seven years for tenant administrative/access-control/sharing/resource-governance and audit-access/export events; two years for authentication/MFA/session/security-decision events; seven years for platform-support and ownership-recovery events; and 90 days for operational telemetry outside the authoritative ledger. These are product-policy defaults, not statutory claims. Legal/privacy/customer-contract review before implementation and customer rollout must identify overriding obligations; deviations require documented approval and audit.

D-016 remains controlling. D-017, D-018 and D-021 remain unchanged. This is design approval only; no storage technology, schema, migration, source change, dependency, key-management service, environment, provider, deployment or production change is authorised. P1-A remains a draft and P0 remains in progress.


## Resource lineage and derived-analysis access policy approval — 2026-12-06

The user approved D-023 and P1-A Section 20. Derived artifacts require current authorisation to their parent context and every required source, plus permission for the requested operation. Multi-document chat sources are independently authorised; comparison requires access to both documents; research/tool rounds remain within authorised scope; citations revalidate on open. Source ShareGrants do not automatically authorise sharing derived artifacts.

If a required source becomes inaccessible, the complete dependent artifact is denied by default; partial redaction/recomputation requires separate approval and verification. Revalidation applies to history, caches, exports and active streams, preserving D-014's five-second cache/stream checks and 30-second global denial bound. Exports require current source/artifact authorisation and controlled expiry; previously downloaded copies cannot reliably be recalled. D-022 audit coverage applies to lineage and access decisions. RL-01 through RL-10 are the acceptance criteria.

This is design approval only. No implementation, source, schema/migration, storage, dependency, provider, key, environment, deployment or production changes are authorised. P1-A remains a draft pending remaining architecture decisions and full design approval; P0 remains in progress.


## Legacy-record ownership and reconciliation policy approval — 2026-12-06

The user approved D-024 and P1-A Section 21. Existing records may become tenant-accessible only after organisation/workspace ownership is established from independently verifiable evidence. E1 (verified) and E2 (corroborated) evidence may support controlled mapping subject to approval; E3 (indicative) is investigation-only; E4 (unknown/conflicting) is quarantined. Chunks, chats and messages inherit verified parent context; citations require independent lineage and source-scope validation. Orphaned, ambiguous, conflicting and inconsistent records are quarantined without destructive deletion or silent reassignment.

Reconciliation requires read-only inventory, evidence classification, mapping proposals, independent approval, a separately authorised dry run and separately authorised production migration. Preserve identifiers, timestamps and provenance; require referential-integrity checks, idempotency, source/destination reconciliation, audit history, backups and rollback criteria. No record becomes accessible merely because a migration assigns a tenant identifier.

Design/policy approval only. No source, schema, migration, database, data, storage, dependency, provider, key, environment, deployment or production change is authorised. P1-A remains a draft and P0 remains in progress.


## Initial role/action matrix and route-level enforcement approved — 2026-12-06

The user approved D-025 and P1-A Section 22. The initial enterprise role/action matrix for Owner, Admin, Member, Reviewer and External Collaborator is approved, together with RM-01–RM-05: Members may create/upload documents and generate Q&A/comparison/research within authorised workspace scope; Reviewers remain read/review-only within assigned scope; contract-data export is Owner-controlled, with Admin export requiring separate explicit, revocable and audited Owner delegation; audit export remains Owner-only under D-016; and only the initiating user may stop their own active generation by default.

The approved matrix is mapped to all ten inspected API handlers across eight route files. Enforcement requires verified server-derived principal and tenant/workspace context, object-level permission checks, parent-child relationship validation, complete multi-source authorisation before retrieval/provider invocation, D-014 revocation bounds, D-023 derived-artifact lineage, D-021 step-up and D-022 audit controls. External document-only grants do not confer chat, message, citation, derived-analysis, download or export access by implication.

This is design/policy approval only. No source, schema, migration, database, data, storage, dependency, provider, key, environment, deployment, production, account or implementation changes are authorised. P1-A remains a draft pending remaining architecture decisions and full design approval; P0 remains in progress. D-020 identity-provider selection remains OPEN.


## D-020 provider-selection evidence revalidated — 2026-12-06

Current official documentation was rechecked for WorkOS AuthKit and Auth0. WorkOS remains the conditional preferred candidate under D-019, but Hosted AuthKit's lack of built-in session-bound MFA evidence and its SSO MFA caveat remain material D-021 gates. Auth0's post-MFA ID-token amr and Actions provide a stronger starting point for verifiable MFA evidence, but factor-level A3 proof, token/session binding and refresh/SSO behaviour remain untested. Both vendors document Next.js 16 proxy.ts; exact ContractLens 16.3.6/Vercel compatibility is untested. WorkOS publishes US East primary and US West backup regions; Auth0's exact proposed tenant and backup/DR regions remain unverified. Neither vendor has supplied the applicable written quote and accepted contractual terms.

**Disposition:** No provider selected. The P1-A architecture now contains a gate-by-gate evidence matrix and required evidence list. D-020 remains OPEN; D-021 and D-014 remain controlling. No account, procurement, contract, paid plan, SDK/dependency, source, schema, migration, environment, deployment or production change is authorised.


## Additional D-020 findings: Auth0 regional control, backup/restore and passkey evidence — 2026-12-06

A further official-documentation review identified material qualifications:
- Auth0 public-cloud tenant sub-regions are architecture-assigned and cannot be manually selected; Private Cloud permits region selection from its supported list.
- Auth0 states it does not provide backup/restore services for public-cloud tenants; tenant owners/administrators must back up user data and configuration. Private Cloud restoration is an additional SKU.
- Auth0 JWT access tokens cannot be revoked before expiry; ContractLens local session denial and D-014 checks remain mandatory. Enterprise OIDC back-channel logout is a possible application-session signal, subject to plan entitlement and testing.
- Auth0 Post-Login Actions can detect passkey use through event.authentication.methods, but this is not yet sufficient D-021 A3 proof.
- WorkOS documents user-verified passkeys but Hosted AuthKit still lacks built-in session-bound MFA-completion/factor evidence.

P1-A now records a vendor-neutral evidence request and staging acceptance package. This is a planning artefact only; no vendor outreach or account/procurement action has occurred. No provider selected; D-020 remains OPEN.


## Identity-provider evaluation worksheet established — 2026-12-06

Created `docs/product-vision/P1_A_IDENTITY_PROVIDER_EVALUATION_WORKSHEET.md` as the vendor-neutral working evidence ledger for WorkOS/Auth0. It defines mandatory eligibility gates, evidence owners and reviewers, acceptance criteria, D-021 assurance cases, D-014 revocation tests, like-for-like quote assumptions and the final decision method. Missing evidence remains OPEN/BLOCKED; marketing statements and quickstarts are not acceptance proof.

The next internal prerequisite is an approved ContractLens sizing and service scenario for comparable quotes. User/tenant/SSO/SCIM/MFA/log-volume/region/support assumptions must not be guessed from current usage or deployment metadata. Vendor outreach and staging connections remain separately unauthorised. D-020 remains OPEN; no provider selected.


## Commercial target-market priority clarified — 2026-12-06

The product owner confirmed a combined target market: small law firms, mid-sized organisations and large enterprises, with commercial and planning emphasis on mid-sized organisations and large enterprises. Small law firms remain a supported secondary segment.

The identity-provider evaluation worksheet now separates qualitative segment profiles from numeric sizing assumptions. It identifies the segment-specific variables required for comparable pricing and prevents unsupported assumptions about MAU, customer counts, SSO/SCIM, audit volume, support/SLA, regional requirements or growth from being treated as forecasts. Common security, tenant-isolation, audit, privacy and recovery controls remain mandatory across all segments.

Numeric sizing and commercial projections remain TBD. No provider selected; D-020 remains OPEN.


## Capacity-led customer sizing — measurement approach — 2026-12-06

The identity-provider evaluation worksheet now defines a vendor-neutral capacity model for the approved market mix. It requires distinct segment workload profiles, measured application/database/document/AI/identity/storage/audit capacity, onboarding and support throughput, resilience/security acceptance and fully loaded unit economics. The sustainable customer ceiling is the tightest binding constraint across a combined mixed-segment workload, with an explicitly approved headroom reserve; technical, operational and financial ceilings are reported separately from the proposed 12-month acquisition target.

The next evidence step is read-only inventory of architecture, quotas, observability and cost inputs, followed by approval of representative workload assumptions. Numeric targets remain NOT SET until measured. Load testing must be isolated and separately authorised; production load tests, quota increases, plan upgrades, vendor outreach, procurement and infrastructure/application changes are not authorised.


## Capacity evidence update — database and AI providers — 2026-12-06

Read-only inspection identified Prisma Postgres as the connected database provider (Free plan, 100,000 operations/month and 500 MB storage included; region iad1) and Google Gemini as the direct AI provider through the Google GenAI SDK. A dated Prisma usage snapshot reports 14 operations through 2026-12-05; this is not extrapolated. Environment-variable names and deployment targets were inspected with decryption disabled; no values were retrieved.

The available Vercel AI Gateway query returned no rows, but the application calls Gemini directly, so direct AI usage and costs remain unknown. Vercel request/function observability queries returned HTTP 400 and the Vercel billing-charge endpoint returned costs_not_found. Database storage-used, connections, latency, throughput, restore performance, Gemini quota/token/cost usage, and live application traffic remain unknown. No numerical customer ceiling or acquisition target is approved.


## Provider evidence correction — 2026-12-06

The full Prisma Postgres resource metadata confirms the Free-plan allowance is 2 GB total database storage (not the earlier 500 MB interim figure) and 100,000 monthly database operations. The resource is active/available in iad1 and linked to ContractLens Preview and Production. The only usage observation is 14 operations for 2026-12-05 and the December period through the 2026-12-05 snapshot.

A fresh project-scoped Vercel AI Gateway query for 2026-11-29 through 2026-12-07 UTC returned no rows/series; this does not measure direct Google Gemini calls. Vercel reports Observability Plus is not enabled for the team; the attempted request/function metric query returned HTTP 400. No paid feature will be enabled under this scope.

Actual database storage-used, connections, query latency/throughput, recovery performance, direct Gemini requests/tokens/quotas/cost, and application traffic remain UNKNOWN. The next activity is to obtain authoritative non-secret provider reporting evidence through already-authorised read-only surfaces or owner-supplied reports. No secrets, paid features, provider connections, source, settings or production resources were changed.


## Application-side capacity telemetry evidence — 2026-12-06

Read-only inspection of the main-branch Prisma client, Gemini client, upload and AI routes, and package scripts found no structured capacity telemetry for request/database duration, concurrency, workload size or Gemini token usage. Prisma's inspected adapter construction sets only the connection string; effective pool defaults remain unknown. Document extraction/chunking/database persistence execute synchronously in the upload request path, with no durable queue/worker evidenced in that handler.

This means provider billing/usage exports will not alone establish representative segment workloads. Existing source telemetry is insufficient for p95/p99 latency, concurrency, per-document processing time, database saturation and Gemini token/cost distributions. A separate telemetry implementation proposal would be needed if owner-supplied provider and existing Vercel reports cannot fill those gaps. No instrumentation, source, dependency, pool, queue or production changes are authorised by this evidence review.


## Provider dashboard access and plan reconciliation — 2026-12-06

Prisma's current public documentation identifies Console database metrics for average query duration, response size, egress, operations and cache utilization. It describes a general Free allowance of 200,000 operations/month, while the live Vercel Marketplace resource record for ContractLens reports 100,000/month and 2 GB storage. Preserve 100,000 as the observed resource metadata and flag the discrepancy for confirmation in the linked billing view.

Google AI Studio documents direct API usage at Dashboard > Usage, with separate rate-limit and billing views for request/token/error/model/cost monitoring where available. The actual ContractLens project mapping is not established.

Correct the Vercel access interpretation: basic Observability is available on all plans; Observability Plus adds advanced metrics/query engine, higher limits and retention. The connected Plus configuration check reports Plus is not enabled, but this does not mean standard Observability is unavailable. A 30-minute runtime-log query returned no log events for Production and Preview; these are application log events, not request totals, and cannot establish zero traffic. Standard project Observability dashboard inspection is the next evidence route; advanced query/latency/path detail remains constrained.

No account connections, settings, upgrades, credential access or production changes were made.

## Gemini usage and application resilience evidence — 2026-12-06

A supplied 28-day Google Gemini API dashboard snapshot for ContractLens reports the Free tier, 15 requests, 9,842 input tokens, 4,595 output tokens and Gemini 3.5 Flash Lite in the model panels. The API Errors panel says “No data available”; this is not evidence of zero errors. The totals establish observed consumption only. Derived averages are approximately 0.54 requests/day and 963 combined tokens/request; do not extrapolate these into peak throughput, quota headroom, cost or a customer ceiling.

A read-only scan of 22 tracked TypeScript/JavaScript files and targeted route inspection found no application token accounting or structured request-duration/latency metrics. The single Date.now() match is a 15-second duplicate-generation guard, not timing telemetry. Chat and multi-chat use streaming Gemini calls; comparison and research use non-streaming calls. Fallback handling exists but is inconsistent: single-chat sets one attempt per model and immediately tries fallbacks for 429/500/502/503/504; multi-chat also falls back for those statuses; research uses a 20-second Promise.race timeout and fallback models, but underlying-request cancellation is not evidenced; the inspected comparison call has no visible fallback/timeout wrapper. The source model fallback (gemini-2.5-flash) is not reconciled with the dashboard's Gemini 3.5 Flash Lite model report or the deployed Production environment value.

A stream-persistence concern was identified: single-chat normally persists accumulated/interrupted content after a stream error, while multi-chat returns on isStopped before its normal assistant-message update, potentially leaving its pre-created assistant message empty. This is a source-level observation, not a confirmed production incident.

**Disposition:** Direct Gemini usage volume is now PARTIALLY evidenced. Application-level token/cost/latency telemetry, error rates, peak RPM/TPM/RPD and limits, deployed model reconciliation, and per-feature usage remain UNKNOWN. Gemini capacity and the sustainable mixed-segment customer ceiling remain UNVERIFIED. No application changes, instrumentation, provider connections, quota/billing changes, load tests or deployments were performed or authorised.

## Vercel observability evidence follow-up — 2026-12-06

The connected read-only Vercel observability query for project request count returned HTTP 400 and no metrics; the response does not establish whether this was query-schema/scope validation or entitlement. A separate 24-hour Production runtime-error query returned one PostgreSQL SSL-mode alias warning group (12 occurrences, 4 users, route /api/documents; last seen 2026-12-05T22:37:13Z). It is a compatibility warning, not a confirmed application failure. Production and Preview runtime-log groupings over the latest 30 minutes returned no rows; these are log-event results, not request totals or evidence of zero traffic.

Standard Vercel Observability is available on all plans, while additional Query/Observability Plus capabilities are plan-gated. The connected query supplied no usable traffic or latency data. Application request volume, function duration/TTFB, external API duration and concurrency therefore remain UNKNOWN. No plan, configuration, source or deployment changes were made. [Vercel Observability](https://vercel.com/docs/observability) [Vercel Query](https://vercel.com/docs/query).

## Vercel Observability entitlement confirmation — 2026-12-06

The first connected query attempt returned HTTP 400 because its project scope was malformed. A corrected read-only request used the documented scope shape `{ type: "project", ownerId: teamId, projectIds: [projectId] }` and returned HTTP 402 `payment_required`: Vercel explicitly requires Observability Plus for query execution on team `perdurabo` (available on Pro and Enterprise). The entitlement gate is confirmed; the prior 400 was only the initial request-shape error.

Six Production queries across 2026-11-08–2026-12-06 UTC were rejected: request count, function invocation count by route, function duration p95, function TTFB p95, external API request count and external API duration p95. No metric values were returned. Do not change plan, billing, settings, drains, monitors, instrumentation or deployment. The standard-dashboard evidence route was subsequently attempted and is now closed by explicit user direction. Do not reopen dashboard navigation or pursue further exports under this task. Request volume, function latency, external API activity and concurrency remain UNKNOWN; next step is to consolidate the evidence already supplied into a capacity-gap assessment.

## Seven-day Vercel runtime-warning scope follow-up — 2026-12-06

A fresh read-only seven-day runtime-error query returned one PostgreSQL `pg-connection-string` SSL-mode compatibility warning group: 23 occurrences, 5 affected users, on `/api/chat`, `/api/chat/multi` and `/api/documents`. First seen `2026-09-24T14:57:26Z`; last seen `2026-12-05T22:37:13Z`. It warns about future major-version semantics for `prefer`, `require` and `verify-ca`; it does not establish failed database requests.

Production and Preview 30-minute runtime-log queries returned no rows. These bounded log results are not request totals and do not prove zero traffic or complete logging coverage. No connection-string values/settings were inspected or changed. The warning evidence does not close capacity telemetry gaps.

## Production Functions dashboard evidence — 2026-12-06

A user-provided Vercel Production → Functions screenshot for the Last 12 hours shows Compute Model Fluid, Active CPU P75 320 ms, average Memory Usage 242 MB / 2.05 GB, and CPU Throttle P75 5.2%. The route search filter `/api/documents` shows one matching entry. A 320 ms route-result value is visible but its column heading is not reliably preserved in the text capture, so it is not classified as duration or TTFB. The copied layout also includes `Cold Start % 100%`, whose label/value association is ambiguous and is not treated as a confirmed cold-start rate.

These are route-filtered, short-window dashboard observations, not a project-wide request count or load test. They do not establish peak concurrency, all-route latency, external API activity or sustainable customer capacity. Observability Plus upgrade notice remains visible; no plan or settings change was made.

## `/api/documents` route-detail clarification — 2026-12-06

A clearer user-provided Production route-detail screenshot for `/api/documents` (Last 12 hours) confirms that the earlier 320 ms value is Active CPU P75, not request duration or TTFB. Displayed values: average Memory Usage 242 MB / 2.05 GB; CPU Throttle P75 5.2%; Cold Start 100%; Time to First Byte P75 label with no visible numerical value. The External APIs panel reports no data/results for the selected period. This is absence of displayed results for this route/window, not proof that the application makes no external API calls. Cold-start sample size/interpretation are not shown. An isolated `9m` string has no reliable field association and is not classified.

These observations remain limited to `/api/documents` and a 12-hour window. They do not establish request volume, peak concurrency, all-route latency or sustainable customer capacity.

## Production CDN Requests dashboard evidence — 2026-12-06

A user-provided Vercel Observability → CDN Requests screenshot (Production, Last 12 hours) shows `No data in this time range` in the main chart area, but the Routes/Paths table contains rows. Visible entries include `/favicon.ico` (`1`, `0%`), `/api/documents` (`1`, `0%`), and multiple Next.js static font/chunk/stylesheet paths (`1`, `100%`). The table is page 1 of 2. Column headings are not preserved in the text capture; do not assign meaning to the numeric columns or treat these partial rows as total request counts. Keep the chart/table discrepancy explicit.

This is CDN Requests, not the unfiltered Functions view; it does not establish Function invocations, application API traffic, peak concurrency, latency or external API usage. Observability Plus upgrade notice remains visible; no plan or settings change was made.


## Vercel dashboard-navigation closure — 2026-12-06

The dashboard-navigation attempt is closed. Repeated return attempts did not produce an unfiltered Functions overview, and the user confirmed the page remained filtered with no visible clear control. Do not spend further time navigating this dashboard or pursuing another export as part of this evidence task.

Retained `/api/documents` Production route-detail readings (Last 12 hours): Active CPU P75 320 ms; average memory 242 MB / 2.05 GB; CPU Throttle P75 5.2%; Cold Start 100% displayed; TTFB P75 heading with no visible numeric value; External APIs panel has no results for the selected route/window. The 320 ms value is Active CPU P75, not request duration or TTFB. Cold-start sample size/interpretation is unavailable. No External APIs results does not establish zero external API calls.

**Disposition:** this is route-filtered evidence only. Project-wide Function request volume, peak concurrency, overall latency/TTFB, `/api/chat` and `/api/chat/multi` performance, external API activity and sustainable customer capacity remain UNKNOWN / UNVERIFIED. Do not infer zero traffic. No application, deployment, plan, billing or account-setting changes were made.

## Capacity evidence synthesis and blocking gaps — 2026-12-06

The current evidence supports only a partial baseline, not a capacity certification or numeric customer target:

- **Gemini:** supplied 28-day API snapshot: 15 requests, 9,842 input tokens, 4,595 output tokens; Gemini 3.5 Flash Lite shown in model panels. `No data available` in API Errors is not zero errors. Source inspection found no application token accounting or structured latency telemetry. Peak quotas/usage, deployed primary model, latency, errors, per-feature use and provider cost remain UNKNOWN.
- **Prisma Postgres:** supplied billing view: 382 operations in the Dec 1–31 period against a displayed 200,000-operation allowance; 0.00 GiB displayed against 2.00 GiB; zero compute requests/memory/vCPU/outbound bandwidth displayed. Project dashboard reports 382 operations and 0.27 MiB egress, while query monitoring says `Waiting for activity` and shows 0 ms/0.00 ms values. These are dashboard readings, not proof of zero latency or zero load. Vercel Marketplace and Prisma Console allowances conflict (100,000 vs 200,000 operations); unresolved. No percentiles, connection saturation, peak concurrency or representative query profile.
- **Vercel:** `/api/documents` only, Production, Last 12 hours: Active CPU P75 320 ms, average memory 242 MB / 2.05 GB, CPU Throttle P75 5.2%, Cold Start 100% displayed, TTFB P75 value not visible, External APIs no results for the selected route/window. The Cold Start sample size/meaning is unavailable; empty External APIs results do not prove zero calls. CDN chart/table discrepancy remains and table columns are unclassified. Dashboard-navigation/export pursuit is closed. Project-wide request volume, Function invocations, concurrency and all-route latency remain UNKNOWN.
- **Workload and operations:** representative low/typical/peak profiles for small firms, mid-sized organisations and large enterprises, onboarding/support effort, audit/storage growth, recovery performance, service commitments, provider limits/costs and mixed-segment bottlenecks are not established.

**Capacity decision:** technical, operationally supportable and financially supportable ceilings cannot yet be calculated. Do not set a numeric 12-month customer target or customer/MAU ceiling. Preserve the objective of maximising sustainably supportable customers; derive a numeric target only after representative workload evidence, verified quotas, measured bottlenecks, explicitly approved headroom, service commitments and unit economics exist. No load test, production change, paid upgrade or instrumentation is authorised.

## Representative customer workload profiles — 2026-12-06

Created `docs/product-vision/P0_CAPACITY_WORKLOAD_PROFILES.md` as the next capacity-planning artefact. It defines qualitative workload hypotheses for small law firms (secondary), mid-sized organisations (primary) and large enterprises (primary), a common measurement contract, low/routine, typical/sustained and peak/burst scenario definitions, mixed-segment correlation requirements, and a staged evidence/validation sequence.

Because no customer or pilot workload data was available, generated explicitly synthetic low/typical/peak assumptions and stored them in `docs/product-vision/P0_CAPACITY_WORKLOAD_PROFILES.md` and machine-readable form in `docs/product-vision/P0_CAPACITY_WORKLOAD_SCENARIOS.json`. These include per-segment users, concurrency, document volumes/pages/file sizes, AI feature-operation counts and token budgets, source-payload growth, onboarding/support demand, and a 2-small / 5-mid-sized / 3-enterprise illustrative portfolio. They are modelling inputs only—not customer evidence, market benchmarks, forecasts, approved service levels, load-test approval or a capacity certification. The portfolio's summed peak concurrency assumes simultaneous overlap. The supplied Gemini, Prisma and route-limited Vercel evidence is insufficient to calibrate peak enterprise demand. The Vercel dashboard-navigation/export pursuit remains closed.

**Next step:** perform sensitivity analysis on the synthetic assumptions, identify which assumptions dominate the technical, operational and financial envelope, and prepare a proposed non-production validation design for separate approval. Replace synthetic inputs only when measured or customer-supplied evidence is available. Numeric technical, operational and financial ceilings and the 12-month acquisition target remain NOT SET.


## Synthetic capacity sensitivity analysis — 2026-12-06

The first sensitivity pass is recorded in `P0_CAPACITY_SENSITIVITY_ANALYSIS.md` and its machine-readable companion `P0_CAPACITY_SENSITIVITY_ANALYSIS.json`. Under the synthetic 2-small / 5-mid-sized / 3-enterprise portfolio, the three enterprise tenants contribute approximately 85–92% of the modelled technical workload totals and approximately 69% of the modelled onboarding hours and support tickets. Low-to-peak source-payload assumptions vary by 18.75×–32×; AI feature-operation assumptions vary by 18×–25×. The weighted AI feature mix also matters: the assumed 5% research share contributes approximately 15.6% of weighted input tokens. These are model-derived ratios, not customer evidence or market-share claims.

The dominant measurement priorities are AI provider demand and feature mix; document ingestion/extraction and page throughput; concurrency overlap and per-tenant fairness; support/onboarding handling capacity; and storage, identity, audit and egress. The financial model is intentionally not monetised because verified unit prices, actual usage and fully loaded labour/operating costs are absent. Technical, operational and financial ceilings and the numeric 12-month acquisition target remain NOT SET. Next planning activity is a telemetry and non-production validation design for separate review. This does not authorise telemetry implementation, load testing, production sizing, provider/quota changes, procurement or deployment. The Vercel dashboard-navigation/export closure remains in force.


## Telemetry and non-production validation design — 2026-12-06

Prepared `P0_TELEMETRY_NONPRODUCTION_VALIDATION_DESIGN.md` as a design proposal for separate review and approval. It defines evidence classes, API/AI/document/database/runtime/storage/identity/audit/operations/economics measurements, a privacy-minimised event envelope, bounded metric cardinality, sampling and telemetry-failure rules, proposed operational retention, source-evidence gaps, isolated non-production safeguards, staged validation gates, workload families, stop conditions and acceptance criteria. Existing upload processing is treated as synchronous as observed in inspected source; no queue is assumed. The proposal does not authorise instrumentation, implementation, load testing or any production/provider/account changes. The Vercel dashboard-navigation/export closure remains in force. Technical, operational and financial ceilings and the 12-month acquisition target remain NOT SET.


## Telemetry design approval and instrumentation implementation proposal — 2026-12-06

The product owner approved the design baseline in `P0_TELEMETRY_NONPRODUCTION_VALIDATION_DESIGN.md`. Approval is design-level only. A source-specific, staged instrumentation implementation proposal is recorded in `P0_TELEMETRY_INSTRUMENTATION_IMPLEMENTATION_PROPOSAL.md`. It maps candidate touchpoints in the inspected main-branch routes and shared Gemini module; proposes a vendor-neutral, no-op-capable telemetry core, request/stream lifecycle metrics, synchronous document-processing stage timings and a later AI usage-accounting stage; defines privacy, redaction, tests, compatibility preflight and rollback; and explicitly excludes code changes, dependencies, schema, provider connections, deployments and test execution. Root `AGENTS.md` requires inspection of version-matched Next.js documentation before code changes; that local installed documentation has not yet been inspected. No implementation is authorised by the design approval. A separate stage-specific implementation approval is required. The Vercel dashboard-navigation/export closure remains in force.


## I0 compatibility preflight — 2026-12-06

The approved I0–I3 telemetry implementation scope has entered read-only preflight. GitHub source review reconfirmed the main baseline and inspected repository instructions, manifest/lockfile, TypeScript/Next configuration, target routes and shared utilities. Next.js is pinned to 16.3.6; exact local Node runtime and local installed Next.js guide remain unverified. Root `AGENTS.md` expressly requires reading the relevant guide from local `node_modules/next/dist/docs/` before writing code. GitHub-only access cannot satisfy that condition; dedicated non-production environment isolation, provider budget and named operator also remain unverified. **I0 is partially complete and blocked; I1–I3 have not started.** No source, dependency, configuration, environment, database, deployment or test changes were made. The modified local checkout remains untouched. Vercel dashboard-navigation/export remains closed.


## Telemetry I0 preflight update — 2026-12-06

Local evidence now confirms Node.js `v22.17.0` and installed Next.js `16.3.6`, consistent with the source lockfile. The matching installed Next.js instrumentation and Route Handler guides required by root `AGENTS.md` have been inspected. This closes the local runtime and documentation discovery/review items. Instrumentation must use runtime-aware registration, await async error reporting, narrow unknown errors and apply strict metadata allowlisting.

I0 remains blocked on the dedicated non-production environment/data boundary, provider/resource budget and named operator, and final implementation-specific compatibility/rollback record. No implementation or tests have started. The supplied multi-document stream excerpt highlights an early-close path requiring full lifecycle review before I2; its terminal reason must be distinguished without changing persistence behaviour. No local or remote application source/configuration, dependency, database, environment or deployment changes occurred.


## Telemetry lifecycle and rollback evidence — 2026-12-06

A read-only route lifecycle review at source commit `9d1e4a5ff300920fcd28cf28b838cab795c88c8f` is recorded in the implementation proposal. It identifies distinct terminal behaviours: single-chat provider errors can be persisted as generic interrupted responses; multi-chat provider errors return before assistant-message persistence; research abort and failed stream writes share a close flag, while abort does not itself cancel an in-flight provider operation. Comparison is non-streaming; document ingestion has separately measurable synchronous stages. These observations do not authorise application behaviour changes.

The proposal records implementation compatibility constraints, privacy allowlisting, no-op/failure isolation and rollback by disabling telemetry and reverting only dedicated telemetry changes. No tests or source/environment changes were made. I0 remains BLOCKED pending verified non-production isolation/data boundary, provider/resource budget and named operator. I1–I3 remain unstarted.


## Telemetry I0 remote environment and runtime assessment — 2026-12-06

Read-only Vercel API inspection confirms that Preview deployment records exist for the planning branch and Production deployment records exist for `main`. The project-level Node.js selection is `24.x`, while the local machine reports `22.17.0`; Vercel documents 24.x as supported. Exact deployed patch/runtime evidence is not available, so any implementation must account for Node 24.x and not assume the local runtime is identical.

The Preview environment is not an acceptable isolated validation environment: the single integration-managed records for `DATABASE_URL`, `POSTGRES_URL` and `PRISMA_DATABASE_URL` each target both Preview and Production. Separate Preview and Production `GEMINI_API_KEY` records exist, but distinct credential values are unverified; no secret was decrypted. There are no custom environments. No provider-side usage/spend cap or named operational owner has been evidenced. The app uses the Google Gemini SDK directly, so Vercel AI Gateway budgets would not govern these calls.

**Disposition:** I0 remains BLOCKED. Before I1–I3 implementation or any test execution, establish a separate non-production database and scoped Preview credentials, confirm isolated provider credentials/project and explicit resource/provider stop limits, and name the accountable operator. Do not use the current Preview environment for test traffic while database settings are shared with Production. No source, dependency, environment, database, deployment, test or local checkout changes were made. Vercel dashboard-navigation/export remains closed.


## Vercel team ownership clarification — 2026-12-06

A read-only Vercel team-membership query returned exactly one confirmed team member with the `OWNER` role. This establishes a project-team owner, but it does not establish a separately assigned telemetry-validation operator, monitoring coverage, provider-cost responsibility or explicit stop authority. The named operational operator requirement therefore remains **UNKNOWN / NOT SATISFIED** for I0. No member email, account identifier or secret was included in the planning record. No team membership or project settings were changed.

## I0 extended connected-account evidence — 2026-12-06

A further read-only Vercel API pass established:
- The planning branch has no branch-specific environment-variable overrides; it inherits ordinary Preview targets.
- Vercel AI Gateway returned no team, project, member or API-key budgets and no default-covered budgets. This is not a Gemini provider cap; the application uses the Google Gemini SDK directly.
- Project connector and project connector-connection inventories both returned empty lists. No Google Cloud/Gemini provider account connector is available in the connected tool set, so provider project identity, tier, live quotas, billing state, usage and provider spend controls cannot be inspected from the currently connected accounts.
- Separate Preview and Production GEMINI_API_KEY records remain present, but their underlying provider-project identity and credential distinctness are UNKNOWN. No secret was decrypted.
- The Prisma integration configuration reports a Free plan. Its billing snapshot, timestamped 2026-12-06T01:09:33Z, reports 14 operations for the December period and $0.00 charges. This does not reconcile the earlier user-supplied 382-operation observation; retain both as source/time-specific evidence rather than treating 14 as a corrected total.
- Prisma plan metadata conflicts on storage allowance (500 MB in vendor-plan metadata versus 2 GB in billing-plan metadata); the earlier 100,000-versus-200,000 monthly operation allowance discrepancy remains unresolved. These values are not safe test limits.

Google Gemini documentation states that rate limits are applied per project, not per API key, and vary by model and usage tier. Limits include requests per minute, input tokens per minute and requests per day. Separate API-key entries therefore do not establish isolated Preview quotas; a separately governed Google provider project is required for independent quota boundaries.

**I0 remains BLOCKED.** Preview and Production database-variable targets remain shared; provider-project separation and enforceable provider budget remain UNKNOWN; the Vercel AI Gateway budget inventory is empty but inapplicable to direct Gemini calls; and named operator/stop authority remains unverified. I1-I3 have not started. No secrets were decrypted, no source/configuration/database/deployment/test changes were made, and the modified local checkout remains untouched. Vercel dashboard-navigation/export remains closed.

## P1-A design review update — P0 freeze and remaining closure items — 2026-12-06

P0 remains incomplete and is temporarily **FROZEN** by explicit user direction until the agreed Vercel 30-hour waiting period expires. This is a sequencing pause, not P0 completion, waiver or permission to resume P0 work early.

The active workstream is P1-A design-only review. No P0 security/dependency, database/schema/history, operational/deployment or exit-acceptance tasks are to be resumed during the freeze.

**P1-A work completed in this review:**
- Revalidated current official WorkOS/Auth0 MFA and SSO documentation.
- Recorded WorkOS Hosted AuthKit TOTP/passkey/SSO evidence limits, its server-observed authentication-method transaction signal and backend TOTP challenge path.
- Recorded Auth0 passkey Action evidence and the first-login MFA challenge sequencing caveat; documented upstream SSO assurance limitations and per-connection claim mapping.
- Added provider-neutral server-side assurance-record requirements and D-021 A2/A3/SSO negative acceptance cases.
- Synchronized P1-A architecture, D-020 Decision Log addendum and provider evaluation worksheet.
- Reconciled the Section 11 checklist to distinguish design specification from implementation/test execution.
- Confirmed D-007, D-015–D-018 and D-021–D-025 as approved design decisions; D-019 remains a candidate preference only.

**Remaining P1-A design closure items:**
1. D-020 final provider decision and remaining A1/A2/A3, SSO, token/session, residency, contractual, support/SLA, recovery and pricing evidence.
2. Product-owner approval of account-linking policy.
3. Product-owner approval of data classification and customer contract/document-content lifecycle policy.
4. Final architecture/acceptance-criteria traceability and consistency review, followed by Design 1.0 consolidation and explicit complete-design approval.
5. Actual legacy-record mapping remains dependent on P0-R02 production schema/history evidence; D-024 policy is already approved.

No provider has been selected. No vendor outreach, account, procurement, contract, paid plan, staging connection, implementation, source/schema/dependency, environment/secret, deployment or production change is authorised. Formal P1-A Design 1.0 approval has not been requested or granted.


## P1-A provider commercial and contractual evidence update — 2026-12-06

The provider evaluation worksheet Section W now records current public pricing, support tiers, DPA and residency evidence. This supersedes older headline-price assumptions where inconsistent.

- WorkOS AuthKit: public pricing lists up to 1 million MAU free; SSO and Directory Sync each start at $125 per connection for the first 15, with volume discounts; separate charges apply for custom domain, log streaming and event retention. Its public DPA is dated 27 June 2023; its security review identifies AuthKit user/session/MFA data, US East customer data and US West replicated backups. Current service-specific terms, processing/use clarification, DPA execution and RPO/RTO remain outstanding.
- Auth0: the current pricing page shows a B2B/B2C selector; visible Free/Essentials/Professional/Enterprise headline prices are not a ContractLens B2B quote. The feature matrix shows account linking is not included on Free, while paid tiers include it; ContractLens must still own its authoritative identity-link model. B2B SSO/SCIM/Enterprise Connection entitlements require a B2B-specific quote.
- Auth0's current Okta DPA is Rev 011426 (14 January 2026), applies to Auth0 Customer Identity Cloud and must be correctly executed by the applicable customer entity. The May 2026 subprocessor list identifies selectable Public Cloud regions USA, Canada, UK, EU, Japan and Australia; sub-regions remain architecture-assigned, and CDN/support/subprocessor processing can extend beyond the selected region.
- Auth0 public-cloud backup/restore is customer-managed; Private Cloud restoration is a separate SKU. WorkOS service-specific backup/restore RPO/RTO also needs written confirmation.

Current D-020 gate states: IDP-01 OPEN; IDP-02/03/04 PARTIAL for both; IDP-07 PARTIAL for both; IDP-08 PARTIAL for both; IDP-09 OPEN for both; IDP-11 PARTIAL for both; IDP-12 OPEN for both. No provider is selected, no ContractLens DPA is executed and no comparable B2B quote exists. Vendor outreach remains unauthorised.


## P1-A account-linking policy approval — 2026-12-06

The product owner explicitly approved P1-A Architecture Section 24 on 2026-12-06. Account-linking policy and its acceptance criteria are now APPROVED as design requirements. The policy prohibits email/domain-based automatic merging, requires an authenticated existing account and fresh A2 for linking, verifies the new identity using the selected provider's A1 contract, enforces unique issuer+subject mapping, audits/notifies link changes and prevents identity linking from transferring tenant membership or privileges. Conflicts and recovery follow D-018.

**Policy approval:** Section 25 data classification and customer-content lifecycle policy is APPROVED. D-020 remains OPEN; no provider selected. P1-A Design 1.0 complete-design approval remains pending. P0 remains frozen under the user's direction.


## P1-A Section 25 product-owner approval — 2026-12-06

The product owner explicitly approved P1-A Architecture Section 25, Data Classification and Customer-Content Lifecycle, including its acceptance criteria. Sections 24 and 25 are now both approved as design policies. Section 25 approval covers classification defaults, Confidential customer content, no-training-by-default for third-party general-purpose AI processors, customer-content retention distinct from audit retention, scoped legal holds, controlled exports, deletion verification and backup tombstone/hold reapplication.

Exact retention periods, termination/export windows, deletion SLAs, backup-expiry cycles, processor-specific guarantees and regional commitments remain open legal/vendor/implementation inputs. D-020 remains OPEN with no provider selected; public evidence gates and final architecture/acceptance traceability remain outstanding before P1-A Design 1.0 can be presented for explicit approval. P0 remains frozen. No vendor outreach, implementation, provider, account, contract, source/schema/data, environment, deployment or production change is authorised.


## P1-A D-020 session revocation and exact-stack evidence — 2026-12-06

The public-documentation review is recorded in provider worksheet Section X and Architecture Section 17.18. WorkOS documents native AuthKit session listing/revocation and `session.revoked` events, and a Next.js 16 `proxy.ts` integration. Auth0 documents that JWT access tokens cannot be revoked after issuance and remain valid until expiry; refresh-token revocation is eventually consistent, while Enterprise OIDC Back-Channel Logout is supplemental. Auth0 also documents a Next.js 16 SDK v4 `proxy.ts` path.

**No gate passes on public documentation alone.** IDP-05 remains OPEN for both pending D-014 multi-instance/cache/stream denial tests and provider commitments. IDP-10 remains OPEN for both pending exact Next.js 16.3.6/Vercel staging tests. IDP-13 remains OPEN pending provider recovery/factor-reset evidence and D-018 bypass tests. D-020 remains OPEN; no provider selected. No vendor outreach, provider connection, implementation, source/configuration, environment, deployment or production change authorised. P0 remains frozen.


## P1-A D-020 provider recovery evidence update — 2026-12-06

Public evidence review now covers provider password recovery, MFA recovery codes, factor resets, passkey administration and support-mediated account recovery for WorkOS/AuthKit and Auth0. The detailed evidence and official source list are in the P1-A Identity Provider Evaluation Worksheet Section 8; architecture implications are in Section 17.19.

No provider recovery flow can replace ContractLens D-018 organisational ownership recovery. WorkOS documents password-reset revocation of active provider sessions but the reviewed public documentation does not establish a complete built-in lost-factor recovery-code journey. Auth0 documents recovery-code login, Management API recovery-code regeneration/full MFA reset and support-mediated reset; recovery-code login does not automatically re-enroll MFA, and password reset may not clear the ContractLens application session by itself.

IDP-02 and IDP-03 remain PARTIAL for both candidates; IDP-05 and IDP-13 remain OPEN for both. D-020 remains OPEN and no provider is selected. Written provider answers and isolated staging evidence are still required. No vendor outreach, provider connection, implementation, account/contract change or staging test is authorised. P0 remains frozen.


## P1-A D-020 evidence ownership and closure sequence — 2026-12-06

D-020's remaining work is now split into provider-owned written commitments and ContractLens-owned validation. Provider responses are needed for SSO assurance semantics, recovery/factor-reset proofing, revocation and token behaviour, full data-location/subprocessor commitments, DPA/AI/deletion terms, backup/restore/portability, SLA/support and comparable B2B pricing. ContractLens must independently test A1/A2/A3, tenant isolation, D-014 local revocation, D-018 recovery separation, identity-link uniqueness, exact-stack compatibility and restore/export.

The per-gate evidence register and vendor question set are in the P1-A Identity Provider Evaluation Worksheet Section 9; architecture Section 17.20 records the sequencing. Vendor outreach and staging tests remain unauthorised. No provider selected; D-020 remains OPEN. P0 remains frozen.


## P1-A tenant/workspace isolation source review — 2026-12-06

A read-only source traceability review against `main` confirmed that the current Prisma schema has no identity, organisation, workspace, membership or permission models, and the eight API handlers in the P1-A enforcement map have no visible principal/session/tenant authorization checks. Document operations are unscoped; chat generation and stop do not prove the full document/chat/message ownership chain; multi-document and comparison paths do not establish one common authorized scope; research resolves documents by ID; and Citation's independent foreign keys do not prove source-context consistency. The single-chat route also lacks an explicit check that a supplied chat belongs to the requested document.

The route-by-route evidence, target invariants and IDP-06 negative acceptance matrix are recorded in architecture Section 17.21 and provider worksheet Section 10. These are source-level findings, not a penetration test or proof of live production exposure; hosting-side controls remain unknown. IDP-06 remains OPEN for both providers. No tests or implementation changes were made.

An unresolved design point is the initial-release workspace access model: explicit WorkspaceMembership versus a documented organisation-membership inheritance rule. Resolve this before implementation; do not infer implicit access. P0 remains frozen.


## P1-A role/action matrix and resource-access consistency review — 2026-12-06

The D-025 consistency review is recorded in architecture Section 17.22 and provider worksheet Section 11. The role principles remain consistent with deny-by-default tenant/resource authorization, D-023 derived-source lineage and D-017's separate privileged-support domain, but several details are not yet implementation-ready.

**Historical review finding:** The Admin wording conflict and RA-02–RA-07 specification gaps were resolved by explicit product-owner approval of RA-01–RA-07. See the approved resolution record below and architecture Sections 17.23–17.24. The open status recorded in this earlier review is superseded. D-025 remains approved and unchanged. No implementation, tests, provider/account changes or production changes are authorised. P0 remains frozen.

## P1-A RA-01–RA-07 authorization resolutions — product-owner approved — 2026-12-06

The product owner explicitly approved RA-01 through RA-07 exactly as documented in architecture Sections 17.23–17.24 and provider worksheet Sections 12–13. The approved policy defines Admin membership boundaries, one-default-workspace membership, explicit document visibility, external document-read scope, non-transitive Owner delegation, just-in-time privileged support and narrowly controlled exceptional legal/incident access.

The package preserves approved D-025 and related D-007, D-008, D-014–D-018 and D-021–D-023. The consolidated Design 1.0 baseline is recorded in architecture Section 26. D-020 provider selection/evidence remains OPEN; complete P1-A approval remains pending. No implementation or tests are authorised. P0 remains frozen.

## P1-A consolidated authorization model — final consistency review — 2026-12-06

The consolidated authorization model and final consistency findings are recorded in architecture Section 17.24 and provider worksheet Section 13. The model passed final policy consistency review against approved D-007, D-008, D-014–D-018, D-021–D-023 and D-025. A3 phishing-resistant step-up for platform-support access is explicitly incorporated alongside separate platform dual control and Owner approval for customer content.

The P1-A Design 1.0 baseline is consolidated in architecture Section 26. This is not complete P1-A approval: D-020 provider selection/evidence gates remain OPEN; complete-design approval remains outstanding. No implementation or tests were performed. P0 remains frozen.


## P1-A Design 1.0 consolidation and final authorization-policy review — 2026-12-06

The product owner approved RA-01–RA-07. The P1-A architecture is now consolidated as a Design 1.0 baseline, with approved account-linking (Section 24), data classification/customer-content lifecycle (Section 25), and authorization clarifications (Sections 17.23–17.24). The final policy consistency review found no unresolved contradiction across approved D-007–D-025.

D-020 remains OPEN; no identity provider is selected. The complete P1-A Design 1.0 still requires explicit approval after D-020 is resolved or a bounded provider limitation and revised decision are explicitly accepted. P0 remains frozen. No implementation, tests, vendor outreach, staging connection, provider/account/environment or production change is authorised.

## P1-A D-020 consolidated evidence closure register — 2026-12-06

The provider evaluation worksheet Section 15 is now the controlling register for all 13 IDP gates. It reconciles public evidence already reviewed, missing provider-written commitments, ContractLens-owned tests, product-owner/legal/operations decisions, exact exit criteria and the required authorisation sequence.

**Current gate totals for each candidate:** 0 PASS; 6 PARTIAL (IDP-02/03/04/07/08/11); 7 OPEN (IDP-01/05/06/09/10/12/13). No weighted score or final provider selection is allowed while mandatory gates remain unresolved. WorkOS remains the conditional D-019 evaluation preference; Auth0 remains the fallback; neither is selected.

Continue only read-only public-evidence reconciliation and internal design/workload-assumption preparation. Product-owner approval is needed for representative workload assumptions. Vendor outreach/quotes/DPA negotiation, provider accounts/connections, staging tests, implementation and production changes each require separate explicit authorisation. D-020 remains OPEN; complete P1-A approval remains pending. P0 remains frozen.

## P1-A no-numbers provider commercial workload baseline — 2026-12-06

Created `docs/product-vision/P1_A_PROVIDER_COMMERCIAL_WORKLOAD_ASSUMPTIONS.md` as the internal qualitative baseline for future like-for-like WorkOS/Auth0 comparison. It covers the approved customer segment priorities and common tenant, identity, SSO/SCIM, MFA/passkey, audit, residency, support, recovery, portability and quote-normalisation assumptions.

No numeric workload quantities, customer counts, MAU, connection counts, percentages, prices, budgets, forecasts or capacity ceilings are assigned. Existing P0 synthetic numeric capacity scenarios remain unvalidated and are not adopted as P1-A commercial quote inputs. Any future numeric schedule requires explicit product-owner approval and evidence provenance.

IDP-12 remains OPEN; no comparable quote or provider selection. Internal planning only; vendor outreach, quote requests, provider connections, staging tests, procurement, implementation and production activity remain unauthorised. D-020 remains OPEN; P0 remains frozen.


## P1-A qualitative workload baseline approved; numeric input schedule prepared — 2026-12-06

The product owner approved the qualitative provider commercial workload assumptions baseline. Its scope is limited to segment priorities, qualitative identity/workload patterns, common comparison dimensions, unknowns discipline and quote-normalisation rules. A separate blank controlled numeric input schedule, `P1_A_PROVIDER_COMMERCIAL_NUMERIC_ASSUMPTIONS_SCHEDULE.md`, is prepared for future evidence-backed entries.

No numeric customer counts, MAU, connection counts, event volumes, adoption rates, budgets, prices, forecasts or capacity ceilings are populated or approved. Existing synthetic P0 capacity scenarios remain separate and unvalidated. Numeric values require evidence provenance and separate explicit product-owner approval.

IDP-12 remains OPEN for WorkOS and Auth0. No comparable quote or provider selection exists. The qualitative approval does not authorise vendor outreach, quote requests, provider connections, staging tests, procurement, implementation or production activity. D-020 remains OPEN; P0 remains frozen.


## P1-A numeric commercial assumptions schedule structure approved — 2026-12-06

The product owner approved the blank controlled numeric assumptions schedule as the template for future evidence-backed commercial inputs. This approval is limited to the schedule structure, field definitions, provenance controls and quote-normalisation method. No numeric customer quantities, MAU, connections, event volumes, forecasts, budgets, prices or capacity ceilings are approved or populated.

The synthetic P0 capacity scenarios remain excluded and P0 remains frozen. The next bounded step is to receive authorised evidence-backed or product-owner-supplied numeric inputs, document units/windows and provenance, and obtain separate explicit approval for each proposed assumption. This does not authorise customer-data extraction, P0 work, vendor outreach, quote requests, provider connections, staging tests, procurement, implementation or production changes.

IDP-12 and D-020 remain OPEN; no provider is selected and no quote or cost model exists.


## P1-A numeric evidence-intake framework approved — 2026-12-06

The product owner approved the evidence-intake and validation framework for future commercial workload quantities. Each proposed value must carry a precise definition, unit/measurement period, segment applicability, source/date, calculation method where derived, limitations/confidence, named owner and separate explicit approval. Missing values remain TBD, not zero; conflicting evidence must be reconciled. Synthetic P0 capacity scenarios remain excluded and P0 remains frozen.

This approval covers the intake process only. It does not approve numeric quantities, authorise customer-data extraction, P0 work, vendor outreach, quote requests, provider connections, staging tests, procurement, implementation or production changes. IDP-12 and D-020 remain OPEN; no provider is selected.


## P1-A free-only authentication decision and revised development path — 2026-12-06

The product owner directed that only free packages/services may be used. Paid identity-provider plans, per-connection charges, paid infrastructure add-ons and upgrades are excluded; capabilities that cannot be delivered safely without payment must be deferred.

The WorkOS managed production SSO/Directory Sync model is not free at the planned connection count. Auth0 Free publishes five organisations and one Enterprise Connection, below the approved base case of seven organisations and three SSO connections. Neither managed provider is selected. The prior public-price comparison remains historical research only.

The revised free-software path is self-hosted Better Auth using MIT-licensed `better-auth`, `@better-auth/sso` and `@better-auth/scim`. Better Auth Infrastructure is paid and excluded. SSO provider registration will be operator-managed; self-service SSO onboarding is deferred. SCIM remains gated on native interactive transaction support in the exact Prisma 7.10/PostgreSQL adapter. Application-owned tenant membership, authorization, A1/A2/A3 assurance, revocation, recovery, audit and lineage requirements remain unchanged.

The implementation sequence and acceptance criteria are recorded in `P1_A_FREE_ONLY_AUTHENTICATION_IMPLEMENTATION_PLAN.md`. The managed WorkOS/Auth0 D-020 selection is closed for the current release scope as DEFERRED / NO MANAGED PROVIDER SELECTED; this is not a PASS of the historical provider gates.

**Next development gate:** F0 read-only compatibility preflight and revised P1-A design consolidation. Main source inspection shows no authentication/session or tenant membership model, so authentication and tenant/resource authorization remain critical prerequisites before multi-customer development. Do not bypass the existing database/migration inconsistency, root `AGENTS.md` local Next.js documentation requirement, isolated non-production database requirement or P0 freeze. No package installation, source/schema/migration, test, environment, provider, deployment or production changes have been performed by this planning update.


## P1-A free-only Better Auth F0 compatibility preflight — 2026-12-06

Read-only inspection confirmed Next.js 16.3.6 and Prisma/Prisma Client/PostgreSQL adapter 7.10.0 in the authoritative main branch. The runtime uses PrismaPg with the generated client. The migration directory's `migration_lock.toml` still declares SQLite, creating a material mismatch with the PostgreSQL runtime/schema. Better Auth packages are not installed. The exact SCIM native-transaction behaviour is not tested; local installed Next.js documentation required by root `AGENTS.md` and isolated non-production database credentials remain unverified.

**Disposition:** F0 PARTIAL / BLOCKED. Do not install packages, generate/apply schema migrations or run auth tests until migration history is reconciled under the existing P0 controls, local Next.js guides are inspected, and a separate non-production database boundary is proven. No source/dependency/schema/migration/test/environment/deployment change occurred. P0 remains frozen.


## Controlling roadmap update — P1-A Design 1.0 approval and milestone closure — 2026-12-06

This entry is the current controlling P1-A status and supersedes earlier historical roadmap entries that describe WorkOS/Auth0 as preferred/fallback, provider selection as open, or P1-A Design 1.0 approval as pending. Those entries remain historical decision/evidence snapshots; they are not the current execution direction.

- [x] Reconcile the identity-provider direction to D-026: free-only, self-hosted Better Auth for detailed design; managed WorkOS/Auth0 deferred/not selected.
- [x] Reconcile the architecture against the approved policy decisions, RA-01–RA-07, account-linking policy and data-classification/customer-content lifecycle policy.
- [x] Consolidate P1-A Identity, Tenant and Server-Side Access-Control Architecture Design 1.0.
- [x] Obtain and record explicit product-owner approval on 2026-12-06.
- [x] Close the P1-A Design 1.0 approval milestone.
- [ ] Complete remaining F0 implementation-readiness evidence: local Authentication, Data Security, Route Handler and Proxy guide review; exact Prisma 7.10.0/PostgreSQL adapter transaction acceptance; isolated non-production database proof; and adapter pin/package resolution.
- [ ] Obtain separate explicit implementation authorisation after F0/P0 gates are satisfied.

**Current programme position:** P1-A Design 1.0 APPROVED / CLOSED; F0 PARTIALLY VERIFIED / IMPLEMENTATION BLOCKED; overall P1 Enterprise Foundations IN PROGRESS; P0 FROZEN. No implementation, migration, database, environment, provider-connection, deployment or production activity is authorised. The next bounded work is to complete the outstanding read-only F0 evidence without reopening P0 or repeating the historical managed-provider comparison.

## Controlling F0 update — complete local Next.js 16.3.6 documentation review — 2026-12-06

The complete local documentation collection has now been supplied and reviewed. It confirms Next.js 16.3.6 and all five requested files present: Authentication, Data Security, Route Handlers, Proxy guide and Proxy API reference. Collection time: 2026-12-06 17:16:56 +03:00; 3,405 lines; 124,988 bytes; SHA-256 bbde303c2cacdce3780788eb7ba2b00b2f0df60f1d5fbcfb7d5fab65e3c46df0. Detailed source-attributed findings are preserved in docs/product-vision/evidence/F0_NEXTJS_16_3_6_LOCAL_SECURITY_GUIDANCE_REVIEW_2026-12-06.md and implementation-plan Section 16.

**Security direction reaffirmed:** server-only DAL and minimal DTOs; each Server Action and Route Handler independently authenticates and authorizes; validate client-controlled input and enforce tenant/resource ownership from trusted server-side identity; Proxy, layouts and client UI gates are not authoritative authorization controls. Approved D-026 self-hosted Better Auth direction and P1-A Design 1.0 remain unchanged.

**Current controlling status:** P1-A Design 1.0 APPROVED / CLOSED. Local Next.js documentation preflight COMPLETE (5/5). Better Auth v1.7.29 adapter packaging RESOLVED. F0 remains PARTIALLY VERIFIED / IMPLEMENTATION BLOCKED by exact Prisma 7.10.0 + PostgreSQL adapter interactive transaction commit/rollback acceptance, unestablished isolated non-production DB/credentials, and PostgreSQL runtime/schema versus SQLite migration lock/initial SQL inconsistency under frozen P0 controls. SCIM remains disabled pending exact-stack transaction acceptance.

This entry supersedes earlier roadmap wording that the four local guides remained outstanding or Proxy review was incomplete. Historical entries remain as history. No implementation, tests, package/lockfile, schema/migration, database, provider, environment/secret, deployment or production activity was performed or authorised. P0 remains FROZEN; design approval is not implementation authorisation.

## Controlling F0 update — exact Prisma/PostgreSQL transaction compatibility accepted — 2026-12-06

The owner executed and verified the exact ContractLens-installed Prisma 7.10.0 + `@prisma/adapter-pg` 7.10.0 stack against a separately isolated disposable PostgreSQL 17 database using the generated Prisma client.

**Exact-stack acceptance: COMPLETE / PASS.** The test established a database connection, successfully committed an interactive transaction, deliberately raised an error inside a second interactive transaction and verified rollback, queried the resulting table to confirm only the committed row remained, removed the probe table, and exited with code 0. The disposable cluster listened only on `127.0.0.1:55432`; the pre-existing PostgreSQL service on port 5433 was not used or modified. No customer, Preview or Production database was accessed.

Detailed provenance and acceptance results are committed in `docs/product-vision/evidence/F0_PRISMA_7_10_0_POSTGRESQL_INTERACTIVE_TRANSACTION_ACCEPTANCE_2026-12-06.md`. The F0 implementation plan Section 18 and Progress Tracker contain the corresponding closure record.

**Updated F0 disposition:** local Next.js 16.3.6 documentation preflight COMPLETE (5/5); Better Auth v1.7.29 adapter packaging RESOLVED; independent disposable PostgreSQL isolation VERIFIED; exact Prisma interactive transaction commit/rollback COMPLETE / PASS. The sole remaining F0/P0 technical blocker is the PostgreSQL runtime/schema versus SQLite migration lock/initial SQL inconsistency under the existing P0 freeze. Therefore F0 overall remains PARTIALLY VERIFIED / IMPLEMENTATION BLOCKED; it is not represented as fully closed.

SCIM remains disabled and authentication implementation remains NOT AUTHORISED until the migration inconsistency is safely resolved under P0 governance and separate explicit implementation authorisation is granted. This transaction acceptance does not constitute an end-to-end Better Auth/SCIM test and does not authorise package installation, source/schema/migration changes, access to existing databases, provider connections, environment/secret changes, deployment or production operations.

P1-A Design 1.0 remains APPROVED / CLOSED. Overall P1 Enterprise Foundations remains IN PROGRESS. P0 remains FROZEN.


## Formal F0 closure and programme continuation — 2026-12-06

**F0 — Compatibility and Repository Preflight: COMPLETE / CLOSED.** The product owner explicitly authorised closure of the complete F0 milestone after reviewing the actual PowerShell acceptance output. All F0 components are marked complete:

| F0 component | Final status | Evidence |
|---|---|---|
| Local Next.js 16.3.6 security/request documentation review | **COMPLETE** | Five of five required documents reviewed; durable review record committed. |
| Better Auth v1.7.29 Prisma adapter packaging/import convention | **COMPLETE** | Resolved in the implementation plan. |
| Exact ContractLens Prisma 7.10.0 / Prisma Client / PostgreSQL adapter versions | **COMPLETE** | Local installed and locked versions confirmed. |
| Isolated disposable PostgreSQL 17 environment | **COMPLETE** | Loopback-only cluster at `127.0.0.1:55432`, synthetic database. |
| PrismaPg connection using generated ContractLens Prisma client | **PASS** | Owner-executed PowerShell test. |
| Prisma interactive transaction commit | **PASS** | Commit persisted. |
| Prisma interactive transaction rollback | **PASS** | Deliberate callback failure rolled back. |
| Persisted-state verification and cleanup | **PASS** | Only committed row remained; probe table removed; exit code 0. |
| Durable acceptance record | **COMMITTED** | `docs/product-vision/evidence/F0_PRISMA_7_10_0_POSTGRESQL_INTERACTIVE_TRANSACTION_ACCEPTANCE_2026-12-06.md`. |

### Deferred P0 technical risk — explicitly outside F0 closure

The PostgreSQL runtime/schema versus SQLite migration lock/initial SQL inconsistency remains unresolved. It is not marked fixed and was not exercised by the transaction probe. Per the product owner's direction, carry it forward for a later isolated CI/non-production validation workstream. Before any migration or deployment depends on this database path, CI/non-production must validate the intended provider, clean-database migration sequence, application compatibility and recovery/rollback behaviour. P0 remains frozen; do not touch existing database services, customer records, migration history, Preview or Production resources without a separate approval.

### Next planned milestone

**P1-F1 — Core identity and session foundation.** The next planning action is to prepare a bounded implementation plan and a separate CI/non-production database compatibility plan. P1-A Design 1.0 and F0 are closed. Authentication implementation, package installation, schema/migration changes, SCIM enablement, provider connections and deployment still require the separate explicit implementation/P0 approvals already defined in the programme controls.

P1 Enterprise Foundations remains IN PROGRESS. P2–P7 remain NOT STARTED. The roadmap does not represent the whole product as complete; it closes the current F0 milestone and identifies the next sequence.


## Current P1 delivery checkpoint — 2026-12-07

### P1-F1 — Core Identity and Session Foundation

**Status: COMPLETE within the defined P1-F1 scope.** This supersedes earlier historical snapshots in this document that described P1-F1 as not accepted or still in progress; those entries are retained as an audit trail of the work as it evolved.

**Evidence:**
- GitHub Actions [P1-F1 validation run #103](https://github.com/Pedurabo/ContractLens/actions/runs/47699620857) completed successfully.
- The workflow passed dependency-lockfile reconciliation, exact dependency installation, Prisma Client generation, disposable CI PostgreSQL schema provisioning, authentication tests, Next.js type generation, TypeScript, P1-F1-scoped ESLint, production build, and isolated Better Auth runtime/protected-route acceptance across two application instances.
- Local authentication test suite: **13 passed, 0 failed**.
- Application source head: `a7373b0fdec7c0238875ecfe4e3221987b020a2f` on `feature/p1-f1-core-identity-session`.
- PR #1 remains OPEN and DRAFT; it is not merged and is not approved for deployment.

**Delivered within F1:** verified-email gating, Better Auth/Prisma identity integration, verification-token lifecycle and delivery integration, session expiry and rotation, sign-out and self-service revoke-all, cross-instance revocation, minimal browser-facing session data, and fail-closed protected application routes. See the F1 implementation plan and PR #1 for the detailed file/test evidence.

**Explicit boundaries carried forward:**
- P1-F2 tenant/workspace membership, resource ownership and object-level authorization are not implemented by F1.
- Protected application data routes remain fail-closed (HTTP 503 for authenticated callers) until F2 authorization is implemented and accepted.
- Administrator-driven revocation of another user's sessions remains deferred until the authorization boundary exists.
- In-flight stream/download expiry and revocation semantics remain a cross-milestone acceptance item; F1 completion does not claim this requirement is closed.
- Live production email-provider/account validation remains separate from the CI/runtime acceptance evidence.
- The PostgreSQL runtime/schema versus SQLite migration-history inconsistency remains a deferred, unresolved P0 risk. No migration or shared/production database operation is implied by F1 completion.

### P1-F2 — Tenant and Resource Authorization

**Status: NEXT — bounded scope baseline drafted on 2026-12-07; pending explicit product-owner approval. Implementation has NOT STARTED.**

The next milestone must establish and enforce tenant/workspace membership, role/permission evaluation, resource ownership, object-level authorization and external ShareGrant access where applicable. It must cover protected reads and mutations, prevent cross-tenant access, address authorization-sensitive caching and privilege changes, and provide negative tests proving that unauthorized requests cannot disclose or mutate data.

**F2 exit gate:** protected application data is available only when identity is verified, the internal principal is active, tenant/workspace membership is valid, and the requested resource/action is authorized server-side. Remove the existing fail-closed gate only as part of an accepted F2 implementation with regression evidence.

P1-F3 Assurance, Audit and Recovery; P1-F4 Optional Self-Managed Enterprise Protocols; and P1-F5 Release Acceptance retain their existing planned/deferred sequencing. The overall P1 phase is not complete.


## P1-F2 scope baseline drafted — 2026-12-07

Created [P1-F2 Tenant and Resource Authorization Implementation Plan](P1_F2_TENANT_RESOURCE_AUTHORIZATION_IMPLEMENTATION_PLAN.md) as a draft for explicit product-owner review. It translates approved P1-A Design 1.0 and RA-01–RA-07 into a bounded scope, route matrix, negative/positive acceptance matrix, implementation sequence, exit criteria and open decisions.

The source baseline was checked on `feature/p1-f1-core-identity-session` at `a7373b0fdec7c0238875ecfe4e3221987b020a2f`. The current `resourceAuthorizationGate()` in `lib/auth/session.ts` deliberately returns no-store HTTP 503, and the protected handlers call it before protected processing. The current Prisma schema has the F1 authentication models and legacy document/chat/citation models, but no implemented ContractLens organisation/workspace/resource-authorization model.

**Current disposition:** scope baseline DRAFT / NOT APPROVED; P1-F2 implementation NOT STARTED / NOT AUTHORISED. Keep the 503 gate. The PostgreSQL runtime/schema versus SQLite migration-history inconsistency remains an unresolved P0 risk and must not be bypassed for F2. No source, schema, dependency, migration, database, environment, provider, deployment or production changes were made by this planning checkpoint.


## P1-F3 approval checkpoint — 2026-12-07

**Status: APPROVED BASELINE; implementation authorised to proceed in sequence.**

The product owner approved `P1_F3_WORKFLOW_INTEGRATION_DETAILED_BASELINE.md` on 2026-12-07. The baseline governs the shared F3 foundation and W1–W6 sequence, mandatory server-derived identity, authorization-before-access, tenant isolation, complete source lineage, auditability, acceptance testing and per-operation enablement controls. W7 document deletion remains deferred pending a separate lifecycle/retention definition.

Implementation is to proceed one work package at a time, beginning with the shared F3 foundation and W1 document ingestion. This baseline approval does **not** enable any protected operation. Existing HTTP 503 fail-closed gates remain until each operation independently passes its acceptance criteria and receives separate explicit product-owner enablement approval.

No production/shared database, infrastructure, deployment or migration-history changes are authorized. P0 remains indefinitely frozen; PR #1 remains draft and unmerged; preserve `.vercel/` and unrelated working-tree contents.


## Programme checkpoint — 2026-12-12 — W1 accepted

This checkpoint supersedes earlier P1-F3 statements in this document that say implementation had not started or that W1 remained pending. Those statements are historical and must not be used as the current status.

### Completed
- P0 administrative closure and freeze — retained; not reopened.
- P1-A Design 1.0 — approved / closed.
- F0 compatibility and repository preflight — complete / closed.
- P1-F1 Core Identity and Session Foundation — complete within accepted scope.
- P1-F2 Tenant and Resource Authorization — complete / accepted.
- P1-F3 approved detailed baseline — approved and controlling.
- **P1-F3 W1 Document Ingestion — ACCEPTED / COMPLETE (2026-12-12).** Owner confirms implementation, migrations, live private-storage provider verification and acceptance/regression evidence complete. The W1 acceptance tracker was updated locally to record “W1 ACCEPTANCE: COMPLETE”.

### Remaining in P1-F3
1. W2 Single-document chat — not yet accepted.
2. W3 Multi-document chat — not yet accepted.
3. W4 Document comparison — not yet accepted.
4. W5 Document research — not yet accepted.
5. W6 Chat stopping — not yet accepted.
6. W7 Document deletion — deferred; requires separate lifecycle/retention/recovery definition and approval.

The approved F3 baseline sequence and its authorization-before-access, tenant isolation, lineage, audit and fail-closed principles remain controlling. Do not repeat W1 implementation or regression testing.

### Subsequent phases
- P1-F4 Security and Operational Hardening — planned; follows workflow integration.
- P1-F5 Release and Deployment Readiness — planned; separate release-readiness and deployment decision.
- P2 Contract Intelligence, P3 Contract Lifecycle Management, P4 Obligations and Compliance, P5 Specialist Intelligence, P6 Integrations and Commercialisation, and P7 Hardening and Acceptance — future roadmap phases; their target capabilities are not represented as delivered by W1 acceptance.

### Release boundary
W1 acceptance does not authorize production deployment, production configuration changes, removal of HTTP 503 gates, or opening the public upload route. Every operation requires its own acceptance and separate explicit enablement approval. P0 remains frozen. No application, database, infrastructure or deployment change is part of this documentation checkpoint.
