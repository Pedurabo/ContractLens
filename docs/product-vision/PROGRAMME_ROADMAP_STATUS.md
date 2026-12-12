# ContractLens Enterprise Platform — Consolidated Programme Roadmap and Status

**Status date:** 2026-12-12  
**Repository:** `Pedurabo/ContractLens`  
**Documentation branch:** `product/enterprise-platform-vision`  
**Application source branch:** `feature/p1-f3-workflow-integration` (application implementation workstream; consult current GitHub branch state for commit-level source authority)  
**Programme direction:** Full enterprise platform  
**Current phase:** P1 — Enterprise foundations  
**Current closed milestones:** P1-A Design 1.0; F0 Compatibility and Repository Preflight; P1-F1 Core Identity and Session Foundation (within defined scope); P1-F2 Tenant and Resource Authorization; P1-F3 W1 Document Ingestion and W2 Single-document chat  
**Current milestone:** P1-F3 — Workflow Integration (ACTIVE; approved detailed baseline; W1–W2 ACCEPTED / COMPLETE; W3 PostgreSQL service tests passed 6/6; HTTP handler/gate tests 3/3; regression 123/123; TypeScript/build passed; runtime and separate-process acceptance tests authored, execution pending; W4–W6 remain; W7 deletion deferred)

> This is the concise, operational tracking view. The [Master Roadmap](MASTER_ROADMAP.md) remains the authoritative scope and phase-exit definition; the [Progress Tracker](PROGRESS_TRACKER.md) is the session hand-off record; the [Decision Log](DECISION_LOG.md) remains authoritative for product decisions.

## 1. Status legend and governance

| Status | Meaning |
|---|---|
| **COMPLETE / CLOSED** | Explicitly accepted with supporting evidence. |
| **APPROVED / CLOSED** | Design or policy approved; does not imply implementation. |
| **IN PROGRESS** | Work is active and has a bounded next action. |
| **PLANNED** | Sequenced but not started. |
| **DEFERRED** | Deliberately postponed; retained as a tracked item. |
| **BLOCKED** | Cannot proceed until a named dependency or decision is resolved. |
| **NOT STARTED** | No accepted implementation or completion evidence yet. |
| **FROZEN** | No work or changes permitted until separately released. |

Completion is evidence-based. A design approval is not an implementation approval. A local test is not production acceptance. A deferred risk must remain visible and must not be described as technically resolved.

## 2. Programme dashboard

| Phase / milestone | Status | Current disposition |
|---|---|---|
| P0 — Product and technical baseline | **ADMINISTRATIVELY COMPLETE / INDEFINITELY FROZEN** | Owner-directed closure effective 2026-12-07. No P0 work or changes until explicit owner unfreeze. Recorded technical findings remain unresolved historical risks; they are not being worked. |
| P1 — Enterprise foundations | **IN PROGRESS** | P1-A design and F0 preflight are closed; implementation foundations remain. |
| P1-A — Identity, tenant and server-side access-control Design 1.0 | **APPROVED / CLOSED** | Product-owner approval recorded 2026-12-06. |
| F0 — Compatibility and Repository Preflight | **COMPLETE / CLOSED** | All F0 acceptance items completed and recorded 2026-12-06. |
| P1-F1 — Core identity and session foundation | **COMPLETE WITHIN DEFINED SCOPE (2026-12-07)** | CI run #103 succeeded; local authentication tests passed 13/13. Delivered verified-email gating, identity/session lifecycle, cross-instance revocation, self-service revoke-all, minimal session DTO and fail-closed protected routes. Deferred boundaries are carried forward explicitly; PR #1 remains open and draft. |
| P1-F2 — Tenant and resource authorization | **COMPLETE / ACCEPTED (2026-12-07)** | Commits `09e4d4b` and `a125bb9`; [CI #145](https://github.com/Pedurabo/ContractLens/actions/runs/47891480697) passed 118 pure tests, 54 database-backed tests and 2 runtime regressions; HTTP acceptance passed across two instances. Remaining unsupported operations retain HTTP 503 gates. |
| P1-F3 — Workflow Integration | **ACTIVE — W1–W2 ACCEPTED; W3 IMPLEMENTED, SERVICE-LEVEL POSTGRESQL TESTS PASSED, FORMAL ACCEPTANCE PENDING** | At application head `abbe05d2c374b04e66ff8222e4917b29f0800bd6`, PostgreSQL acceptance (6/6), isolated HTTP handler/gate tests (3/3), full regression (123/123), TypeScript, production build and lint (0 errors, 3 warnings) passed. Remaining: live Next.js HTTP/runtime verification and separate-process/deployed-instance revocation consistency. W7 deletion deferred. |
| P1-F4 — Security and Operational Hardening | **PLANNED / NOT STARTED** | Security assurance, operational resilience and hardening after workflow integration baseline. |
| P1-F5 — Release and Deployment Readiness | **PLANNED / NOT STARTED** | Release controls and deployment readiness after accepted foundations and hardening. |
| P2 — Contract intelligence | **NOT STARTED** | Starts after required P1 foundations and dependencies. |
| P3 — Contract lifecycle management | **NOT STARTED** | Governed request-to-execution lifecycle. |
| P4 — Obligation and compliance management | **NOT STARTED** | Source-linked obligations, controls and evidence. |
| P5 — Specialist intelligence | **NOT STARTED** | Validated specialist workflows and provenance. |
| P6 — Integrations and commercialisation | **NOT STARTED** | Billing, entitlements, integrations and customer operations. |
| P7 — Hardening and acceptance | **NOT STARTED** | Programme-level release and enterprise acceptance. |


## 2A. Latest implementation checkpoint — 2026-12-12

### P1-F3 W3 PostgreSQL service acceptance — 2026-12-12

The dedicated local PostgreSQL database `contractlens_w3_acceptance_20261212` was initialized with the repository's PostgreSQL-specific migration set. The user verified 25 application tables, including the W3 lineage, audit and grant tables. On application source head `33806285779a0a297e5b2243016c89596b26e3e8`, `npm run test:chat-multi-db` passed **4/4**: ordered source lineage/citations/completion audit persistence; atomic mixed-source denial before provider/persistence; revocation observed through a second independent Prisma client; and transactional rollback on citation-persistence failure with FAILURE audit.

This closes the original four-scenario PostgreSQL service-test scope only. A follow-on application commit `ac4e87b` now adds three further scenarios: revocation denial from two separately constructed service instances backed by independent Prisma clients, provider failure with FAILURE audit/no chat persistence, and audit-persistence failure with fail-closed rollback/no false completion. These additions are authored but **not yet executed**. They do not establish separate operating-system application processes or a live HTTP request lifecycle. W3 remains formally unaccepted pending execution of the expanded suite, isolated HTTP lifecycle/live 503-gate evidence, and any remaining two-process revocation evidence. The service remains unwired to the public route; `POST /api/chat/multi` stays HTTP 503.

No production/shared database, deployment, configuration, infrastructure, migration-history or public-route change was made or authorized.

## 2A. Latest implementation checkpoint — 2026-12-07

### P1-F2 implementation checkpoint — 2026-12-07

P0 is administratively complete and indefinitely frozen until explicit owner unfreeze; historical P0 findings remain unresolved and untouched. P1-F2 is ACTIVE. The source inventory covers 79 tracked files and eight protected API route files. The pure document-policy and trusted tenant-context slices are implemented; CI run #10 passed Prisma Client generation, disposable PostgreSQL schema provisioning without migrations, 63/63 tests and F2-scoped ESLint. This is not yet repository/database/route isolation evidence. Keep the F1 HTTP 503 gate until full F2 acceptance.


### P1-F1 — COMPLETE within defined scope

- GitHub Actions [run #103](https://github.com/Pedurabo/ContractLens/actions/runs/47699620857): SUCCESS.
- Local authentication tests: **13 passed, 0 failed**.
- Validated workflow included lockfile reconciliation, exact dependency install, Prisma generation, disposable CI PostgreSQL schema provisioning, authentication tests, Next.js type generation, TypeScript, F1-scoped ESLint, production build and two-instance Better Auth runtime/protected-route acceptance.
- Validated application head: `a7373b0fdec7c0238875ecfe4e3221987b020a2f` on `feature/p1-f1-core-identity-session`.
- PR #1 remains OPEN / DRAFT / NOT MERGED. No deployment or merge is authorized.

**Delivered:** verified-email gating, Better Auth/Prisma identity integration, verification-token lifecycle and delivery integration, session expiry/rotation/revocation, cross-instance revocation, self-service revoke-all, minimal browser-facing session DTO, and protected-route fail-closed enforcement.

**Deferred boundaries:** F2 tenant/resource authorization; administrator-driven revocation of another user's sessions; in-flight stream/download expiry/revocation semantics; live production email-provider/account validation; and the separate unresolved PostgreSQL/SQLite migration-history risk. F1 completion does not enable protected application data access.

### P1-F2 — NEXT

The next controlled activity is to baseline and approve F2 scope and acceptance criteria. Implementation must cover tenant/workspace membership, role/permission evaluation, resource ownership, object-level authorization, cross-tenant isolation, protected reads and mutations, and negative/no-side-effect tests. The existing authenticated protected-route HTTP 503 gate must remain until F2 is implemented, verified and accepted.

P1-F3, P1-F4 and P1-F5 retain their existing planned/deferred status. Overall P1 remains IN PROGRESS.

## 3. Closed milestones and evidence

### 3.1 Product direction and programme baseline

- [x] Full enterprise-platform direction established.
- [x] Twelve target capability domains and phased P0–P7 roadmap established.
- [x] Evidence-based milestone status and change-control rules established.
- [x] Authoritative repository and documentation/application branch roles recorded.
- [x] P0 freeze and exclusions recorded.

### 3.2 P1-A — Identity, tenant and server-side access-control Design 1.0

- [x] D-026 free-only identity direction approved: self-hosted Better Auth selected for detailed design; managed WorkOS/Auth0 paid plans deferred/not selected.
- [x] Approved policy and authorization baseline reconciled.
- [x] RA-01–RA-07 authorization resolutions recorded.
- [x] Account-linking and data-classification/customer-content lifecycle policies retained.
- [x] Consolidated Identity, Tenant and Server-Side Access-Control Design 1.0 explicitly approved 2026-12-06.
- [x] P1-A Design 1.0 marked APPROVED / CLOSED.

**Boundary:** P1-A approval is design approval. It does not by itself authorise application implementation, package installation, database/schema/migration changes or deployment.

### 3.3 F0 — Compatibility and Repository Preflight

**COMPLETE / CLOSED — 2026-12-06**

- [x] ContractLens locked Prisma 7.10.0, Prisma Client 7.10.0, `@prisma/adapter-pg` 7.10.0 and `pg` 8.23.0 identified.
- [x] Better Auth v1.7.29 Prisma adapter packaging/import convention resolved.
- [x] Local Next.js 16.3.6 Authentication, Data Security, Route Handlers, Proxy guide and Proxy API reference reviewed (5/5).
- [x] Disposable PostgreSQL 17 cluster established separately from the existing PostgreSQL service.
- [x] Disposable cluster bound to `127.0.0.1:55432`; synthetic database `contractlens_f0_tx_test`.
- [x] Actual generated Prisma client loaded with the installed PrismaPg adapter.
- [x] Prisma client connected and database-backed operations succeeded.
- [x] Interactive transaction commit passed.
- [x] Interactive transaction rollback passed after deliberate callback failure.
- [x] Follow-up query confirmed committed state persisted and rolled-back state did not.
- [x] Probe table cleanup passed.
- [x] Test process exited with code 0.
- [x] Durable evidence committed: [F0 Prisma/PostgreSQL transaction acceptance](evidence/F0_PRISMA_7_10_0_POSTGRESQL_INTERACTIVE_TRANSACTION_ACCEPTANCE_2026-12-06.md).
- [x] Formal closure recorded in the [authentication implementation plan, Section 19](P1_A_FREE_ONLY_AUTHENTICATION_IMPLEMENTATION_PLAN.md).

**Isolation boundary:** the pre-existing PostgreSQL Windows service on port 5433 was not used or modified. No customer, Preview or Production database was accessed.

## 4. Deferred technical risk and CI validation plan

### RISK-P0-DB-01 — PostgreSQL runtime/schema versus SQLite migration inconsistency

**Status: FROZEN HISTORICAL RISK — P0 ADMINISTRATIVELY COMPLETE / INDEFINITELY FROZEN under D-028. Not technically resolved; no action is authorised until explicit product-owner unfreeze.**

The runtime/schema configuration and migration lock/initial SQL history indicate a PostgreSQL-versus-SQLite inconsistency. F0's transaction test proves Prisma's interactive transaction capability against a disposable PostgreSQL database; it does not validate the application's full migration history. P1-F2 has proceeded with its own schema validation using disposable CI PostgreSQL and no migrations; this does not change or resolve the frozen P0 history.

**Historical validation checklist — retained for reference only; not an active task list while P0 is frozen:**

- [ ] Obtain separate product-owner approval for a bounded P0 migration/provider reconciliation.
- [ ] Define the intended database provider and migration authority.
- [ ] Provision a dedicated isolated CI/non-production database with disposable synthetic data.
- [ ] Validate the complete migration sequence from a clean database.
- [ ] Validate application schema compatibility and representative read/write paths.
- [ ] Exercise rollback/recovery and repeatability.
- [ ] Add the checks to CI and retain logs/artifacts as evidence.
- [ ] Obtain explicit approval before any shared, Preview or Production database change.

**Do not:** access customer records; connect to or modify the existing PostgreSQL service; inspect or rewrite migration history outside the approved read-only scope; run migrations against shared or production resources; alter environment secrets; or deploy as part of this deferred risk item.

## 5. Remaining P1 work

### P1-F1 — Core identity and session foundation

**Status: IN PROGRESS — implementation authorised and underway on `feature/p1-f1-core-identity-session`.**

**Prepared plan:** [P1-F1 File-Level Implementation Plan and Test Matrix](P1_F1_CORE_IDENTITY_SESSION_IMPLEMENTATION_PLAN.md).

**Package/framework compatibility:** documented compatibility confirmed for Better Auth 1.7.29 and its Prisma adapter 1.7.29 with the locked Next.js 16.3.6, React 19.2.8 and Prisma 7.10.0 stack. Runtime acceptance passed in run #30; run #33 passed sign-in session rotation and run #35 passed a two-instance session-revocation check against disposable PostgreSQL 17, with 8 ms observed denial after the successful sign-out response. Privilege-change rotation, full route/method and existing-workflow regression, and final review remain.

**Implementation started:** core server/client auth modules, session policy, Prisma auth/principal models, auth endpoint, sign-in/sign-up screens, session-aware home controls, and guards on all eight existing protected API route files have been committed to the feature branch. Protected data routes currently fail closed until F2 authorization is implemented.

**CI evidence through run #23 (2026-12-06):** lockfile resolution, clean `npm ci`, Prisma Client generation, session-policy tests, Next.js type generation and TypeScript type-check passed. Repository-wide ESLint then failed with 35 errors and 5 warnings in legacy API/UI/extraction files; the F1 branch changes to the existing API routes are limited to authentication-gate additions, while the lint findings are in pre-existing handler/UI code. The workflow was updated in commit `866e9e8` to run ESLint with all configured rules on F1-owned auth modules, auth endpoint, sign-in/sign-up pages and the F1-updated home page, leaving unrelated legacy lint debt visible for separate remediation. Run #24 passed F1-owned lint but the production build failed because the legacy Gemini module throws when `GEMINI_API_KEY` is absent during build-time module collection. Commit `22e2453` supplies a clearly inert CI-only placeholder. Run #25 passed the complete workflow, including the production build; no real Gemini credential was used and CI did not call the API. The generated lockfile is committed on the feature branch as `1c7846f`.

**P0/CI sequencing:** F0 remains COMPLETE/CLOSED. The deferred PostgreSQL/SQLite migration validation is a later CI/CD work item and does not block F1 code implementation. It is not represented as technically fixed; no shared/production database or migration operation is part of this branch.

**Scope confirmation — 2026-12-06:** The first F1 task scope is confirmed against the approved P1-A Design 1.0. F1 covers the free, self-hosted Better Auth core identity and application-session foundation; server-side session/principal resolution; authentication enforcement at every protected Route Handler and Server Action; server-only data-access patterns and minimal DTOs; session expiry, rotation and revocation foundations; and regression preservation of existing user workflows. ContractLens remains authoritative for internal identity links, organisation/workspace membership, roles, permissions, resource ownership, sharing grants, assurance, recovery, audit and revocation policy.

**Normative controls:** use verified issuer + subject for federated identity linking; never auto-link by email, domain or display name. Never trust client-supplied user, tenant, workspace, role or permission claims. Use secure, HttpOnly, SameSite cookies and server-managed session state. Apply the approved 12-hour absolute session lifetime and one-hour inactivity timeout; rotate session identifiers after authentication and privilege changes. Implement local session denial/revocation without relying solely on provider logout. Preserve D-014's maximum five-second authorisation-cache lifetime, at-least-every-five-second in-flight stream/download revalidation and global denial within 30 seconds after committed revocation; full cross-resource acceptance remains dependent on F2/F5 coverage.

**Explicit F1 exclusions / sequencing:** tenant and workspace membership resolution, resource ownership and object-level authorization, ShareGrant and external-counterparty access are F2 scope; A1/A2/A3 MFA assurance, authoritative audit implementation and full account/factor/sole-Owner recovery are F3 scope; operator-managed OIDC/SAML and SCIM are F4 scope and SCIM remains disabled; release-wide acceptance is F5. F1 must not expose protected content through authentication-only checks while resource authorization is incomplete. P1-A's approved policy remains binding across all milestones.

**Implementation gate:** explicit product-owner implementation authorisation was received on 2026-12-06 and implementation is underway on the dedicated feature branch. This does not authorise a database migration, shared/production database access, provider connection, secret/environment changes or deployment. The deferred PostgreSQL runtime/schema versus SQLite migration inconsistency remains an open P0 risk and must pass separately approved isolated CI/non-production validation before migration or production-facing rollout.

- [x] Confirm implementation scope against approved P1-A Design 1.0.
- [x] Prepare file-level implementation plan and test matrix.
- [x] Confirm free-only package versions and exact framework compatibility (documented peer ranges and Next.js 16 compatibility confirmed; runtime auth smoke test remains pending implementation).
- [x] Obtain explicit product-owner implementation go-ahead (2026-12-06).
- [ ] Complete authentication/session lifecycle implementation and runtime acceptance.
- [ ] Enforce server-side authentication on every protected Route Handler and Server Action.
- [ ] Use server-only data-access patterns and minimal DTOs.
- [ ] Implement session revocation, expiry and recovery controls.
- [ ] Add unit/integration/regression tests and CI checks.
- [ ] Verify existing user workflows remain intact.
- [ ] Record evidence and close F1 only after acceptance.

### P1-F2 — Tenant and resource authorization

- [ ] Implement trusted tenant/workspace membership resolution.
- [ ] Enforce resource ownership and tenant scope in server-side data access.
- [ ] Add cross-tenant and IDOR regression tests.
- [ ] Verify document, chat, comparison, research and derived-resource access.
- [ ] Verify storage authorization and non-public file access.
- [ ] Record audit attribution and acceptance evidence.

### P1-F3 — Assurance, audit and recovery

- [ ] Implement approved MFA and account assurance policy.
- [ ] Implement security-relevant audit events and administrative history.
- [ ] Implement account recovery and session revocation flows.
- [ ] Validate data retention, deletion, export and privacy controls.
- [ ] Validate backup/restore and operational recovery in isolated environments.

### P1-F4 — Optional self-managed enterprise protocols

- [ ] Evaluate OIDC/SAML only after core authentication and tenant foundations.
- [ ] Keep SCIM disabled until end-to-end transaction and provisioning tests pass.
- [ ] Keep provider configuration operator-managed; paid Better Auth Infrastructure remains excluded.
- [ ] Verify provisioning never grants application permissions implicitly.

### P1-F5 — Release acceptance

- [ ] Complete tenant-isolation and authorization regression suites.
- [ ] Complete security and dependency checks.
- [ ] Complete operational monitoring, backup/restore and incident runbooks.
- [ ] Complete accessibility, usability and user acceptance.
- [ ] Obtain explicit release approval.

## 6. Future product phases

### P2 — Contract intelligence

- [ ] Repository metadata, folders/tags, ownership and search.
- [ ] Version lineage, amendments and relationship mapping.
- [ ] OCR/scanned-document processing where supported.
- [ ] Structured extraction with source provenance.
- [ ] Clause taxonomy, playbooks and configurable schemas.
- [ ] Evidence-backed risk findings and review workflow.
- [ ] Portfolio analytics, comparison and AI evaluation/regression datasets.

### P3 — Contract lifecycle management

- [ ] Contract request and intake.
- [ ] Templates and approved clause library.
- [ ] Controlled drafting, editing and redlining.
- [ ] Negotiation and version history.
- [ ] Approval routing, delegation and separation of duties.
- [ ] Counterparty collaboration with scoped access.
- [ ] E-signature integration if selected.
- [ ] Execution package and signed-version registration.

### P4 — Obligation and compliance management

- [ ] Source-linked obligation extraction and human confirmation.
- [ ] Obligation register, owners, triggers and due dates.
- [ ] Renewal, notice and recurring-event calculations.
- [ ] Evidence submission, review and acceptance.
- [ ] Reminders, escalation and delegation.
- [ ] Compliance requirement/control mapping and remediation.

### P5 — Specialist intelligence

- [ ] Counterparty due diligence using authorised sources.
- [ ] Jurisdiction-aware legal knowledge with source currency.
- [ ] Primary-source regulatory content and provenance.
- [ ] Cross-border contract context.
- [ ] Dispute/evidence workspaces, chronology and integrity-preserving export.
- [ ] Industry-specific workflows validated with customers.

### P6 — Integrations and commercialisation

- [ ] Verify billing provider decision and payment workflows.
- [ ] Server-side payment verification and webhook idempotency.
- [ ] Backend-enforced entitlements and usage metering.
- [ ] API/webhook developer experience.
- [ ] Identity, document-store, e-signature, email and business-system integrations.
- [ ] Import/export, onboarding and support tooling.
- [ ] Commercial packaging and pricing validation.

### P7 — Hardening and acceptance

- [ ] Threat modelling and security testing.
- [ ] Tenant-isolation, authorization and regression suites.
- [ ] Dependency, static and dynamic analysis.
- [ ] Load, latency and large-document performance tests.
- [ ] Accessibility and usability evaluation.
- [ ] Backup/restore and disaster-recovery exercises.
- [ ] Monitoring, alerting, incident response and support runbooks.
- [ ] Data lifecycle/privacy verification and user acceptance.
- [ ] Explicit release approval.

## 7. Next session hand-off

**Current completed milestone:** F0 — COMPLETE / CLOSED.  
**Current approved design:** P1-A Design 1.0 — APPROVED / CLOSED.  
**Current active milestone:** P1-F1 — Core identity and session foundation; implementation underway on `feature/p1-f1-core-identity-session`. Latest CI run #30 passed dependency installation, Prisma generation, disposable PostgreSQL schema provisioning, session-policy tests, Next.js type generation, TypeScript, F1-owned lint, production build and bounded runtime authentication/session acceptance. All eight protected API route files returned 401 without a session; authenticated requests remain fail-closed with 503 pending F2. Next: complete session-rotation and broader revocation/workflow acceptance. Do not proceed to F2 until F1 acceptance is complete. Do not proceed to F2 until F1 acceptance is complete.  
**Parallel prerequisite:** prepare RISK-P0-DB-01 isolated CI/non-production validation plan.  
**Do not touch:** existing PostgreSQL service on port 5433; customer/Preview/Production data; migration history; application dependencies/source/schema; provider connections; environment secrets; deployment. Any change to these requires separate scoped approval.

For every session, update this file and `PROGRESS_TRACKER.md` with completed evidence, verification results, deferred risks, blockers and one next action.


## 12. CI run #25 production-build acceptance — 2026-12-06

GitHub Actions run [#25](https://github.com/Pedurabo/ContractLens/actions/runs/47669849147), for commit `22e2453114c2532bcf08a7927d3289e5cefabe57`, completed successfully. The single job **Install, test, type-check, lint and build** concluded `success`.

- [x] Locked dependency installation.
- [x] Prisma Client generation.
- [x] Session-policy unit tests.
- [x] Next.js type generation.
- [x] TypeScript type-check.
- [x] F1-owned ESLint validation with configured rules intact.
- [x] Next.js production build, using only the inert CI build-time `GEMINI_API_KEY` placeholder introduced in `22e2453`; no Gemini API call or real provider credential was used.

The run reports one warning; the overall job conclusion is successful. This is a CI build/quality milestone only. It does not establish end-to-end Better Auth runtime acceptance, production readiness, repository-wide lint cleanliness, database migration validity or F2 resource authorization.

**F1 remains IN PROGRESS.** Remaining acceptance includes real runtime sign-up/sign-in/session resolution/logout, cookie attributes, inactivity and absolute expiry, session rotation/revocation, and protected-route unauthenticated denial/no-data-disclosure tests. Protected data routes must remain fail-closed until F2 tenant/resource authorization is implemented. Do not proceed to F2 until F1 acceptance is complete. No migration, shared/production database, provider connection, secret or deployment was touched.


## 13. Runtime authentication and protected-route acceptance — 2026-12-06

GitHub Actions run [#30](https://github.com/Pedurabo/ContractLens/actions/runs/47671554027), for source commit `df5eb1c109fed198f63a83d2f0004dc4e9b97de2`, completed successfully. Its single job, **Install, test, type-check, lint, build and runtime acceptance**, concluded `success`.

The workflow provisioned a fresh disposable PostgreSQL 17 service and synchronized the current Prisma schema with `prisma db push`. This did not execute or alter the repository migration history. The service was destroyed at job completion.

**Verified in the runtime smoke test:**
- [x] Sign-up creates a Better Auth user and one active ContractLens principal.
- [x] Production session cookie includes HttpOnly, Secure and SameSite=Lax attributes.
- [x] Server-side session resolution succeeds after sign-up.
- [x] Sign-in succeeds and issues a session cookie.
- [x] A session past its inactivity expiry is rejected by a protected route.
- [x] A session older than 12 hours is rejected even when its rolling expiry is in the future.
- [x] Sign-out removes/revokes the persisted session; subsequent protected requests return 401.
- [x] Unauthenticated requests to all eight protected API route files return 401 with no-store responses.
- [x] An authenticated request to a protected data route returns the deliberate fail-closed 503 until F2 authorization exists; no protected data is returned.
- [x] Existing session-policy unit tests, dependency installation, Prisma generation, schema provisioning, Next.js type generation, TypeScript, F1-owned ESLint and production build all pass.

**Still outstanding for F1:** session identifier rotation after authentication and privilege changes; wider administrative and multi-instance revocation acceptance against D-014's global-denial bound; complete route/method coverage and existing workflow regression; and final F1 security/acceptance review. The bounded runtime test does not establish repository-wide lint cleanliness or production acceptance.

**Disposition:** P1-F1 remains IN PROGRESS. Do not proceed to F2 yet. Protected data routes remain fail-closed. The PostgreSQL runtime/schema versus SQLite migration-history inconsistency remains a separate deferred P0 risk; the disposable schema push above does not validate or reconcile migration history. No shared/production database, provider connection, secret, customer data or deployment was touched.


### P1-F1 session rotation and cross-instance revocation update — 2026-12-06

- CI run [#33](https://github.com/Pedurabo/ContractLens/actions/runs/47672425598) passed: sign-in rotates the current browser's session identifier, the old identifier is rejected, and a separate device's active session remains valid.
- CI run [#35](https://github.com/Pedurabo/ContractLens/actions/runs/47672792286) passed the complete F1 validation workflow, including a two-process production-runtime test sharing only the disposable PostgreSQL 17 database. A session resolved by the second instance before revocation was denied by its next protected request 8 ms after sign-out completed on the first instance.
- This is evidence for session-level cross-instance revocation only. It does not close D-014's full five-second authorization-cache and stream/download revalidation requirements, which remain cross-milestone F1/F2/F5 acceptance.
- Remaining F1 work: privilege-change rotation/re-authentication integration at the future F2 privilege-mutation boundary; complete route/method matrix and existing-workflow regression; final security review.
- F1 remains IN PROGRESS; F2 remains blocked. Authenticated protected data routes continue to fail closed with 503 until F2 authorization is implemented. The PostgreSQL runtime/schema versus SQLite migration-history inconsistency remains deferred and unresolved.

### P1-F1 upload/delete route-method acceptance — 2026-12-06

- CI run [#36](https://github.com/Pedurabo/ContractLens/actions/runs/47673042309) passed for source commit `06b5106b56dee9431b234237ce661609e9c228a8`; the complete install, Prisma/disposable-PostgreSQL, unit, type-check, F1-owned lint, production-build and two-instance runtime workflow succeeded.
- The runtime suite now verifies unauthenticated `POST /api/documents` and `DELETE /api/documents/{id}` return 401. Authenticated upload and delete requests remain fail-closed with 503 pending F2, and synthetic-fixture assertions confirm neither operation has a database side effect.
- This closes the upload/delete route-method and no-side-effect test item. It does not close existing-workflow regression or final F1 review.
- Remaining F1 work: privilege-change rotation/re-authentication integration at the future F2 mutation boundary; bounded existing-workflow regression while preserving the F2 gate; final security/acceptance review.
- F1 remains IN PROGRESS and F2 remains blocked. Full D-014 cache/stream/download and cross-region acceptance remains open. The PostgreSQL runtime/schema versus SQLite migration-history inconsistency remains unresolved and deferred.

### P1-F1 authenticated protected-workflow regression — Run #37 — 2026-12-06

- CI run [#37](https://github.com/Pedurabo/ContractLens/actions/runs/47673475509) passed for source commit `dcca92b6b7e9d1015fa1ae52bc35a92a2d1374aa`; the complete F1 validation workflow succeeded.
- With a valid session, document detail, document chat history, chat, multi-chat, stop, compare and research endpoints all returned the deliberate no-store HTTP 503 while F2 resource authorization is absent.
- The test compared `Document`, `Chat`, `Message` and `Citation` row counts before and after the authenticated protected-workflow requests; no records were created or mutated. Together with Run #36, document upload and delete have method-level unauthenticated denial and authenticated no-side-effect coverage.
- This closes the bounded protected API-boundary/fail-closed regression item. It is not an end-to-end pass of authenticated workflows, which remain intentionally unavailable pending F2.
- Remaining F1 work: privilege-change session rotation/re-authentication integration at the future F2 mutation boundary and final F1 security/acceptance review. Full D-014 authorization-cache, active stream/download and broader cache-node/region acceptance remains open across F1/F2/F5.
- F1 remains IN PROGRESS; F2 remains blocked. The PostgreSQL runtime/schema versus SQLite migration-history inconsistency remains unresolved and deferred.


### P1-F1 absolute-expiry session-introspection consistency — Run #39 — 2026-12-06

- CI run [#39](https://github.com/Pedurabo/ContractLens/actions/runs/47673897555) passed in 1m 23s for head commit `dbc45b040712d7b2fbedaa4acc0d1978bf8b5eda` (job `146159148200`).
- The implementation now applies the 12-hour absolute session policy to `GET /api/auth/get-session`, not only protected API principal resolution.
- Runtime coverage ages a session beyond 12 hours while its rolling expiry remains in the future and verifies session introspection returns HTTP 200 with JSON `null`; this prevents browser session state from claiming an expired session is active.
- The full CI workflow passed: install, Prisma generation, disposable PostgreSQL 17 schema provisioning, session-policy tests, Next.js type generation, TypeScript, F1-owned lint, production build and two-instance runtime acceptance. The disposable database service/network were removed after the job.
- The runner emitted a Node.js 20 deprecation warning for GitHub Actions dependencies; it was non-fatal and the workflow succeeded.
- This closes the session-introspection absolute-expiry consistency regression only. It does not delete the expired row or close privilege-change rotation at the future F2 mutation boundary, administrative revocation workflows, full D-014 cache/stream/download/multi-region obligations, or functional authenticated data workflows.
- **Disposition:** P1-F1 remains IN PROGRESS pending final security/acceptance review and remaining explicitly deferred integrations. P1-F2 remains blocked. Authenticated protected data routes continue to fail closed with HTTP 503 until F2 authorization is implemented. The PostgreSQL runtime/schema versus SQLite migration-history inconsistency remains unresolved and deferred to isolated CI/CD validation. No migration, shared/production database, customer data, provider account, secret or deployment was touched.

### P1-F1 origin-protection and account-enumeration acceptance — Run #46 — 2026-12-06

- CI [Run #46](https://github.com/Pedurabo/ContractLens/actions/runs/47675704546) passed for head commit `395e0b20d13ecb86c574e8981fbf512db06181e2`; job `146164961413`; complete workflow succeeded in 1m 37s.
- The runtime suite passed untrusted-Origin sign-up/sign-in/sign-out rejection checks, including no account/session creation on rejected sign-up/sign-in and preservation of the active session after rejected sign-out.
- Duplicate-email registration follows the non-enumerating response path; unknown-email and incorrect-password sign-in use the same public error.
- Sign-up creates an active ContractLens principal without automatically issuing a session. Existing rotation, independent-device preservation, two-instance session resolution/revocation, protected-route fail-closed and no-side-effect regressions remained green.
- Run #44's earlier 429 was caused by the test sequence consuming Better Auth's sign-in throttle allowance before the origin assertion. Run #46 adds an 11-second wait in the test only; production rate limits were not weakened.
- The workflow also passed dependency installation, Prisma generation, disposable PostgreSQL 17 schema provisioning, session-policy tests, Next.js type generation, TypeScript, F1-owned lint and production build. The disposable database service/network were removed at job completion.
- Scope limits: this verifies the named Origin and enumeration cases, not exhaustive CSRF coverage for every mutation endpoint. It does not close privilege-change rotation at the future F2 mutation boundary or D-014 cache/stream/download/multi-region obligations. Authenticated protected data workflows remain intentionally blocked by the 503 F2 gate.
- **Disposition:** Run #46 origin-protection/account-enumeration regression set is PASS. P1-F1 remains IN PROGRESS pending final security/acceptance review and remaining deferred integrations; P1-F2 remains blocked. The PostgreSQL runtime/schema versus SQLite migration-history inconsistency remains unresolved and deferred. No migrations, shared/production database, customer data, provider account, real secret or deployment were used.
 
### P1-F1 final bounded security and acceptance review — 2026-12-06

**Reviewed head:** `395e0b20d13ecb86c574e8981fbf512db06181e2`.  
**CI:** [Run #46](https://github.com/Pedurabo/ContractLens/actions/runs/47675704546) — SUCCESS.

The bounded source/test/CI reconciliation confirms the core authentication/session and fail-closed controls: independent route authentication, active principal resolution, 1-hour inactivity and 12-hour absolute expiry, production cookie attributes, Origin rejection, tested account-enumeration resistance, ordinary sign-in rotation, sign-out revocation, two-instance session denial, and no-side-effect protected-route checks. Run #46 also passed install, Prisma generation, disposable PostgreSQL 17 schema provisioning, session tests, type generation, TypeScript, F1-owned lint and production build.

**F1 exit is NOT ACCEPTED yet.** Open/unevidenced criteria:
- Privilege-change session rotation/re-authentication at the F2 membership/role mutation boundary.
- Administrative and all-session revocation for account-security events.
- Multi-tab/concurrent session consistency and active stream/download expiry/revocation revalidation.
- Explicit minimal DTO and sensitive-field non-disclosure tests.
- Resolution of the required email-verification/account-bootstrap policy; current sign-up creates an ACTIVE principal while `emailVerified` remains false and no required verification workflow is accepted.
- Existing functional workflow compatibility is not demonstrated: authenticated document/chat/compare/research endpoints are deliberately 503 until F2. Keep the gate closed and obtain explicit approval to move functional regression to the first F2 integration gate if that is the chosen dependency resolution.
- No comprehensive SAST/DAST/penetration-testing or high-severity finding disposition is established by the F1 CI workflow alone.

Federated identity-linking tests remain deferred to the separately gated F4 federation scope; no provider flow is enabled. Full D-014 authorization-cache, active stream/download and cache-node/region acceptance remains a cross-milestone F1/F2/F5 obligation.

**Disposition:** P1-F1 remains IN PROGRESS / NOT ACCEPTED. P1-F2 remains BLOCKED. Protected data routes continue returning deliberate no-store HTTP 503 for authenticated callers. PR #1 remains draft; no merge/ready-for-review action is authorized by this review. The PostgreSQL runtime/schema versus SQLite migration-history inconsistency remains unresolved and deferred; no migrations or shared/production database were used.
 
### Email verification policy — decision adopted 2026-12-06

ContractLens will require email verification before a new account can authenticate into application functionality or become an active application principal. The policy is decided; implementation is **BLOCKED pending explicit email-delivery provider approval and integration**. No email-delivery integration currently exists in the inspected source. Do not enable Better Auth's required-verification sign-in gate until the verification sender is functional and tested. The current ACTIVE-principal-on-unverified-sign-up behaviour is a known mismatch to correct before real user onboarding. Detailed acceptance tests and provider gate are recorded in the F1 implementation plan, Section 20. F1 remains NOT ACCEPTED / IN PROGRESS; F2 remains BLOCKED.


### Run #51 — pending email-verification enforcement — 2026-12-06

Run #51 succeeded: https://github.com/Pedurabo/ContractLens/actions/runs/47676755086 (job 146168232255). The tested branch now creates unverified principals as `PENDING_EMAIL_VERIFICATION`; server-side principal resolution additionally requires Better Auth `emailVerified=true` and principal `ACTIVE`. Runtime acceptance confirms an unverified identity receives 401 at the protected application API. The registration UI discloses that verification delivery is not yet enabled.

This closes the previously recorded ACTIVE-on-unverified-principal mismatch in the tested branch. It does **not** implement or prove real email delivery, verification-token lifecycle, resend throttling, or required-verification sign-in enforcement: the runtime test simulates successful verification by directly updating the disposable CI database. The PostgreSQL 17 service and network were removed after the successful run.

F1 remains IN PROGRESS / NOT ACCEPTED; F2 remains BLOCKED. Provider approval and end-to-end verification delivery remain open. Other F1 acceptance gaps and the separate PostgreSQL/SQLite migration-history gate remain unresolved.



## 14. P1-F1 status reconciliation — Runs #78–#87 — 2026-12-06

**Current active milestone:** P1-F1 — Core identity and session foundation.  
**Application branch:** `feature/p1-f1-core-identity-session`.  
**Latest validated source commit:** `316f1f3f02002409c6510e32d9a5cec536e6fb2a`.  
**Latest CI:** [Run #87](https://github.com/Pedurabo/ContractLens/actions/runs/47680516766) — SUCCESS.

Run #87 closes self-service revoke-all acceptance across two application instances, including persisted session deletion, rejection of every device session, null introspection, protected-route denial and initiating-cookie clearing. Runs #78/#80 close the mocked verification-token lifecycle; Run #81 closes concurrent multi-tab/session consistency; Run #85 closes the explicit minimal session DTO/sensitive-field regression.

**D-014 status:** current F1 source disables Better Auth cookie caching and performs fresh server-side session resolution; no positive application authorization-decision cache is implemented. Two-process session revocation is evidenced, but cache-node/region-wide propagation is not. Protected chat/research handlers encounter the F2 fail-closed gate before stream creation, and there is no separate document-download Route Handler in the current API tree. Active stream/download expiry and revocation revalidation therefore remain an F2/F5 integration test: revalidate at intervals no greater than five seconds and terminate on expiry/revocation. Keep the existing 503 gate closed.

**Remaining F1 blockers:** privilege-change rotation at the F2 role/membership mutation boundary; administrator revocation of another user's sessions until the F2 authorization boundary exists; live Resend delivery/account setup; functional authenticated workflow regression at the F2 integration gate; comprehensive security testing/finding disposition; and the separate deferred PostgreSQL/SQLite migration-history validation.

**Disposition:** P1-F1 remains IN PROGRESS / NOT ACCEPTED; P1-F2 remains BLOCKED. Do not remove the 503 gate, merge/ready PR #1, create provider credentials, run migrations, touch shared/production data or deploy without separate authorization.

**Next bounded action:** complete the remaining F1-owned security/source review and record the security-finding disposition; do not attempt active-stream/download acceptance until F2 resource authorization can safely create those protected operations.


## 15. P1-F1 Run #88 and security review update — 2026-12-06

[Run #88](https://github.com/Pedurabo/ContractLens/actions/runs/47681081011) passed the full P1-F1 workflow. It adds runtime assertions that session-introspection responses carry `Cache-Control: no-store` on both application instances and after session rotation. The broader runtime suite also passed email-verification, session expiry, cross-instance revocation, self-service revoke-all and protected-route fail-closed checks.

The bounded source review confirms disabled Better Auth cookie caching, fresh server-side session resolution, explicit verified-email/ACTIVE-principal checks, minimal browser session DTO and no positive application authorization-decision cache in F1.

**Security assurance remains incomplete:** comprehensive SAST/DAST/penetration testing, current dependency advisory inventory and GitHub security-alert inventory are not evidenced. GitHub security-alert state remains UNKNOWN where the inspection interface could not retrieve it; no zero-finding claim is made. Run #88 warnings include action-runtime/dependency/module deprecations and one unused F1 home-page variable; the unused variable was removed in commit `9ad42e62316d8b0495c782eee3d0d19daca415df`, with Run #89 pending.

**D-014 remains partly open:** active stream/download revalidation and global cache-node/region propagation cannot be validated while F2 protected operations remain behind the 503 gate. Privilege-change rotation and administrative revocation likewise await F2's role/membership authorization boundary.

**Disposition:** P1-F1 remains IN PROGRESS / NOT ACCEPTED; P1-F2 remains BLOCKED. No merge/PR-ready transition, gate removal, live provider setup, migration, shared/production data use or deployment.


### Run #89 follow-up — lint-warning source correction

Run #89 failed type-check because an attempted cleanup removed `router` from `app/page.tsx`, where it is still used by three navigation paths. The failure was a test-detected regression; the runtime stage did not run. The router import/declaration was restored in commit `8be4bad45e2e337714b3e79e0baaeff3097e6f78`.

Inspection of the Run #88 lint output identified the actual unused variable at `app/sign-up/page.tsx`, not `app/page.tsx`. The unused sign-up router import/declaration was removed in commit `6ea1c7f6047f7a637716621c0f07e6b497a9ba35`. Run #90 was cancelled by the subsequent push; Run #91 is the active validation for the corrected source. Do not mark the lint warning resolved until Run #91 passes the F1-owned lint stage.


## 16. P1-F1 corrected-source validation — Run #91 — 2026-12-06

[Run #91](https://github.com/Pedurabo/ContractLens/actions/runs/47681589944) passed in 1m 56s for source head `6ea1c7f6047f7a637716621c0f07e6b497a9ba35`. All workflow steps succeeded: exact dependency installation, Prisma generation, disposable PostgreSQL 17 schema provisioning, 13 session-policy tests (0 failures), Next.js type generation, TypeScript, F1-owned lint, production build and two-instance runtime acceptance.

The corrected source retains the required home-page navigation router and removes only the unused sign-up router. The sign-up unused-router lint warning is absent from Run #91. Runtime checks again passed verification lifecycle, session expiry, cross-instance revocation, self-service revoke-all, and protected-route fail-closed/no-side-effect cases. The disposable database service/network were removed after the job.

Node/dependency/module deprecation warnings and the GitHub Actions Node 20 runtime deprecation warning remain non-blocking and tracked; no broad upgrade was made.

**Disposition remains:** P1-F1 IN PROGRESS / NOT ACCEPTED; P1-F2 BLOCKED. Dependency and GitHub security-alert inventories, comprehensive security assurance, live Resend delivery, deferred F2/F5 authorization/session integrations, D-014 active stream/download and topology acceptance, and PostgreSQL/SQLite migration-history validation remain open. Keep protected routes at HTTP 503, PR #1 draft, and operational boundaries unchanged.


## 17. P1-F2 scope baseline — 2026-12-07

**Status:** DRAFT FOR PRODUCT-OWNER REVIEW — NOT APPROVED. P1-F2 implementation remains NOT STARTED and NOT AUTHORISED.

The bounded plan is recorded in [P1-F2 Tenant and Resource Authorization Implementation Plan](P1_F2_TENANT_RESOURCE_AUTHORIZATION_IMPLEMENTATION_PLAN.md). It covers trusted tenant/default-workspace resolution, approved role and resource-grant rules, server-side policy/data-access enforcement, the protected API route matrix, derived-resource lineage, exact external ShareGrant reads, D-014 revocation/cache/stream obligations, negative/positive tests, implementation sequence and exit criteria.

The plan preserves the existing no-store HTTP 503 resource-authorization gate. It also preserves the frozen P0 database/migration constraint: the PostgreSQL runtime/schema versus SQLite migration-history inconsistency is unresolved, and no migration or production database operation is authorised.

**Next gate:** obtain explicit product-owner approval of the bounded F2 scope and resolve the plan's implementation decisions before code changes. Do not start F2 implementation, remove the 503 gate, merge/mark PR #1 ready, configure providers, run migrations or deploy.


## 18. P1-F2 implementation evidence checkpoint — 2026-12-07

**Status:** P1-F2 ACTIVE / IMPLEMENTATION IN PROGRESS / NOT ACCEPTED. This section supersedes the earlier Section 17 planning-only disposition; the approved bounded scope remains controlling.

Implementation and CI evidence on `feature/p1-f2-tenant-resource-authorization` now includes:

- Database-backed tenant-context, document-list and exact-document access enforcement, including internal grants, reviewer assignments and external recipient-bound ShareGrant document reads.
- Document registration and quarantine-aware processing primitives; upload remains closed pending accepted A1 assurance and compatible transfer/storage path.
- Explicit single-document chat source/citation lineage checks; external ShareGrant does not authorize chat history or other derived resources.
- Transactional authorization auditing for document reads, collection listing, registration/creation and chat-history allow/deny decisions. Chat-history audit persistence failure prevents the route from returning history.
- Revocation regressions across independent Prisma clients and separately started Node.js processes sharing disposable PostgreSQL, including a timestamped 30-second post-commit assertion.
- Static route-boundary regression guards for all eight protected application API route files. These are source-level guards, not HTTP/handler-level integration tests.

**Latest evidence:**
- [CI #135](https://github.com/Pedurabo/ContractLens/actions/runs/47785126119) passed chat-history audit and database-backed authorization tests.
- [CI #140](https://github.com/Pedurabo/ContractLens/actions/runs/47785902610) passed the full configured F2 workflow: disposable PostgreSQL 17 schema provisioning with Prisma `db push` only, pure and database-backed tests, Next.js route type generation, TypeScript and scoped ESLint.
- Detailed evidence and limitations are recorded in `docs/security/P1_F2_ACCEPTANCE_ASSESSMENT.md` and `docs/security/P1_F2_D014_REVOCATION_EVIDENCE.md` on the F2 application branch.

**Still outstanding:** HTTP/handler-level route integration and full HTTP IDOR coverage; separately deployed host/region and production-cache D-014 acceptance; active stream/download revalidation and termination before those capabilities are enabled; complete positive end-to-end authorized workflow regression; isolated production-build evidence; final 14-criterion assessment and explicit product-owner acceptance.

**Disposition:** Keep the F1 no-store HTTP 503 resource gate on all unsupported operations. P1-F2 is not complete or accepted. No PR merge, deployment, Vercel/Blob/infrastructure change, shared/production database operation or migration is authorised. P0 remains administratively complete and indefinitely frozen under D-028. PR #1 remains open, draft and unmerged.


## 19. Current milestone disposition — 2026-12-07

### P1-F2 — COMPLETE / ACCEPTED

P1-F2 was explicitly accepted by the product owner on 2026-12-07. The accepted implementation is on `feature/p1-f2-tenant-resource-authorization` at `a125bb91df3069558cd01aee691b685e1e44d26e`, following `09e4d4b94b2af5db7b06d7f056cac6fdcca2f209`. GitHub Actions [run #145](https://github.com/Pedurabo/ContractLens/actions/runs/47891480697) passed the complete P1-F2 authorization workflow: 118 pure tests, 54 database-backed tests and 2 runtime regressions. HTTP acceptance covered two application instances, three users, tenant/document/chunk/grant/chat lineage, authorized recipient access, indistinguishable 404 denials for unrelated principals, ALLOW/DENY audit events, invalid lineage denial, cross-instance grant revocation, and DELETE remaining HTTP 503 with the document unchanged. The final result was `P1-F2 HTTP ACCEPTANCE TEST PASSED`.

### P1-F3 — ACTIVE: Workflow Integration

P1-F3 is the next active milestone: **Workflow Integration**. A read-only architecture assessment was completed against the accepted F2 source head `a125bb91df3069558cd01aee691b685e1e44d26e`. The assessment found that the F2 identity, trusted-principal, tenant/workspace and resource-authorization foundation is in place, while upload, chat execution, multi-document chat, comparison, research, chat stopping and deletion remain gated. F3 is currently at the baseline and architecture-assessment stage: its detailed implementation baseline, ordered scope and acceptance criteria still require formalization. No F3 application implementation has started. The local branch `feature/p1-f3-workflow-integration` exists at the accepted F2 head; it has not yet been pushed and currently tracks the F2 remote branch, so its upstream must be corrected before any push.

F3 baseline candidates include document ingestion/processing, single-document chat, multi-document chat, comparison, research, chat stopping and carefully gated deletion. This is a scope-discovery list only; it is not yet an approved detailed implementation sequence. The formal F3 baseline must define per-workflow authorization order, trusted server-derived principal and tenant context, complete source lineage, audit requirements, failure behavior, positive/negative/cross-tenant tests and operation-specific acceptance before implementation begins.

**Continuing controls:** P0 remains ADMINISTRATIVELY COMPLETE / INDEFINITELY FROZEN. PR #1 remains open, draft and unmerged. Do not merge/ready PR #1, deploy, change infrastructure, alter migration history, or modify shared/production databases without separate explicit approval. Unsupported operations retain their no-store HTTP 503 fail-closed gates until each operation independently passes acceptance and the product owner authorizes enabling it. The `.vercel/` directory remains outside source staging and must be preserved.


## P1-F3 baseline approval — 2026-12-07

**P1-F3 Workflow Integration: APPROVED BASELINE.** The product owner approved `P1_F3_WORKFLOW_INTEGRATION_DETAILED_BASELINE.md` on 2026-12-07. Scope includes the shared foundation and W1–W6 in the approved sequence; W7 document deletion is deferred. Implementation is authorised to proceed one work package at a time, beginning with the shared foundation and W1 document ingestion.

The approval does not remove any HTTP 503 gate. Each operation requires its own acceptance evidence and separate explicit enablement approval. No production/shared database, infrastructure, deployment or migration-history changes are authorised. P0 remains frozen; PR #1 remains draft and unmerged; preserve `.vercel/` and unrelated working-tree contents.


## 20. Current programme disposition — 2026-12-12 — W1 accepted

This section is the controlling status update and supersedes earlier sections that describe P1-F3 as planning-only, not started, or awaiting W1 baseline/implementation. Those entries are retained as historical records only.

### Accepted and complete
- P0 — administratively complete / indefinitely frozen. Historical risks remain frozen/deferred; do not reopen without explicit owner direction.
- P1-A Identity, Tenant and Server-Side Access-Control Design 1.0 — approved / closed.
- F0 Compatibility and Repository Preflight — complete / closed.
- P1-F1 Core Identity and Session Foundation — complete within accepted scope.
- P1-F2 Tenant and Resource Authorization — complete / accepted.
- P1-F3 detailed workflow baseline — approved and controlling.
- **P1-F3 W1 Document Ingestion — ACCEPTED / COMPLETE (2026-12-12).** The product owner confirms implementation, migrations, live private-storage provider verification and acceptance/regression evidence are complete. The local W1 acceptance tracker records “W1 ACCEPTANCE: COMPLETE”. No W1 work is to be repeated or reopened.

### P1-F3 remaining work
| Work package | Current status | Next acceptance boundary |
|---|---|---|
| W1 Document ingestion | **COMPLETE / ACCEPTED** | Closed; no further W1 testing required |
| W2 Single-document chat | NOT YET ACCEPTED | Authorized retrieval, provider execution, persisted messages and verified citations |
| W3 Multi-document chat | **IMPLEMENTED — LOCAL VERIFICATION PASSED; ACCEPTANCE PENDING** | Independent authorization and ordered source-set lineage implemented; local evidence in `W3_IMPLEMENTATION_EVIDENCE.md`; database-backed/HTTP and multi-instance/revocation acceptance remains outstanding |
| W4 Document comparison | NOT YET ACCEPTED | Authorization of every source and traceable comparison output |
| W5 Document research | NOT YET ACCEPTED | Authorized source scope, bounded tools/execution and verified evidence |
| W6 Chat stopping | NOT YET ACCEPTED | Resolve persisted operation relationships and authorize cancellation |
| W7 Document deletion | DEFERRED | Separate lifecycle, retention, audit, derived-data and recovery policy before any implementation approval |

W2–W6 are ordered by the approved baseline. Do not infer implementation completion from the baseline or from W1 acceptance. The application-source evidence for each later package must be reviewed when that package is undertaken.

### Later programme phases
- **P1-F4 Security and Operational Hardening:** planned; not yet started as a distinct phase. Includes the security/operational assurance work sequenced after workflow integration.
- **P1-F5 Release and Deployment Readiness:** planned; not yet started. Release controls and production readiness are separate from implementation acceptance.
- **P2 Contract Intelligence:** future phase — repository, extraction, analysis and risk intelligence expansion.
- **P3 Contract Lifecycle Management:** future phase — drafting, review, negotiation, approval, execution and renewal workflows.
- **P4 Obligations and Compliance:** future phase — obligation ownership, deadlines, evidence, monitoring and compliance mapping.
- **P5 Specialist Intelligence:** future phase — counterparty, legal knowledge, dispute and evidence capabilities.
- **P6 Integrations and Commercialisation:** future phase — APIs, integrations, billing, entitlements and customer operations.
- **P7 Hardening and Acceptance:** future phase — cross-platform quality, reliability, security and supportability acceptance.

### Release and change-control boundaries
W1 acceptance does not authorize production deployment, production configuration changes, removal of HTTP 503 gates, or opening the public upload route. Each workflow needs its own acceptance and separate explicit product-owner enablement approval. P0 remains frozen. No application-source, database, infrastructure, environment or deployment change was made by this documentation update.


## 2026-12-12 controlling update — W2 accepted

**P1-F3 W2 Single-document chat: ACCEPTED / COMPLETE (12 December 2026).** The product owner explicitly accepted W2. The formal evidence and release boundaries are recorded in `docs/product-vision/W2_ACCEPTANCE_RECORD.md`.

Application source head at acceptance: `876339f894acd974caca6f5989e8e9a414cff195` on `feature/p1-f3-workflow-integration`. Product-owner-supplied checks: focused chat service 5/5 passed; TypeScript passed; ESLint 0 errors with 3 non-blocking warnings; full suite previously 122/122 passed; build passed at preceding commit `cbc7dd4`.

### P1-F3 work package status

| Work package | Current status |
|---|---|
| W1 Document ingestion | **ACCEPTED / COMPLETE** |
| W2 Single-document chat | **ACCEPTED / COMPLETE** |
| W3 Multi-document chat | **IMPLEMENTED — LOCAL VERIFICATION PASSED; ACCEPTANCE PENDING** | Independent authorization and ordered source-set lineage implemented; local evidence in `W3_IMPLEMENTATION_EVIDENCE.md`; database-backed/HTTP and multi-instance/revocation acceptance remains outstanding |
| W4 Document comparison | NOT YET ACCEPTED |
| W5 Document research | NOT YET ACCEPTED |
| W6 Chat stopping | NOT YET ACCEPTED |
| W7 Document deletion | DEFERRED |

### Enablement and release boundary

W2 acceptance is implementation acceptance only. The `POST /api/chat` HTTP 503 gate remains in place. No production deployment/configuration, shared or production database, migration, infrastructure, or gate-removal action is authorized by this acceptance. Enabling chat requires a separate explicit product-owner decision. All other operation gates remain unchanged.

**Next authorised implementation package:** W3 Multi-document chat, following the approved baseline's atomic authorization of every requested source before any retrieval/provider access.


## 2026-12-12 controlling update — W3 implementation evidence

**W3 Multi-document chat: implementation delivered; local verification passed; formal acceptance remains pending.** Application source head: `8521fa471a980497392a00a2ba984f2b5344a28a` on `feature/p1-f3-workflow-integration`.

The product owner supplied successful local results for TypeScript, focused W3 service tests (3/3), the full regression suite (123/123), and the production build. The service tests cover authorization-before-content/provider access, atomic rejection of unauthorized sources, source-set persistence/citation lineage, and mixed-workspace rejection.

The evidence does not yet satisfy the full approved baseline: database-backed/HTTP integration, multi-instance/revocation consistency, and complete HTTP failure/audit/persistence behavior remain outstanding. See [W3 implementation evidence](W3_IMPLEMENTATION_EVIDENCE.md).

The W3 service is not exposed through the public route. `POST /api/chat/multi` remains HTTP 503. Implementation evidence does not authorize route enablement, production deployment/configuration, shared/production database operations, migrations or infrastructure changes. A separate explicit product-owner acceptance and enablement decision remains required.


## 2026-12-12 controlling update — W3 expanded PostgreSQL service evidence

The product owner executed the expanded W3 PostgreSQL acceptance suite on application commit `ac4e87bb310ee3533c3a41d1d0f7cc91478e8631` against the dedicated local acceptance database. `npm run test:chat-multi-db` completed with **6 passed, 0 failed, 0 skipped**. Passing coverage: ordered source lineage/citations/completion audit; atomic mixed-authority denial before provider/persistence; committed grant revocation observed by two separately constructed service instances using independent Prisma clients; citation-persistence rollback; provider failure with FAILURE audit and no chat; and audit-persistence failure failing closed with no workflow persistence.

The revocation evidence is service-instance/independent-client coverage, not separate operating-system processes or deployed application instances. The test harness did not alter schema or access production/shared databases. Node emitted non-fatal experimental loader/type-stripping and module-typeless warnings. A preceding attempt without the required process-scoped database variable failed before test execution and is not counted.

**W3 disposition remains IMPLEMENTED; FORMAL ACCEPTANCE PENDING.** Remaining acceptance evidence is isolated HTTP request lifecycle coverage and runtime verification of the unchanged no-store HTTP 503 response from `POST /api/chat/multi` while the service remains unwired. No route wiring, gate removal, deployment, production configuration, shared/production database operation, migration or infrastructure change is authorized by this checkpoint. W3 acceptance will not itself authorize endpoint enablement; that requires a separate explicit product-owner decision.


## 2026-12-12 controlling update — W3 isolated HTTP harness authored

The application branch now contains an isolated HTTP handler factory used by the actual multi-document route, an extracted shared implementation of the existing no-store resource-authorization 503 response, and `npm run test:chat-multi-http`. The tests cover unauthenticated 401/no-store behavior without reaching the gate, authenticated handling that returns the actual 503/no-store gate response, and no request-body reads while the route remains closed. The static route-boundary regression verifies that `POST /api/chat/multi` delegates to the factory and retains its authentication and gate dependencies.

**Execution is pending.** These tests exercise the route's shared handler factory and actual response helper using standard Request/Response objects; they are not a live Next.js server or deployed HTTP smoke test. The product owner must pull the application branch and run the new HTTP test command, full regression suite, TypeScript and build. W3 remains **FORMAL ACCEPTANCE PENDING**. The public route remains gated at HTTP 503; no multi-document service wiring, gate removal, deployment, production configuration, shared/production database operation or infrastructure change is authorized.

## 2026-12-12 controlling update — W3 local verification complete

Application source head: `abbe05d2c374b04e66ff8222e4917b29f0800bd6` on `feature/p1-f3-workflow-integration`. The product owner supplied the following successful local results:

- PostgreSQL acceptance: `npm run test:chat-multi-db` — **6/6 passed**.
- HTTP handler/gate tests: `npm run test:chat-multi-http` — **3/3 passed**.
- Full regression: `npm test` — **123/123 passed**.
- TypeScript: `npx tsc --noEmit` — passed.
- Production build: `npm run build` — passed; Prisma Client 7.10.1 generated, Next.js 16.5.0 compiled, TypeScript completed and 16/16 static pages generated.
- ESLint: `npm run lint` — 0 errors, 3 non-blocking unused-variable warnings in `lib/auth/session.ts`, `tests/auth/clerk-session.test.mjs`, and `tests/authz/prisma-document-creation.test.ts`.

The isolated HTTP tests exercise the same handler factory and actual shared 503 response helper used by the Next route through standard Request/Response objects. They are not a live Next.js server or deployed HTTP smoke test. The PostgreSQL revocation scenario constructs two service instances using independent Prisma clients within one test process; it does not prove separate-process or deployed-instance consistency. Node experimental loader, type-stripping and module-typeless notices were non-fatal.

**W3 remains IMPLEMENTED; FORMAL ACCEPTANCE PENDING.** The outstanding acceptance review is limited to the approved baseline's live Next.js HTTP/runtime evidence and separate-process/deployed-instance revocation consistency. The multi-document service remains unwired and `POST /api/chat/multi` remains behind its no-store HTTP 503 gate. No production deployment/configuration, shared/production database operation, migration, infrastructure change, or route enablement is authorized by this checkpoint. W3 acceptance will not itself authorize endpoint enablement; that requires a separate explicit product-owner decision.


## 2026-12-12 controlling verification update — W3 local checks complete

Application source head: `abbe05d2c374b04e66ff8222e4917b29f0800bd6` on `feature/p1-f3-workflow-integration`. The product owner supplied the complete local verification results:

- PostgreSQL acceptance: `npm run test:chat-multi-db` — **6/6 passed** against the dedicated local acceptance database.
- HTTP handler/gate tests: `npm run test:chat-multi-http` — **3/3 passed**.
- Full regression: `npm test` — **123/123 passed**.
- TypeScript: `npx tsc --noEmit` — passed.
- Production build: `npm run build` — passed; Prisma Client 7.10.1 generated, Next.js 16.5.0 compiled, TypeScript completed and 16/16 static pages generated.
- ESLint: `npm run lint` — **0 errors, 3 unused-variable warnings** in `lib/auth/session.ts`, `tests/auth/clerk-session.test.mjs`, and `tests/authz/prisma-document-creation.test.ts`.

The Node experimental loader, type-stripping and module-typeless messages were non-fatal. HTTP tests use standard Request/Response objects against the handler factory and shared gate helper used by the Next route; they are not a live Next.js server/deployment smoke test. The two PostgreSQL service instances use independent Prisma clients within one test process, not separate operating-system processes or deployed instances.

**W3 disposition: IMPLEMENTATION AND LOCAL VERIFICATION COMPLETE; FORMAL ACCEPTANCE PENDING.** Remaining baseline review items are live Next.js HTTP/runtime verification and separate-process/deployed-instance revocation consistency. The multi-document service remains unwired and `POST /api/chat/multi` remains behind its no-store HTTP 503 gate. No production deployment/configuration, shared/production database operation, migration, infrastructure change or route enablement is authorized. W3 acceptance will not itself authorize endpoint enablement; that requires a separate explicit product-owner decision.


## 2026-12-12 controlling update — W3 runtime and separate-process tests authored

Application branch `feature/p1-f3-workflow-integration` adds a production-server HTTP smoke test (`npm run test:chat-multi-runtime`) that starts Next.js on loopback and asserts an unauthenticated POST to `/api/chat/multi` returns 401/no-store. It tests the real Next route, not only the dependency-injected handler. It does not establish the authenticated live 503 response, which remains a distinct unproven runtime case.

The PostgreSQL suite now also includes a separate operating-system process revocation test. The parent commits a grant revocation; a child Node process with its own Prisma client and service instance must observe it and deny before provider access. The child independently restricts its database target to the dedicated local acceptance database. Both new tests are **authored but not yet executed** at application source commit `8b5bbb1c57b2eba79bbc669f6197b80e710eb011`.

Previous local evidence at `abbe05d` remains: PostgreSQL 6/6, isolated HTTP 3/3, regression 123/123, TypeScript/build passed, lint 0 errors/3 warnings. It does not include these new tests. **W3 remains IMPLEMENTED; FORMAL ACCEPTANCE PENDING.** The public route remains gated at no-store HTTP 503; no service wiring, deployment, shared/production database operation, migration, infrastructure change or route enablement is authorized.
