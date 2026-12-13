# ContractLens Enterprise Programme — Progress Tracker

**Last updated:** 2026-12-13  
**Status (2026-12-13):** P0 is ADMINISTRATIVELY COMPLETE and INDEFINITELY FROZEN; P1-A Design 1.0 is APPROVED / CLOSED; F0 is COMPLETE / CLOSED; P1-F1 is COMPLETE within scope; P1-F2 is COMPLETE / ACCEPTED; P1-F3 is ACTIVE under its approved detailed baseline, with W1 and W2 ACCEPTED / COMPLETE. W3's isolated PostgreSQL suite passed 7/7 (including separate-OS-process revocation), HTTP handler/gate tests passed 3/3, full regression passed 132/132, and the production build/TypeScript passed. **W3 FORMAL ACCEPTANCE REMAINS PENDING** because the live Next.js POST smoke test did not return within 45 seconds in CI; no live HTTP status was observed. W4–W6 remain subsequent packages and W7 deletion remains deferred. P1-F4 Security and Operational Hardening and P1-F5 Release and Deployment Readiness remain planned.

> This file is the persistent hand-off point between work sessions. Read it before proposing or starting the next ContractLens task. Update it whenever status changes.

## Current position

| Field | Current value |
|---|---|
| Programme | ContractLens Enterprise Platform |
| Strategic decision | Expand into a full enterprise platform |
| Current phase | P1 — Enterprise foundations; P1-A, F0, P1-F1 and P1-F2 closed/accepted; P1-F3 active, W1–W2 accepted; W3 core automated acceptance evidence passed, formal acceptance pending |
| Current milestone | P1-F3 — Workflow Integration: approved baseline; W1–W2 accepted; W3 PostgreSQL (7/7), HTTP handler/gate (3/3), regression (132/132), TypeScript and build passed; live Next.js POST smoke remains unverified; W4–W6 remain; W7 deletion deferred. |
| Overall completion | Not estimated; baseline evidence is insufficient |
| Current blocker | W3 PostgreSQL acceptance passes 7/7, including a separate operating-system process; HTTP handler/gate passes 3/3; full regression passes 132/132; TypeScript and production build pass. The live Next.js POST smoke test fails to complete within 45 seconds in CI even though Next.js logs that the server is ready; no 401 response is observed. The runtime harness uses a disposable Clerk test configuration, so isolate the Clerk middleware/FAPI runtime dependency before calling this a route defect or accepting W3. Separately, `npm ci` exposed package.json/package-lock.json drift; CI currently uses `npm install` in its disposable runner, so lockfile reconciliation remains outstanding. Unsupported operations remain behind operation-specific no-store HTTP 503 gates until individually accepted and explicitly authorized. P0 is frozen. |
| Next authorised activity | Add the development-only Clerk secret as the protected repository Actions secret `CLERK_TEST_SECRET_KEY` (never paste it in chat; do not use a production key), rerun the live Next.js POST smoke test, and verify unauthenticated 401 plus authenticated closed-gate 503. Reconcile the package lock separately. Then update the W3 acceptance record. Do not wire the service into the public route or change its 503 gate. Do not repeat accepted W1/W2 checks. Preserve operation-specific 503 gates and do not reopen P0. |
| Production changes authorised by this roadmap | No |


## Latest session checkpoint — 2026-12-13

### P1-F3 W3 acceptance execution — 2026-12-13

- Added an isolated GitHub Actions workflow on `feature/p1-f3-workflow-integration`: `.github/workflows/w3-acceptance.yml`. It provisions a disposable PostgreSQL 16 service using the dedicated test database name and never connects to the Vercel/production database.
- Exact application source head tested: `dfeffb1bf147aa64d2782498273eb1995d0d3cd7`.
- GitHub Actions [W3 acceptance run #10](https://github.com/Pedurabo/ContractLens/actions/runs/49084682664): the following steps passed:
  - `npm run test:chat-multi-db`: **7 passed, 0 failed**. Scenarios cover complete source lineage/citations/completion audit; atomic rejection of mixed authorized/unauthorized source sets before provider/persistence; committed grant revocation observed by independent service instances; separate operating-system process observes revocation before provider access; citation-persistence failure rolls back workflow persistence; provider failure records FAILURE without creating a completed chat; audit-persistence failure fails closed and rolls back workflow persistence.
  - `npm run test:chat-multi-http`: **3 passed, 0 failed**. Unauthenticated 401/no-store; authenticated closed-gate 503/no-store unchanged; request body is not inspected before the closed gate.
  - `npm test`: **132 passed, 0 failed**.
  - `npm run build`: **passed**, including Next.js production build and TypeScript.
- The live Next.js runtime smoke test **FAILED / NOT VERIFIED**. The Next.js server logged that it was ready, but the test POST to `/api/chat/multi` did not complete within the 45-second test deadline. No live 401 response was observed. The disposable Clerk configuration and middleware/FAPI handshake remain an unresolved test-environment dependency; do not classify this as a successful live route check.
- `npm ci` initially failed because `package.json` and `package-lock.json` are out of sync. To complete the isolated test execution, the CI runner currently uses `npm install --no-audit --no-fund`; no lockfile was regenerated or committed. Lockfile reconciliation remains a separate outstanding task.
- Two stale MFA source-shape assertions were updated to match the current extracted route-service signature and the dedicated resource-gate module. This restored the full regression suite to 132/132.
- W3 remains **FORMAL ACCEPTANCE PENDING** until the live route runtime check is deterministically verified. The public `POST /api/chat/multi` route remains closed; no public-route wiring, gate removal, production deployment/configuration, production/shared database operation, infrastructure change or migration-history change was performed or authorized.
- W4–W6 remain subsequent packages; W7 deletion remains deferred. Do not repeat accepted W1/W2 checks.

**Next authorised activity:** isolate the Clerk middleware/FAPI dependency in the live Next.js runtime smoke test without weakening the production authentication path; obtain live unauthenticated 401 and authenticated 503 evidence, then update the W3 acceptance decision. Reconcile the package lock separately.

## Latest session checkpoint — 2026-12-12

### P1-F3 W3 PostgreSQL service acceptance — 2026-12-12

- Product owner initialized the dedicated local PostgreSQL acceptance database `contractlens_w3_acceptance_20261212` on `127.0.0.1:5433` using the repository's PostgreSQL-specific migration set. This was a local isolated test database, not a production/shared database.
- Verified 25 application tables, including `ChatDocumentSource`, `AuthorizationAuditEvent` and `ResourceGrant`.
- Ran `npm run test:chat-multi-db` on application source head `33806285779a0a297e5b2243016c89596b26e3e8`: **4 passed, 0 failed**.
- Passed scenarios: ordered source lineage/citations/completion audit persisted in PostgreSQL; mixed authorized/unauthorized source set rejected before provider/persistence; grant revocation observed through a second independent Prisma client before provider access; citation-persistence failure rolled back chat/messages/citations and recorded FAILURE rather than COMPLETED.
- This is database-backed service acceptance evidence, not full HTTP or two-running-application-instance acceptance. W3 remains **FORMAL ACCEPTANCE PENDING**.
- Remaining W3 evidence: isolated HTTP-level service lifecycle and live 503-gate verification; independent service-instance revocation test plus provider-failure and audit-persistence-failure tests (newly authored; execution pending); live HTTP lifecycle and gate verification remain outstanding.
- No public route wiring, 503-gate removal, production deployment/configuration, shared/production DB change, infrastructure change or migration-history change was performed or authorized.

**Latest implementation action:** application commit `ac4e87b` adds three PostgreSQL scenarios (two independent service instances/Prisma clients after revocation, provider failure, and audit-persistence failure). Execution is pending; run the expanded six-test suite after pulling. Live HTTP lifecycle and runtime 503-gate verification remain outstanding.

**Next authorised activity:** close the remaining W3 acceptance gaps using isolated test harnesses while preserving the public HTTP 503 gate.

## Latest session checkpoint — 2026-12-07

### P1-F2 first implementation slice — 2026-12-07

- Created source branch `feature/p1-f2-tenant-resource-authorization` from accepted F1 head `a7373b0fdec7c0238875ecfe4e3221987b020a2f`.
- Completed read-only tracked-source inventory (79 files) and recorded all protected data entry points in `P1_F2_PROTECTED_DATA_ACCESS_SOURCE_INVENTORY.md`.
- Implemented pure fail-closed policy engine `lib/authz/document-policy.mjs`: Owner/creator read, exact Admin/Member grant, exact Reviewer assignment, exact external ShareGrant read, tenant/workspace checks, resource lifecycle, expiry/revocation, assurance and deny-by-default action handling.
- Added `tests/authz/document-policy.test.mjs` and F2 CI workflow. GitHub Actions run #2 **SUCCESS**: 48/48 tests passed; F2 ESLint passed.
- This is policy-engine unit evidence only. It does not prove Prisma/repository/route/database isolation; all protected API routes remain behind the F1 HTTP 503 gate.
- P0 remains administratively complete and indefinitely frozen. No P0 work or changes were performed.


### P0 administrative closure and P1-F2 activation — 2026-12-07

- Product owner directed that P0 be marked administratively COMPLETE and remain INDEFINITELY FROZEN until the product owner explicitly instructs otherwise.
- No P0 investigation, remediation, deployment retry, Vercel setting change, source/dependency/schema/migration/environment/production change is authorised while frozen.
- Administrative completion does not mean unresolved technical findings have been repaired; retain them as frozen historical risks only.
- P1-F2 is ACTIVE and proceeds without reopening P0. The owner-directed freeze is not to be restated as an active P1-F2 work blocker.

### P1-F2 scope approval and detailed-design checkpoint

- Product owner explicitly approved the bounded P1-F2 scope and acceptance baseline on 2026-12-07.
- Approval authorises detailed design only; application implementation has NOT started.
- Source-aware design: `P1_F2_TENANT_RESOURCE_AUTHORIZATION_DETAILED_DESIGN.md`, based on inspection of the F1 Prisma schema, principal/session boundary and protected API handlers.
- Concrete findings: tenant/workspace/creator fields and membership/grant models are absent; Chat has only a single Document parent; Citation does not prove source-set membership; route handlers must enforce authorization before content reads, provider calls, writes or streams.
- Ten detailed-design recommendations are the working implementation baseline; material deviations from approved P1-A policy require product-owner review.
- Read-only source inventory completed: 79 tracked files; eight protected API route files covering ten protected method/path entry points; no additional tracked API route, Server Action, job or queue worker found at the inspected F1 commit. See `P1_F2_PROTECTED_DATA_ACCESS_SOURCE_INVENTORY.md`.
- First implementation slice: pure fail-closed document policy engine in `lib/authz/document-policy.mjs`, with 48 passing tests (including existing F1 pure tests) and successful F2-scoped ESLint in [CI run #2](https://github.com/Pedurabo/ContractLens/actions/runs/47705462593).
- F1 HTTP 503 resource gate remains mandatory until F2 acceptance. P0 is frozen and is not to be investigated or modified.


### Completed and verified: P1-F1

**Disposition: COMPLETE within the defined P1-F1 scope.** This is the current controlling status and supersedes older historical entries below that describe F1 as in progress or not accepted. Those entries remain preserved as the audit trail of earlier checkpoints.

- Application branch: `feature/p1-f1-core-identity-session`.
- Validated head: `a7373b0fdec7c0238875ecfe4e3221987b020a2f`.
- CI: [run #103](https://github.com/Pedurabo/ContractLens/actions/runs/47699620857) — SUCCESS.
- Local authentication test suite: **13 passed, 0 failed**.
- CI covered lockfile reconciliation, exact dependency installation, Prisma generation, disposable CI PostgreSQL schema provisioning, authentication tests, Next.js type generation, TypeScript, F1-scoped ESLint, production build, and isolated Better Auth runtime/protected-route acceptance across two application instances.
- PR #1: OPEN / DRAFT / NOT MERGED. Do not merge, mark ready, deploy or enable protected data access based solely on F1 completion.

**F1 delivered:** verified-email gating; Better Auth/Prisma identity integration; verification-token lifecycle and delivery integration; session expiry, rotation and revocation; cross-instance revocation; self-service revoke-all; minimal browser-facing session DTO; and fail-closed protected routes.

**F1 boundaries carried forward:** tenant/workspace and resource authorization belongs to F2; administrator-driven revocation of another user's sessions remains deferred pending the authorization boundary; in-flight stream/download expiry and revocation semantics remain an open cross-milestone acceptance item; live production email-provider/account validation remains separate; and the PostgreSQL runtime/schema versus SQLite migration-history inconsistency remains an unresolved deferred P0 risk. No migration, shared/production database operation or deployment was performed or authorized by this checkpoint.

### Next milestone: P1-F2 — Tenant and Resource Authorization

**Status: NEXT / NOT STARTED.** The next task is to baseline and approve the F2 specification, including tenant/workspace membership, role/permission evaluation, resource ownership, object-level authorization, external ShareGrant access where applicable, protected read/write coverage, cross-tenant negative tests, no-side-effect assertions, cache/privilege-change behaviour and explicit exit criteria.

**Mandatory gate:** keep authenticated protected application data routes fail-closed (HTTP 503) until F2 is implemented, tested and accepted. Do not start a later milestone before F2 completion.

### Session closeout

- **Completed:** P1-F1 closed within scope; PR #1 description and milestone disposition updated; original programme documentation refreshed on the documentation branch.
- **Verified:** CI #103 successful; local authentication tests 13/13.
- **Not verified / deferred:** live production provider operation; F2 tenant/resource authorization; administrator revoke-other; active stream/download revocation semantics; PostgreSQL/SQLite migration-history validation; production readiness.
- **Blockers:** none for the recorded F1 scope. F2 implementation awaits its approved scope baseline.
- **Next task:** baseline P1-F2 scope and acceptance criteria.
- **Do not touch:** PR merge/ready status; production deployment/configuration; shared/production databases or migrations; live provider credentials; F2 protected-route gate.

## Current controlling milestone position — 2026-12-06

| Milestone | Status | Notes |
|---|---|---|
| D-026 free-only identity direction and provider-path reconciliation | **COMPLETE** | Self-hosted Better Auth selected for detailed design; managed WorkOS/Auth0 deferred/not selected. |
| Approved policy and authorization baseline reconciliation | **COMPLETE** | D-007–D-026 decisions applicable to the design, RA-01–RA-07, account-linking policy and data-classification/customer-content lifecycle policy retained. |
| P1-A consolidated Design 1.0 | **APPROVED / CLOSED** | Explicit product-owner approval recorded 2026-12-06 in the architecture document. |
| F0 — Compatibility and Repository Preflight | **COMPLETE / CLOSED** | Product-owner closure 2026-12-06. Includes Next.js docs 5/5, Better Auth adapter packaging resolution, isolated disposable PostgreSQL, and exact Prisma 7.10.0 interactive commit/rollback acceptance. Deferred PostgreSQL/SQLite migration inconsistency is tracked as a P0 risk for later CI/non-production validation. |
| P1-F1 — Core identity and session foundation | **COMPLETE WITHIN DEFINED SCOPE (2026-12-07)** | CI run #103 succeeded; local authentication tests 13/13 passed. PR #1 remains open/draft and unmerged. See latest checkpoint below. |
| P1-F2 — Tenant and Resource Authorization | **IN PROGRESS / ACTIVE** | Source inventory completed; fail-closed policy engine implemented and CI run #2 passed 48/48 tests. Tenant persistence, route integration and full acceptance remain outstanding. |
| P1 — Enterprise Foundations | **IN PROGRESS** | F1 is complete within scope; F2–F5 and phase-level exit criteria remain. |
| P0 | **ADMINISTRATIVELY COMPLETE / INDEFINITELY FROZEN** | No P0 work until explicit owner unfreeze; historical findings remain unresolved, not remediated. |

## P1-F1 scope confirmation — 2026-12-06

- [x] Confirm implementation scope against approved P1-A Design 1.0.
- [x] Prepare file-level implementation plan and test matrix; see `P1_F1_CORE_IDENTITY_SESSION_IMPLEMENTATION_PLAN.md`.
- [x] Confirm free-only package versions and exact framework compatibility (documented peer ranges and Next.js 16 compatibility confirmed; runtime auth smoke test remains pending implementation).

**Confirmed scope:** free, self-hosted Better Auth core identity and application-session foundation; server-side principal/session resolution; independent authentication and authorization checks at every protected Route Handler and Server Action; server-only data-access patterns and minimal DTOs; session expiry, rotation and revocation foundations; preservation of existing upload, extraction, Q&A, multi-document, comparison, research, citation and generation-stop workflows.

**Controlling policy:** ContractLens remains authoritative for internal identity links, tenant/workspace membership, roles, permissions, resource ownership, sharing, assurance, audit, recovery and revocation. Federated identity links require verified issuer + subject; no automatic linking by email/domain/display name. Client-supplied identity, tenant, workspace, role and permission claims are never authoritative. Apply secure HttpOnly/SameSite cookies, 12-hour absolute session lifetime, one-hour inactivity timeout and session rotation after authentication/privilege changes. D-014 local revocation remains mandatory: authorisation cache no longer than five seconds, in-flight stream/download revalidation at least every five seconds, and global denial within 30 seconds after committed revocation.

**Sequencing boundary:** F2 owns tenant/workspace membership resolution, resource ownership/object authorization and external ShareGrant access. F3 owns MFA assurance, audit implementation and full account/factor/sole-Owner recovery. F4 owns optional operator-managed OIDC/SAML/SCIM; SCIM remains disabled. F5 owns release-wide acceptance. Authentication-only checks must never expose protected content before resource authorization is complete.

**Execution boundary:** this completion is a planning decision only. It does not authorise package installation, source/lockfile/schema/migration changes, database access, provider connections, environment/secret changes, deployment or production operations. The deferred PostgreSQL/SQLite migration inconsistency remains an open P0 risk requiring separately approved isolated CI/non-production validation before migration or production-facing rollout.

**Completed:** file-level F1 implementation plan and test matrix prepared at `docs/product-vision/P1_F1_CORE_IDENTITY_SESSION_IMPLEMENTATION_PLAN.md`. The free-only package/version and documented framework compatibility review is also complete; exact runtime auth smoke tests remain pending implementation.

**Implementation authorised:** 2026-12-06. Dedicated branch `feature/p1-f1-core-identity-session` created from `main`.

**Code started:** Better Auth server/client modules, Prisma auth and internal-principal models, server-side session/absolute-lifetime policy, auth endpoint, sign-in/sign-up UI, session-aware home controls, and authentication guards on all eight protected API route files. Those data routes fail closed until F2 tenant/resource authorization is implemented.

**Initial CI evidence:** lockfile resolution, clean npm install, Prisma Client generation and session-policy tests PASSED. The first TypeScript check FAILED; corrective commits are on the feature branch. The corrected type-check has not yet been rerun; lint/build were skipped. The generated package-lock is artifact 15996165300 and is not yet committed.

**Next:** commit the generated package-lock, rerun CI against the corrected branch head, resolve any remaining type/lint/build failures, then finish runtime session lifecycle acceptance. The deferred provider/migration validation is a later CI/CD work item, not a blocker to F1 coding. No production deployment or shared database action is authorised by this record.

---

Historical entries below are retained as audit history. Earlier statements that P1-A approval is pending, provider selection is open, or WorkOS/Auth0 are preferred/fallback are superseded by D-026 and the 2026-12-06 approval/closure record above. Older F0 PARTIAL/BLOCKED snapshots are superseded by the formal F0 closure record in the implementation plan, Section 19, and the consolidated programme roadmap.

## Completed

- [x] Agreed to pursue the full enterprise platform direction.
- [x] Defined the working product positioning.
- [x] Defined the twelve target capability domains.
- [x] Established a phased programme from baseline through enterprise acceptance.
- [x] Established evidence-based progress states and scope-control rules.
- [x] Inspected the GitHub ContractLens README, package manifest and Prisma schema for an initial documented baseline.
- [x] Created this persistent GitHub product-vision documentation set on a dedicated planning branch.

## In progress / not yet verified

- [ ] Vercel rate-limit investigation is OPEN — BLOCKED pending the user's/account owner's reply from Vercel; do not repeat deployment attempts or create commits to probe the limit.
- [ ] Establish monitoring, alerting and log-retention configuration rather than relying on bounded empty log queries.
- [ ] Establish whether any manually created database backup exists; no backup/export or restore test is currently evidenced.
- [ ] Perform isolated clean-checkout build/lint checks; execution evidence remains outstanding.
- [x] Complete advisory-by-advisory applicability review of the two OSV-only cross-spawn advisories; canonical version metadata and development-tooling paths were reviewed on 2026-12-06. GitHub security-alert inventory remains outstanding.
- [ ] Establish test-suite existence and execution evidence.
- [x] Cross-checked architecture map, capability matrix, baseline and risk register for consistency; refreshed capability and risk status with the latest CI, deployment, backup and observability evidence.
- [ ] Produce the P0 completion report; P1-A design work is separately authorised to proceed in parallel, but implementation remains unauthorised.
- [x] Obtained user-provided native GitHub Security overview text on 2026-12-06: Dependabot alerts DISABLED; code scanning NEEDS SETUP; secret scanning alerts ENABLED; security policy DISABLED; security advisories ENABLED; private vulnerability reporting DISABLED. Individual Dependabot/code-scanning alert counts and lists were not visible in the supplied page text. The Settings → Advanced Security view was not supplied.

## Phase status

| Phase | Status | Exit evidence |
|---|---|---|
| P0 — Product and technical baseline | <strong>Paused — user-directed freeze</strong> | Full verified architecture, feature, security, data and test baseline |
| P1-A — Identity, tenant and server-side access-control architecture | <strong>Design 1.0 approved / closed</strong> | Explicit product-owner approval; F0 remains an implementation-readiness gate |
| P2 — Contract intelligence | Not started | Verified end-to-end contract intelligence workflows |
| P3 — Contract lifecycle management | Not started | Governed lifecycle workflow acceptance |
| P4 — Obligations and compliance | Not started | Source-linked obligations and evidence-backed controls |
| P5 — Specialist intelligence | Not started | Validated, governed specialist workflows |
| P6 — Integrations and commercialisation | Not started | Verified integrations, entitlements and customer operations |
| P7 — Hardening and acceptance | Not started | Security, reliability, performance and user acceptance evidence |

## Historical milestone detail — P0.1 (FROZEN; do not resume during the P0 freeze)

**Goal:** establish the exact code and architecture that this programme will evolve.

**Required evidence**
- GitHub repository and local directory identity.
- Current branch, commit and working-tree status.
- Source tree and application entry points.
- Routes, services, data models and migrations.
- Existing user workflows and integrations.
- Tests, CI and deployment details.
- Known constraints and risks.

**Completion rule:** P0.1 is not complete merely because the repository README has been read.

## Next actions

1. **CL-P0-R10-D4 — BLOCKED:** obtain a supported live Vercel Security Review inventory only if the team later has eligible access or the account owner supplies authoritative evidence. Preserve UNKNOWN; do not upgrade plans, enable features, launch scans, dismiss findings or remediate.
2. **CL-P0-R10-D12 — BLOCKED:** obtain authoritative Vercel runtime/mitigation evidence for the librsvg/SVG issue and GitHub Dependabot/code-scanning alert inventory. Do not enable settings or change dependencies.
3. Reconcile any subsequently confirmed Vercel findings with the existing deployment and dependency-risk register; do not infer zero findings from connector access failures.
4. Treat the current Hobby plan as ineligible for the Security Review public beta; the dashboard's repeated examples are not a live findings inventory.
5. D10 confirmed the production deployment and Next.js version but not the project-specific librsvg/SVG mitigation, Lambda libc or Node PIE status; obtain authoritative Vercel/account-owner evidence if available.
6. Establish independent monitoring, alerting and log-retention evidence; keep external services UNKNOWN until supported by owner evidence.
7. Establish whether an independent/manual database backup exists and obtain non-destructive backup/restore evidence; do not create, export, restore or alter production data.
8. Obtain isolated clean-checkout lint/build and test-execution evidence without changing the local working copy.
9. Keep the Vercel rate-limit category, quota counter, scope and reset time parked pending the account-owner/Vercel reply; do not retry deployments or alter settings.
10. Reconcile all P0 artefacts and issue a completion report only when remaining items are evidenced or explicitly accepted as limitations.

## Session hand-off template

At the end of each meaningful work session, update:
- **Completed:** what changed and evidence.
- **Verified:** exact tests/checks and outcomes.
- **Not verified:** remaining uncertainty.
- **Blockers:** dependencies or decisions required.
- **Next task:** one concrete next action.
- **Do not touch:** areas explicitly excluded from the next task.

## Status update rule

Never mark a phase or feature complete based solely on plans, UI appearance, generated code, or an unexecuted test suite. Record the evidence and date.


## Source inspection session — 2026-12-05

**Authoritative source confirmed by user:** original GitHub repository `Pedurabo/ContractLens`. Use its `main` branch for application source and `product/enterprise-platform-vision` for programme documentation. Do not use local working copies as the source of truth or import their uncommitted changes. Do not inspect or incorporate unrelated projects. The separate Anna directory is excluded unless explicitly brought back into scope.

### Completed in this session

- [x] Confirmed the GitHub repository and branch roles.
- [x] Inspected the root source tree and the document, chat, comparison and research API route locations.
- [x] Inspected Prisma schema, runtime adapter, migration lock and initial SQL migration.
- [x] Inspected document upload, retrieval and deletion handlers.
- [x] Inspected extraction, chunking and Gemini provider modules.
- [x] Recorded source-backed findings and P0 risks in the Current-State Baseline.

### Findings requiring follow-up

- PostgreSQL runtime/schema conflicts with SQLite migration lock and SQLite-style initial migration; no migration or database action is authorised.
- Inspected document list/read/delete handlers show no visible authentication or ownership filtering; inspect all middleware, route protections and deployment controls before concluding the complete exposure boundary.
- PDF chunk page metadata is currently assigned as page 1 in the inspected upload handler; citation/page provenance requires verification.
- Upload extraction and chunking occur synchronously within the request.
- Package scripts do not declare a test command; inspect test files and CI rather than assuming tests are absent.

### Remaining P0.1 work

- [ ] Complete route and page inventory, including all nested API handlers and frontend entry points.
- [ ] Inspect middleware, authentication, authorisation, session handling and access-control enforcement across the full repository.
- [ ] Inspect complete migration history and establish intended/deployed database provider without connecting to or modifying production data.
- [ ] Inspect test files, test configuration, CI workflows and build/lint evidence.
- [ ] Inspect deployment configuration and operational controls without exposing secrets.
- [ ] Trace end-to-end workflows for upload, Q&A, comparison and research; verify evidence/citation behaviour.
- [ ] Complete capability-to-target-module matrix and P0 risk register.
- [ ] Define the first bounded implementation milestone only after P0 evidence is sufficient.

### Next authorised action

Continue read-only inspection of the original GitHub repository: map all pages/routes and inspect middleware/authentication and test/CI configuration. Do not make application-code, migration, database, environment or deployment changes.

### Scope protection

The user explicitly selected the original GitHub ContractLens repository as authoritative. Do not request or use local folder output as a prerequisite for continuing this GitHub-only baseline. Do not inspect or mix CovenantEvidenceDesk or any other project.

## Additional route discovery — 2026-12-05

- [x] Listed frontend routes for document workspace, single-document workspace, multi-document chat, comparison and research.
- [x] Listed API routes for document list/upload/read/delete, document chat history, single/multi-document chat, chat stop, comparison and research.
- [x] Confirmed frontend pages wire to the corresponding API endpoints.
- [x] Checked root listing for `.github/`, root `middleware.ts` and `tests/`; none appeared at those inspected paths. This is a limited tree observation, not proof of total absence.

### Updated next action

Continue read-only inspection of all route handlers and shared application configuration for authentication/authorisation, then inspect the full repository tree for test configuration and CI/deployment files. Keep conclusions scoped to inspected source. Do not modify application code or run migrations.

## Authentication and repository-wide discovery — 2026-12-05

### Completed source inspection

- [x] Inspected all API route files present in the recursive GitHub tree.
- [x] Inspected frontend route wiring for document workspace, single-document chat, multi-document chat, comparison and research.
- [x] Inspected Prisma data models and the initial migration/provider configuration.
- [x] Inspected shared Prisma, extraction, chunking and Gemini modules.
- [x] Inspected the full recursive Git tree (78 entries) for auth/session/middleware, tests, CI and deployment configuration.
- [x] Recorded route-level access-control findings and the absence of auth/session enforcement in inspected handlers.
- [x] Recorded the chatId/documentId relationship validation concern.
- [x] Updated the current-state baseline with the route, repository, test/CI and security observations.

### P0 risk priority

**Critical design prerequisite:** authentication and record-level authorization are not evidenced in the inspected application source. Document, chat, message, comparison and research handlers use caller-supplied identifiers without visible user/tenant ownership enforcement. This is a source-level finding, not proof of live production exposure; hosting-side controls remain unknown.

### Still open in P0.1

- [ ] Inspect full Prisma schema and migration SQL for all fields, constraints and provider incompatibilities.
- [ ] Complete source-level AI/evidence integrity review (citation creation, quote verification, page provenance, multi-document scope).
- [ ] Inspect upload validation, file limits, rate limiting, error handling and request lifecycle.
- [ ] Establish deployment/hosting/production configuration through authorised, non-secret metadata or user-provided evidence; no secrets or production data.
- [ ] Establish build/lint/test baseline; no tests or CI workflow were found in the inspected 78-entry Git tree, but runtime verification has not been performed.
- [ ] Complete existing-versus-target capability matrix and prioritised P0 risk register.
- [ ] Prepare a bounded P1 security/identity architecture proposal for user approval; do not implement it during P0 discovery.

### Next authorised action

Continue read-only inspection of the complete Prisma schema and migration SQL, then trace citation verification and page/offset provenance. No application changes, authentication implementation, migrations, database writes, production configuration changes or deployments are authorised.

## Data model and evidence provenance review — 2026-12-05

### Completed

- [x] Reviewed all five Prisma models and their relations.
- [x] Confirmed no identity, tenant, membership, role, audit, job or storage-object models appear in the inspected schema.
- [x] Confirmed PostgreSQL datasource/runtime versus SQLite migration lock and initial SQL inconsistency.
- [x] Reviewed single-document citation generation and quote-offset matching.
- [x] Reviewed multi-document citation generation.
- [x] Confirmed upload assigns page number 1 to all chunks for PDFs with a page count.
- [x] Confirmed multi-document citations currently store null pageNumber.
- [x] Reviewed PDF/DOCX extraction and chunking behaviour.
- [x] Recorded findings in Current-State Baseline.

### P0 priority risks now recorded

- Missing evidenced application-level authentication and per-record authorization.
- Chat/document relationship not visibly validated when an existing chatId is supplied.
- Migration provider/schema/runtime mismatch.
- Incorrect PDF page metadata and incomplete multi-document page provenance.
- Citation quote matching does not establish semantic correctness of AI conclusions.
- Citation schema does not enforce message/document/chat consistency.
- No visible upload maximum size or content-signature validation in the inspected upload handler.
- No test suite or CI workflow found in the inspected repository tree.

### Remaining P0.1 work

- [ ] Review all source for external auth integration, secrets handling, AI prompt/data boundaries, logging and operational safeguards.
- [ ] Inspect Prisma config and dependency lock details sufficiently to explain the migration/provider history; do not run migrations.
- [ ] Establish build/lint/test evidence without changing production or relying on uncommitted local working-copy changes.
- [ ] Establish hosting/deployment/backup/monitoring facts from non-secret evidence or authorised user-provided information.
- [ ] Complete the existing capability matrix, P0 risk register and architecture map.
- [ ] Produce the P0 completion report and propose a bounded P1 security/identity implementation plan for approval.

### Next authorised action

Continue read-only review of AI request handling, environment/secret access patterns and error/logging behaviour. Then consolidate P0 findings. Do not implement fixes until the baseline is complete and the user approves a bounded implementation milestone.

## AI provider, prompt boundary and operational safeguards review — 2026-12-05

### Completed

- [x] Inspected Gemini provider configuration and server-side environment-variable access.
- [x] Inspected Prisma database URL configuration and Prisma CLI configuration.
- [x] Inspected `.gitignore` secret exclusions without reading secret values.
- [x] Reviewed single-document and multi-document prompt construction.
- [x] Reviewed research agent timeout, final synthesis and client-facing error paths.
- [x] Recorded prompt-injection, tool-boundary, error-leakage, quotas and logging concerns in Current-State Baseline.

### Additional P0 risks

- Research route forwards caught `error.message` to clients in stream and startup error paths.
- Agentic research needs explicit tool allowlist, schema validation, side-effect and provenance review.
- Contract/document content is untrusted and needs defence against prompt injection.
- Research timeout uses Promise.race; underlying provider cancellation is not established.
- No app-level rate limiting, per-user quotas, concurrency controls or AI spend budgets were evidenced in the inspected tree.
- Production secret configuration, rotation and provider data handling remain unknown.

### Remaining P0.1 tasks

- [ ] Dedicated review of research agent tool definitions, execution permissions, validation and source provenance.
- [ ] Review remaining compare/research response and citation validation paths.
- [ ] Inspect dependency/security posture and configuration for supported build/lint checks.
- [ ] Establish hosting, deployment, backups, monitoring and restore evidence from non-secret authorised information.
- [ ] Consolidate P0 architecture map, capability matrix and prioritised risk register.
- [ ] Prepare P0 completion report and a proposed, separately approved P1 security/identity milestone.

### Next authorised action

Inspect the research agent's tool catalogue and execution path, then consolidate P0.1 findings. Continue using only the original GitHub repository as the application source. Do not implement, deploy, run migrations or change environment settings.

## Research agent tool-loop review — 2026-12-05

### Completed

- [x] Inspected the research agent's declared tool catalogue and dispatch branches.
- [x] Confirmed the three available tools are local read-only operations: list clauses, search document, get section.
- [x] Confirmed fixed tool-name validation, JSON decision parsing, six-round limit, duplicate-call rejection and output truncation.
- [x] Reviewed tool argument validation and bounded section length.
- [x] Confirmed research citation quotes are independently matched against extracted source text.
- [x] Confirmed research reports fullDocumentCoverage=false.
- [x] Corrected earlier preliminary error-handling note: current main source returns generic client-facing research errors in the inspected catch blocks; detailed errors are logged server-side. Client error leakage finding withdrawn for this route version.
- [x] Updated Current-State Baseline with the confirmed tool-loop findings and correction.

### Remaining P0.1 work

- [ ] Inspect repository dependency/security metadata and supported build/lint checks without changing source.
- [ ] Review compare and research citation relationship/provenance edge cases.
- [ ] Establish authorised non-secret deployment/backup/monitoring facts or record them as unknown.
- [ ] Complete architecture map, capability matrix and prioritised P0 risk register.
- [ ] Produce P0 completion report and a bounded P1 implementation proposal for explicit approval.

### Next authorised action

Inspect dependency metadata and static configuration, then consolidate the P0 baseline. No code, migration, database, environment or deployment changes.

## Dependency and configuration inventory — 2026-12-05

### Completed

- [x] Compared package manifest and lockfile root dependency declarations.
- [x] Inspected strict TypeScript configuration.
- [x] Inspected ESLint Next.js configuration.
- [x] Inspected Next.js server external package configuration.
- [x] Reviewed repository instructions warning about Next.js version-specific breaking changes.
- [x] Distinguished README deployment claims from independently verified deployment facts.
- [x] Recorded that no dependency audit, build, lint, runtime test, live endpoint test or database connection has been performed.

### Remaining P0.1 tasks

- [ ] Obtain authorised non-secret evidence for current Vercel project/deployment configuration, environment variable names (not values), domain, build settings, logs, monitoring and backups.
- [ ] Perform an approved non-destructive dependency audit and build/lint checks against a clean checkout or isolated CI environment.
- [ ] Complete end-to-end capability matrix and architecture map.
- [ ] Consolidate and rank P0 findings with impact, evidence, uncertainty and recommended disposition.
- [ ] Produce P0 completion report and request approval for a bounded P1 security/identity milestone.

### Next authorised action

Continue read-only review of README claims against repository evidence and prepare the capability/risk matrix. No application changes, dependency updates, audits that mutate files, migrations, database writes, environment changes or deployment actions.

## Cross-feature API and evidence review — 2026-12-05

### Completed

- [x] Re-reviewed document list/upload/detail/delete API paths.
- [x] Re-reviewed single-document chat and stop-generation access patterns.
- [x] Re-reviewed multi-document chat and comparison document selection.
- [x] Reconfirmed no visible authenticated-principal or tenant ownership enforcement in the inspected application routes.
- [x] Confirmed the document detail route's PROCESSED-state check is not an ownership check.
- [x] Compared citation verification and evidence mapping across single chat, multi-chat, comparison and research.
- [x] Recorded citation-to-chat/document relationship limitation, including the need to support multi-document citations correctly.
- [x] Built a source-backed capability inventory and qualified README production-readiness claims.

### P0.1 status

**In progress — not complete.** Repository source review is substantially advanced, but the baseline is not accepted as complete because the following evidence is still outstanding:
- [ ] Obtain authorised, non-secret evidence of actual Vercel project/deployment settings, domains, build configuration, environment-variable names (never values), runtime logs and monitoring.
- [ ] Establish backup, retention and restore arrangements from authorised evidence.
- [ ] Perform clean-checkout build and lint checks in an isolated environment; capture actual results.
- [ ] Perform a non-mutating dependency vulnerability review and record advisory scope/date.
- [ ] Establish whether a supported test suite exists outside the inspected paths and obtain execution evidence.
- [ ] Finish the consolidated architecture map and prioritised risk register.
- [ ] Produce a P0 completion report with all unknowns explicitly separated from source-backed findings.

### Current critical priorities (discovery findings; not implementation approval)

1. Identity, document ownership, tenant isolation and authorization checks across all routes.
2. Safe reconciliation of PostgreSQL runtime configuration with SQLite migration history.
3. Correct PDF page provenance and citation/message/document relationship integrity.
4. Upload size/signature validation, resource controls and resilient extraction.
5. Prompt-injection resilience, AI usage budgets, rate limits and operational observability.
6. Automated tests, CI and production operations evidence.

### Next authorised action

Consolidate the source-backed architecture and risk register, then seek the specific non-secret operational evidence needed to close P0.1. Do not modify application code, dependencies, migrations, database, environment or deployment.

## P0 architecture, capability and risk consolidation — 2026-12-05

### Durable artefacts created

- [x] `ARCHITECTURE_MAP.md` — source-backed route, API, shared-code, data-model and trust-boundary map.
- [x] `CAPABILITY_MATRIX.md` — current source capabilities, limitations and verification status.
- [x] `P0_RISK_REGISTER.md` — prioritised risk register with evidence, uncertainty and required disposition.
- [x] Updated product-vision README index to include the new P0 artefacts.
- [x] Updated current-state baseline with cross-feature access-control, citation integrity and capability findings.

### Current status

P0.1 remains **IN PROGRESS**. Source inspection is substantially advanced and its main findings are documented. It is not complete because live deployment/operations evidence and isolated build/lint/dependency verification remain outstanding. No P0 completion report or P1 implementation authorisation has been issued.

### Next authorised action

Obtain or request the minimum non-secret operational evidence needed to close the remaining P0 discovery gaps. In parallel, review the committed architecture map, capability matrix and risk register for consistency. Do not begin P1 implementation until P0 baseline is accepted and the user explicitly approves a bounded implementation milestone.

## Operational evidence access — 2026-12-05

### Vercel connection and project identity — verified

- [x] Identified Vercel as the direct source for project/deployment metadata and operational diagnostics.
- [x] Verified the authenticated Vercel team is **Perdurabo** (Hobby plan).
- [x] Verified Vercel project **`contract-lens`** (project ID `prj_2nvA9tgJKLxMeiEbCMCATbmbXIUQ`) is linked to GitHub repository **`Pedurabo/ContractLens`**.
- [x] Confirmed the project framework is Next.js and the configured Node.js version is 24.x.
- [x] Inspected environment-variable metadata with decryption disabled. Names and targets only were recorded; secret/configuration values were not intentionally retrieved or used.

### Deployment and protection evidence — 2026-12-05

- [x] Found production deployments in **READY** state from GitHub branch `main`; the latest listed production deployment uses commit `9d1e4a5ff300920fcd28cf28b838cab795c88c8f`.
- [x] Found the latest deployment record for `product/enterprise-platform-vision` in **QUEUED** state. Its build-event query returned no events at inspection time; queue completion/build outcome remains unverified.
- [x] Confirmed project-level SSO protection is enabled for all deployments except custom domains; password protection is disabled.
- [x] Confirmed there is no custom Vercel firewall configuration; Vercel's default firewall applies.
- [x] Recorded environment-variable names only: `GEMINI_API_KEY` (preview and production), `GEMINI_MODEL` (production), and `POSTGRES_URL`, `DATABASE_URL`, `PRISMA_DATABASE_URL` (preview and production).
- [ ] Reconcile the project summary's two listed domains with the project-domain listing, which returned one verified domain (`contract-lens-murex.vercel.app`).
- [ ] Establish the effective build settings and deployment queue behaviour.
- [ ] Establish monitoring, runtime alerting and log-retention arrangements.
- [ ] Establish database backup, retention and tested restore arrangements. Vercel project metadata alone does not establish database backup coverage.
- [ ] Perform clean-checkout build/lint and non-mutating dependency verification in an isolated environment.

### Operational conclusions and limits

- Vercel-to-GitHub linkage is verified; this does not by itself prove application health, database recoverability or operational readiness.
- The latest production deployment record is READY, while the newest planning-branch deployment is QUEUED. Do not conflate the two.
- SSO protection is enabled at project level, but it is not a substitute for application-level authentication, record ownership checks or tenant authorization.
- No environment secret values were intentionally requested for decryption or used in this review.
- No production deployment, environment change, database operation, migration or application-code change was performed.

### Additional Vercel and database inspection — 2026-12-05

- [x] Confirmed the attached database resource is **Prisma Postgres**, provisioned through the Vercel Marketplace integration.
- [x] Confirmed the database store is available/active, external resource status is ready, and its configured region is `iad1`.
- [x] Confirmed the Prisma Postgres integration reports the Free plan. Its returned plan metadata is inconsistent about included storage (one response says 500 MB, another says 2 GB); do not rely on either quota until reconciled in the provider dashboard.
- [x] Confirmed the store is connected to the ContractLens project for Preview and Production and provides the three sensitive environment-variable names already recorded. No credential values were requested or used.
- [x] Queried recent Vercel runtime error clusters: no runtime errors were returned for the selected one-hour window.
- [x] Queried production runtime logs for the most recent 30-minute window: no logs were returned. This is not proof of monitoring coverage, zero traffic, or complete log retention.
- [x] Rechecked the planning branch deployment queue. At least ten recent deployments for successive documentation commits were returned as `QUEUED`; the latest deployment for commit `4f3c0944398a1f8cb38c6a5078a588cd1f24c60e` was also `QUEUED`. Its build-event query returned no events.
- [x] Confirmed the project summary lists two domains (`contract-lens-murex.vercel.app` and `contract-lens-perdurabo.vercel.app`), while the project-domain API lists only the first as verified. A direct lookup for the second returned not found. This discrepancy remains unresolved.
- [ ] Determine why documentation-branch deployments remain queued and whether this is normal queueing, a deployment policy, or a service/plan constraint. No deployment action was taken.
- [ ] Obtain authoritative Prisma Postgres backup/retention/PITR and restore-test evidence. The Vercel integration metadata does not expose sufficient backup proof.
- [ ] Establish runtime monitoring, alerting and log-retention configuration.
- [ ] Resolve domain-list discrepancy and confirm effective build settings.
- [ ] Perform clean-checkout build/lint and non-mutating dependency verification in an isolated environment.

### Operational conclusions and limits

- Vercel-to-GitHub linkage and Prisma Postgres provisioning are verified.
- The most recent listed production deployment from `main` remains **READY**; the planning-branch preview deployment queue is separate and currently **QUEUED**.
- No runtime error clusters were returned in the one-hour query. The 30-minute production log query returned no records; neither result proves an operational monitoring system is configured.
- The database store's availability is verified, but backup, point-in-time recovery, retention and tested restoration are not.
- SSO protection is enabled for deployments except custom domains. This is not application-level authentication, record ownership or tenant authorization.
- No environment secret values were intentionally requested for decryption or used.
- No production deployment, environment change, database operation, migration or application-code change was performed.

### Next authorised action

Continue read-only investigation of the queued preview deployments and obtain provider-authoritative Prisma Postgres backup/restore evidence plus monitoring/build settings. Keep P0.1 **IN PROGRESS** until isolated build/lint/dependency evidence and operational recovery evidence are documented.


### Production build-log verification — 2026-12-05

- [x] Inspected build events for the latest listed READY production deployment from `main` (commit `9d1e4a5ff300920fcd28cf28b838cab795c88c8f`).
- [x] Verified the Vercel build ran `npm run build`, which invoked `prisma generate && next build`.
- [x] Verified Prisma Client generation succeeded, Next.js 16.3.6 compiled successfully, TypeScript completed, all 13 static pages were generated, and Vercel reported **Build Completed** and **Deployment completed**.
- [x] Recorded build warnings: npm reported an unknown `cache-dir` environment configuration and five package install scripts not covered by `allowScripts`.
- [ ] This production build log does not establish a separate lint run, a test suite execution, a dependency vulnerability audit or a clean independent build from the current planning branch.
- [ ] Planning-branch deployments remain a separate queue investigation; do not infer their outcome from this successful production build.

The production build is now evidenced as successful for the recorded `main` commit. P0.1 remains **IN PROGRESS** because tests/lint/dependency review, queued-preview cause, backup/restore and monitoring evidence remain incomplete.


## Database recovery entitlement and deployment queue review — 2026-12-05

### Prisma Postgres recovery entitlement — verified plan limitation

- [x] Confirmed the connected Prisma Postgres Marketplace installation is on the **Free** plan from its integration configuration.
- [x] Checked current official Prisma documentation: the Free plan has **no automated database backups and no point-in-time recovery (PITR)**. Daily snapshots begin on Starter (activity days; seven-day retention); PITR is available on Pro (seven days) and Business/Enterprise (30 days).
- [x] Recorded that provider-level automated backup/PITR protection is therefore not included in the currently connected plan.
- [ ] Inspect the Prisma Console's database Backups view or obtain owner-provided evidence to verify whether any manually created backup exists.
- [ ] Establish an independent, scheduled backup/export arrangement and controlled restore test before treating production data recovery as acceptable. Prisma documents direct-connection `pg_dump` as a manual backup route; no configured schedule or stored export was evidenced in the connected metadata.
- [ ] Reconcile the Free-plan storage quota discrepancy in integration metadata: `vendorBillingPlan` reports 500 MB, while `billingPlan` reports 2 GB. The plan itself is consistently reported as Free.

Official provider references:
- Prisma Postgres backups: https://www.prisma.io/docs/postgres/database/backups
- Prisma Postgres PITR: https://www.prisma.io/docs/postgres/database/point-in-time-recovery

### Vercel preview queue — additional evidence

- [x] Confirmed at least 27 preview deployment records for `product/enterprise-platform-vision` were in `QUEUED` state at inspection time; the newest record corresponded to commit `754ca67cc3a40b35a8bfa5489bd49807d5330c8f`.
- [x] Confirmed the team-wide deployment query returned zero deployments in `BUILDING` state at the same inspection point.
- [x] Confirmed the queued deployments were generated by successive documentation commits on the planning branch; no application source was changed.
- [x] Checked current Vercel build-queue documentation: Hobby teams have one concurrent build slot; same-branch builds are normally serialized and older queued commits are skipped in favour of the latest commit.
- [ ] Root cause of the observed queue is still unverified. The large burst of documentation commits is a contributing factor, but the absence of a visible BUILDING deployment and the number of queued records do not fully match the documented normal same-branch queue behaviour.
- [ ] Check the project’s effective build-queue settings and Vercel support/diagnostics before changing deployment policy. Do not enable concurrency, cancel deployments or alter Git deployment settings without explicit approval.
- [ ] Batch future planning-document updates into one Git commit to avoid generating a preview deployment for every individual file update.

Official Vercel reference: https://vercel.com/docs/builds/build-queues

### Current P0 conclusions

- The current Free plan does not provide provider-managed automatic backups or PITR. This is a confirmed recovery limitation, not merely an unknown setting.
- No backup export, backup schedule, retention policy or restore test has been evidenced.
- The preview queue is confirmed; its precise cause remains open.
- No application code, production deployment, environment setting, database, migration or subscription change was performed.
- P0.1 remains **IN PROGRESS**. Do not start P1 implementation until remaining baseline evidence is resolved and the user explicitly approves a bounded milestone.


### Effective Vercel queue-setting filters — 2026-12-05

- [x] Queried Vercel's project list using the `SKIP_NAMESPACE_QUEUE` filter; ContractLens matched. Vercel documents that this filter also includes projects with no explicit queue configuration, so this does **not** prove the setting was explicitly selected.
- [x] Queried `WAIT_FOR_NAMESPACE_QUEUE`; ContractLens did not match. There is no evidence that the project explicitly uses the one-active-build-per-branch queue mode.
- [x] Queried `elasticConcurrencyEnabled=1`; ContractLens did not match. On-demand elastic concurrency is not enabled.
- [x] Reconfirmed the team-wide deployment query returned zero `BUILDING` deployments while preview deployments were `QUEUED`.
- [ ] The precise queue cause remains unresolved. The available metadata does not expose the complete effective build-queue configuration or explain why the concurrency queue is not draining.
- [ ] Do not change concurrency, project settings or deployment policy without explicit approval.

This narrows the investigation but does not prove a Vercel service fault. The team is on Hobby, for which Vercel documents one concurrent build slot. The project is not matched by the explicit `WAIT_FOR_NAMESPACE_QUEUE` filter and does not have elastic concurrency enabled. Keep the queue issue open pending Vercel-side diagnostics or further authorised evidence.


## Follow-up Vercel deployment and domain verification — 2026-12-05

- [x] Re-queried planning-branch deployment history. The newest deployment record for commit 9fee9efb441210a3bd161a08c318ec876ebf25db remains QUEUED.
- [x] Queried build events for that exact deployment; the API returned an empty event list. This does not prove a failed build or explain the queue.
- [x] Re-queried team-wide deployments in BUILDING state; zero records were returned at the inspection point.
- [x] Queried aliases for the newest queued deployment; no aliases were returned.
- [x] Rechecked project domains: the project summary lists contract-lens-murex.vercel.app and contract-lens-perdurabo.vercel.app, while the project-domain listing returns only contract-lens-murex.vercel.app as verified.
- [x] Attempted a direct team-scoped lookup for contract-lens-perdurabo.vercel.app; Vercel returned 403 Forbidden. This is an access result, not proof that the domain does not exist. The discrepancy remains unresolved.
- [ ] Obtain Vercel-side diagnostics or owner-access evidence to determine why the planning branch queue is not draining. Do not cancel deployments, change queue settings or alter Git integration without explicit approval.
- [ ] Resolve the second domain's ownership/association using an authorised account view; do not infer absence from the 403 response.

No deployment, project setting, domain, database, environment variable, migration or application source was changed. P0.1 remains IN PROGRESS.


## Dependency inventory and advisory triage — 2026-12-05

- [x] Read package.json and package-lock.json from main without modifying either file.
- [x] Counted 782 resolved packages (415 production, 367 development) and identified three lockfile-deprecated packages: eslint@9.39.5, node-domexception@1.0.0 and prebuild-install@7.1.3.
- [x] Checked ESLint's official support policy: v9 is EOL from 2026-08-06.
- [x] Reviewed public Next.js advisories. Pinned next@16.3.6 is within the affected version range for GHSA-f3mh-rxg3-f5g2, but the advisory requires an Edge-runtime route that sets cookies via NextResponse; the inspected route inventory does not establish that precondition. The version is patched for GHSA-vcvr-r3jv-pc5j.
- [ ] Run a complete non-mutating npm audit/OSV/Dependabot scan and triage all direct/transitive findings. Current connector access did not provide the complete repository security-alert inventory, and no audit execution was performed.
- [ ] Decide a separately approved dependency-maintenance milestone after the full advisory scan and compatibility review.

Dependency review is preliminary, not a complete vulnerability audit. No package installation, package update, lockfile change, build, deployment or application source change was performed.


## GitHub Actions, test discovery and repository controls — 2026-12-05

- [x] Re-read the complete recursive Git tree for main commit `9d1e4a5ff300920fcd28cf28b838cab795c88c8f`: 78 entries, `truncated=false`.
- [x] No `.github/` path, Actions workflow file, test/spec directory, `__tests__`, e2e directory, or test/config filename matching common Jest/Vitest/Playwright/Cypress/Mocha patterns was present in that complete tree.
- [x] GitHub Actions workflow-runs endpoint returned `total_count=0` for the repository at inspection time.
- [x] Main branch API reports `protected=false`; required status checks are disabled/empty. This is a repository governance gap, not proof that no external CI checks exist.
- [ ] GitHub Dependabot and code-scanning alert inventory could not be retrieved through the connected GitHub API surface (endpoint access was rejected). No alert count can be claimed.
- [ ] Establish a supported read-only vulnerability scan and a deterministic test/CI plan. No workflow was created, no tests were run, and no branch protection was changed.

Current assurance conclusion: repository source tree contains no discoverable test suite or GitHub Actions workflow; GitHub reports zero Actions runs and main is unprotected. External CI and GitHub security-alert state remain unknown.


## Vercel queue, database recovery and observability recheck — 2026-12-05

### Verified in this continuation

- [x] Re-read the progress tracker, master roadmap, working rules, architecture map and capability matrix before continuing.
- [x] Rechecked Vercel project/team metadata: project `contract-lens`, team Perdurabo on Hobby plan, linked to `Pedurabo/ContractLens`.
- [x] Queried 48 preview deployment records for `product/enterprise-platform-vision`: 37 QUEUED, 2 READY and 9 CANCELED across 48 distinct documentation commits. Latest deployment `dpl_36Y47WipuZarTqtF3AYcazkpZpbV` remains QUEUED.
- [x] Inspected two latest queued deployments directly. Both have no build events available; no deployment was BUILDING at query time.
- [x] Rechecked production deployments: five records returned, all READY, including latest production deployment `dpl_7GUG45p3ku6xbZWq8sQUppCQsSaN` from main commit `9d1e4a5ff300920fcd28cf28b838cab795c88c8f`.
- [x] Reconfirmed Vercel team plan is Hobby. Official Vercel documentation states Hobby permits one concurrent build; queueing is expected when the slot is occupied. However, zero BUILDING deployments and empty build events at inspection mean slot saturation is not established as the current root cause. Queue cause remains unresolved.
- [x] Rechecked project log drains: empty list; no Vercel drain configured for this project.
- [x] Rechecked Prisma Postgres store metadata: active/available Free plan, external resource ready, 15 database operations reported for 2026-12-05 at metadata snapshot, no quota exceeded. No secret values accessed.
- [x] Official Prisma documentation confirms Free plan has no automated backups and no PITR. No manual backup/export or restore exercise is evidenced.
- [x] Updated capability matrix and risk register to reflect new evidence.

### Still open

- [ ] Diagnose preview queue using Vercel-side queue/plan telemetry or provider support; do not force-start, cancel, reprioritise or change build settings without approval.
- [ ] Obtain evidence for separately configured external logs, alerts and retention; Vercel drain absence does not prove external monitoring absence.
- [ ] Establish a documented manual database backup and restore procedure; no backup or restore action was run.
- [ ] Perform isolated clean-checkout lint/build and non-mutating dependency vulnerability scan. Current tool access did not provide a safe repository archive/runner path; no source or dependency changes were made.
- [ ] Obtain Dependabot/code-scanning alert inventory through an authorised GitHub security surface; current connector endpoints reject those alert routes.
- [ ] Finish P0 evidence reconciliation and completion report only after remaining items are dispositioned.

Current status: P0.1 remains IN PROGRESS. Production deployment records are READY, but this does not clear preview queue, test/CI, security-alert, backup/restore or monitoring gaps.

## P0 consistency review and session hand-off — 2026-12-05

- [x] Cross-checked the source-backed architecture map against the current-state baseline, capability matrix and P0 risk register. The artefacts consistently distinguish implemented prototype workflows from missing enterprise foundations and unverified operations.
- [x] Updated the capability matrix with repository-visible CI/test evidence and confirmed database recovery gap.
- [x] Consolidated the newest P0-R09 operational evidence into its existing risk history; removed the redundant duplicate section.
- [x] Re-fetched and verified the latest progress tracker, baseline, capability matrix and risk register from the planning branch.
- [ ] P0.1 remains open pending preview queue root-cause evidence, external monitoring/retention evidence, manual backup/restore evidence, isolated lint/build and dependency scan, and GitHub security-alert inventory.
- [ ] Prepare P0 completion assessment only after outstanding evidence is either verified or explicitly accepted as a documented limitation.

**Next single task:** obtain Vercel-side explanation for the persistent preview queue without starting, canceling or changing any deployment; if the available account tools cannot expose queue diagnostics, record that boundary and request the relevant non-secret support evidence from the account owner.

**Do not touch:** application source, dependency manifests, lockfile, database contents/schema, migrations, environment values, project settings, deployment queue controls, domains or production deployments.


## Vercel rate-limit diagnosis — 2026-12-05

### Direct evidence

- [x] Queried team-wide deployment states: 37 QUEUED; zero BUILDING; zero INITIALIZING; zero BLOCKED at inspection time.
- [x] Queried team-wide deployment creation windows: 2 deployment records in the last 5 minutes; 48 in the last hour (37 QUEUED, 2 READY, 9 CANCELED); 59 in the last 24 hours (37 QUEUED, 9 READY, 11 CANCELED, 2 ERROR). All returned records were for `contract-lens`.
- [x] Checked GitHub commit statuses for the planning-branch head `1d730c179b44863668c83501d4b2ea630d362b24`: both Vercel status contexts returned failure with the exact description `Deployment rate limited — retry in 24 hours.`
- [x] The same Vercel rate-limit failure appears on the immediately preceding documentation commits from 20:34:56Z through 20:37:54Z. The last visible Vercel deployment record is for commit `66a5722c89b347c44033df1b14b2fa4d16541b2f`; later planning-branch commits have no Vercel deployment record.
- [x] Official Vercel limits documentation lists Hobby at 32 builds per hour and 100 deployments per day. Observed 48 deployment records in one hour is above the published hourly build threshold; observed 59 records in 24 hours is below the published daily deployment threshold. API deployment counts are not the provider's authoritative quota counter, and the failure's 24-hour retry message does not reconcile cleanly with the documented one-hour build limit. Treat hourly build-limit exhaustion as the leading explanation, not a proven exact quota calculation.
- [x] Official Vercel status page showed all systems operational on 2026-12-05; no public active incident was listed.
- [x] The selected Perdurabo team project search returned one matching project, `contract-lens`. GitHub also shows a Vercel status context named `contract-lens-sebj`, but no matching project was found in the selected team's project search. Its ownership or legacy status remains unknown.
- [x] GitHub check-runs for the latest planning commit also show Cloudflare Pages and Cloudflare Workers integration failures. Cloudflare Pages reports build failed; Cloudflare Workers reports preview creation failed because the Worker does not exist on that account. These are external deployment integration checks, not application test-suite results.
- [x] No deployment, project setting, team plan, Git integration, environment, source code or production resource was changed.

### Diagnosis and disposition

The preview queue is not presently explained by an active build occupying the Hobby concurrency slot: team-wide queries found no BUILDING or INITIALIZING deployment. The direct Vercel commit-status response confirms a rate-limit rejection. The volume of deployment records in the last hour exceeds Vercel's published Hobby build allowance of 32/hour, making the hourly build limit the leading explanation. However, Vercel's status message says retry in 24 hours, and visible deployment records are not the authoritative quota counter. Exact quota usage, reset time and any additional account-level limit require Vercel support/account telemetry.

### Next action

- [ ] Ask Vercel support/account owner to verify the team's authoritative hourly build and daily deployment counters, the exact reset timestamp, the events counted, and the unexplained `contract-lens-sebj` status context. Include latest failing commit `1d730c179b44863668c83501d4b2ea630d362b24` and the rate-limit status text.
- [ ] Do not generate further documentation commits solely to test the limit; avoid adding more deployment attempts until the reset/counter is clarified.
- [ ] Reconcile the Cloudflare GitHub App failures separately; do not treat them as tests or modify Cloudflare configuration during this Vercel diagnosis.

Current status: the cause is narrowed to an explicit Vercel rate-limit rejection; the precise quota counter and reset time remain unverified. P0.1 remains IN PROGRESS.

## Vercel rate-limit interpretation correction — 2026-12-05

The earlier inference that 48 deployment records in one hour demonstrated the Hobby 32-builds/hour limit was too strong and is superseded here.

- Official Vercel limits documentation distinguishes two separate Hobby limits: 32 builds per 3,600 seconds and 100 deployments per 86,400 seconds. It explicitly says a Next.js/framework build counts as a build, while rate-limit scope varies by resource.
- The 48 records returned by the deployments API include QUEUED, READY and CANCELED states; they are not a verified count of billable/eligible build events. They must not be compared directly with the 32-build hourly limit. The earlier claim that the hourly limit is the leading explanation is withdrawn.
- The 59 visible deployment records in the 24-hour window are below 100, but the API list is not an authoritative rate-limit counter and may not represent every request/attempt counted by the platform. The exact quota counter cannot be inferred from this count.
- The exact GitHub status remains `Deployment rate limited — retry in 24 hours.` This is consistent with a daily-window restriction, but without the underlying Vercel error code or quota telemetry it does not prove which limit was hit.
- The selected Vercel account context confirms the Perdurabo Hobby team and one linked project, `contract-lens`, connected to `Pedurabo/ContractLens`. The `contract-lens-sebj` GitHub status context remains unmatched to a project in the selected team.
- Available Vercel connector actions expose deployments, build events, team/project metadata and billing charges, but no authoritative build/deployment rate-limit counter or support-ticket submission action. Exact counter, scope, reset timestamp and status-context ownership therefore require Vercel support/account-owner confirmation.
- No additional deployment was triggered to test the restriction. No project/team settings or plan were changed.

**Correct disposition:** explicit Vercel rate-limit rejection confirmed; exact rate-limit category, counted events, scope and reset time remain UNKNOWN. Do not attribute the restriction specifically to the 32-build hourly limit or 100-deployment daily limit until Vercel confirms it.


## Monitoring, alerting and Vercel log-retention review — 2026-12-05

### Completed read-only checks

- [x] Rechecked project-scoped Vercel log drains: the API returned an empty list.
- [x] Rechecked Vercel Observability Plus availability: the configuration endpoint returned `404 not_found` with `Observability Plus is not enabled`.
- [x] Rechecked Vercel project and team integration configurations: both returned empty lists. This does not exclude independently configured services outside Vercel.
- [x] Queried production runtime logs for the most recent 30 minutes: no entries were returned.
- [x] Queried production runtime error clusters for the preceding 24 hours: one warning group was returned, 11 occurrences across 3 users on `/api/documents`. The warning concerns pg-connection-string SSL-mode alias semantics; it is not evidence of 11 application request failures.
- [x] Confirmed the connected team is on Vercel Hobby. Official Vercel documentation states Hobby runtime logs are retained for one hour (and the Hobby plan page lists up to 4,000 rows). This is short-lived diagnostic visibility, not durable audit/incident history.
- [x] Re-read the complete recursive `main` tree: 78 entries, not truncated. No monitoring, observability, alerting, backup, restore, snapshot or scheduled-workflow paths were present. The package manifest contains no direct third-party monitoring SDK dependency. These are repository-scope observations only.
- [x] No logging integration, drain, alert, monitor, database backup, source file, environment value, project setting or deployment was created or changed.

### Findings and limitations

- No Vercel log drain or Vercel Marketplace integration configuration is evidenced for this team/project.
- Observability Plus is not enabled. No custom monitoring/alert configuration was evidenced through the available account surfaces.
- Runtime logs are available on Hobby but retained for only one hour; the empty 30-minute query cannot establish absence of traffic or prove that alerts are functioning.
- The 24-hour warning cluster is a PostgreSQL SSL-mode deprecation/compatibility warning emitted on document API requests. It warrants later compatibility review, but no dependency or connection-string change is authorised in this discovery phase.
- Independent monitoring outside Vercel, external alert destinations, log retention elsewhere, and any separately maintained operational runbook remain UNKNOWN. Empty Vercel integration lists do not prove that no external service exists.
- No application audit trail or durable security-event archive has been evidenced.

### Disposition

Monitoring and log-retention assurance remain OPEN. Record the Vercel-side limitations as confirmed; treat independent monitoring and alerting as UNKNOWN until the account owner supplies evidence. Do not configure a new service or change the Vercel plan during P0 discovery.

**Next single task:** establish whether a separately maintained database backup/export exists and whether a documented, controlled restore procedure has ever been exercised. No backup or restore operation is authorised.

**Parked item:** Vercel deployment rate-limit category, quota counter, scope and reset time remain OPEN — BLOCKED pending the user's/account owner's Vercel reply. Resume only when that reply is available.


## Prisma Postgres backup and restore evidence recheck — 2026-12-05

- [x] Rechecked the Vercel-connected Prisma Postgres store metadata without requesting or displaying decrypted credentials. Store `store_zqfZHm85jaa4LkAB` is active/available, the external resource is ready, and the selected billing plan is Free. The store metadata lists the ContractLens project and the environment-variable names only.
- [x] Current provider metadata reports 15 database operations for 2026-12-05 and no quota exceeded. This is usage metadata, not backup evidence.
- [x] Current official Prisma documentation confirms that the Free plan has no automated backups and no point-in-time recovery. Daily snapshots begin on Starter; PITR is on Pro, Business and Enterprise.
- [x] Rechecked the complete 78-entry repository tree: no backup/export/restore/snapshot script, scheduled workflow or backup artifact path is present.
- [ ] Establish whether a manually created `pg_dump` export is held outside Vercel/GitHub, where it is retained, when it was last verified, and whether a controlled restore rehearsal has succeeded.
- [ ] Establish the backup scope for database records versus any separately stored document bytes; a database dump alone would not include object-store file contents if those are stored elsewhere.

### Evidence boundary

No database connection, SQL query, dump/export, restore, credential read, schema change, plan change or production operation was performed. The available Vercel connector exposes store metadata but not Prisma backup inventory or restore-test history. Manual backup existence, storage location, retention, encryption, access control and restore readiness remain UNKNOWN.

**Disposition:** CL-P0-R09 remains OPEN. Provider-managed recovery absence on the current Free plan is confirmed; independent manual backup and restore evidence is not accessible through the connected account surfaces and requires account-owner evidence. Do not create or restore a backup during this discovery task.

**Next single task:** continue the non-mutating dependency advisory review using the locked versions, while keeping full npm/OSV/Dependabot scanning marked outstanding.

**Parked item:** Vercel deployment rate-limit category, quota counter, scope and reset time remain OPEN — BLOCKED pending the user's/account owner's Vercel reply.


## Locked dependency advisory spot-check — 2026-12-05

### Exact lockfile versions and dependency paths

- [x] Re-read the lockfile from `main`; lockfileVersion 3 contains 783 package entries.
- [x] Confirmed exact direct versions including `next@16.3.6`, `sharp@0.35.4` (optional Next.js dependency), `prisma@7.10.0`, `@prisma/config@7.10.0`, and `@prisma/client@7.10.0`.
- [x] Confirmed `deepmerge-ts@7.1.5` is a dependency of `@prisma/config@7.10.0`, which is in the Prisma CLI dependency path.
- [x] Confirmed `mysql2@3.15.3` is a dependency of `prisma@7.10.0`; the root manifest declares `prisma` as a development dependency. The configured application database adapter remains PostgreSQL.
- [x] Re-read `next.config.ts` and all application pages/API routes. No `use cache`, `use server`, Server Action patterns, `ImageResponse`, `next/image` import or explicit `images.remotePatterns` configuration was found in the inspected files.

### Advisory triage

- [x] Next.js `GHSA-2464-fhr4-w9xw` is Critical and affects Next.js 16.0.0 through 16.4.0 on glibc-based Linux when the Image Optimization API processes SVG files. The lockfile resolves `next@16.3.6` and optional `sharp@0.35.4`; the advisory's workaround requires sharp >=0.35.5, and the patched Next.js release is 16.4.1. Runtime libc and actual image-optimizer reachability/acceptance conditions have not been verified. Treat as a potentially critical exposure requiring prompt owner review, not as a confirmed exploitable finding.
- [x] Next.js `GHSA-673q-mjm6-r5xr` is Critical for App Router applications with Cache Components where a `use cache` function returns multiple typed arrays. No `use cache` directive was found in the inspected application source, so its required feature condition is not evidenced.
- [x] Next.js `GHSA-p3m5-59mp-jv5r` is High for App Router applications with at least one Server Action. No `use server` directive or Server Action pattern was found in the inspected application source, so its required feature condition is not evidenced.
- [x] Next.js `GHSA-cjq9-62q9-8jv4` is a conditional SSRF advisory fixed in 16.3.8; its allow-listed remote URL precondition is not evidenced because no `images.remotePatterns` configuration was found.
- [x] `deepmerge-ts@7.1.5` is below the fixed 8.0.0 version for high-severity `GHSA-ggr8-5vv4-36mx`. The advisory requires crafted recursive object graphs; no application-level direct use or attacker-controlled merge path was established.
- [x] `mysql2@3.15.3` is below the fixed 3.22.0 version for high-severity `GHSA-3f6p-5ww8-9rcr`, and below 3.23.1 for moderate `GHSA-rgwj-5xj2-c3m3`. Both are transitive through the Prisma CLI dependency path; the app is configured for PostgreSQL, and the MySQL-specific server/compression preconditions were not established.

### Assurance boundary and disposition

This is a focused public-advisory spot-check of selected locked packages, not a complete npm audit, OSV scan, SBOM analysis, Dependabot inventory or runtime reachability assessment. No dependency was installed, changed, audited locally, or redeployed. No vulnerability was tested or exploited.

**CL-P0-R10 is raised to HIGH for triage priority** because a critical Next.js advisory overlaps the locked Next.js and sharp versions, while deployment/runtime preconditions remain unknown. The two other October Next.js advisories have feature preconditions not found in the inspected source. Keep all findings conditional until a complete scan and approved compatibility review.

**Next single task:** obtain a supported isolated, non-mutating full dependency scan and review the Next.js image-optimization runtime preconditions. Do not update dependencies or deploy during P0 discovery.

**Parked item:** Vercel deployment rate-limit category, quota counter, scope and reset time remain OPEN — BLOCKED pending the user's/account owner's Vercel reply.


## Dependency scan execution and Next.js image-optimization reassessment — 2026-12-05

### Additional read-only evidence

- [x] Confirmed OSV-Scanner v2.7.1 is the current release surfaced by its official release page, and its official documentation supports npm `package-lock.json` scanning. OSV-Scanner's documented source scan accepts `--lockfile` and can emit JSON; no package installation is needed in the ContractLens project.
- [x] Confirmed the local repository lockfile is available through GitHub, but no isolated command-execution runner or private-repository checkout is available through the connected tools. Therefore a full OSV scan cannot be honestly reported as completed in this session.
- [x] Checked GitHub repository security-alert and SBOM API endpoints through the connected GitHub surface; the connector rejected those endpoint paths as unsupported. This is an access limitation, not a zero-alert result.
- [x] Checked Vercel Security Review findings for the ContractLens project/main branch; the endpoint returned 404. No Vercel Security Review finding inventory was returned. This does not mean there are no findings.
- [x] Reassessed Next.js `GHSA-2464-fhr4-w9xw`: the lockfile has `next@16.3.6` and optional `sharp@0.35.4`, within the advisory's affected versions. However, Vercel's own documentation says Next.js image optimization on Vercel uses Vercel's managed image-optimization pipeline, and Vercel published that it deployed a platform-wide mitigation for the upstream libheif issue. The inspected ContractLens source has no `next/image` imports. These facts reduce evidence of direct project-level exposure; they do not provide deployment-specific confirmation of mitigation coverage.
- [x] Reviewed `GHSA-7qx7-33qx-rqx2`, a later moderate SVG-rejection-bypass advisory whose description is scoped to self-hosted deployments. ContractLens's production deployment is Vercel-managed (deployment type LAMBDAS), not a self-hosted Next.js server. Do not classify this advisory as applicable without new evidence.
- [x] Confirmed Next.js documents `dangerouslyAllowSVG` as false by default. This is a relevant baseline configuration fact, but the SVG-rejection-bypass advisory means this default alone must not be used as proof of protection for self-hosted deployments.

### Corrected risk interpretation

The prior wording that the locked Next.js/sharp pair represented a likely critical production exposure was too strong. The version overlap is real, but Vercel's managed image pipeline and published platform-wide mitigation materially change the exposure assessment. Retain the finding as a potential dependency advisory pending platform-specific confirmation and full lockfile scanning; do not describe it as a confirmed exploitable ContractLens vulnerability.

### Scan and alert inventory status

- [ ] Full OSV-Scanner scan of `package-lock.json`.
- [ ] Full `npm audit --package-lock-only --json` result from a trusted local checkout.
- [ ] GitHub Dependabot alert inventory and vulnerability-alerts-enabled state.
- [ ] Vercel Security Review findings inventory or account-owner confirmation.
- [ ] Runtime/platform confirmation from Vercel for the image-optimization mitigation's coverage.

### Evidence boundary

No dependency installation, package update, npm audit, OSV scan, build, lint, deployment, source modification, workflow creation, repository setting change or security test was performed. The scanner and alert endpoints were not available through the connected read-only interfaces. Do not claim that the full dependency posture is clean or that there are zero alerts.

**Next single task:** run the two read-only lockfile audits from the user's trusted local ContractLens checkout and share their outputs. No changes to the project are needed.

**Parked item:** Vercel deployment rate-limit category, quota counter, scope and reset time remain OPEN — BLOCKED pending the user's/account owner's Vercel reply.


### Exact local scan hand-off — read-only, 2026-12-05

The connected repository/Vercel interfaces cannot execute OSV Scanner or npm audit against the private repository lockfile. The next evidence-producing action requires the user to run the following in the trusted local checkout at `D:\2026 projects\ContractLens-Current`:

1. Install the standalone OSV Scanner CLI using the official Windows package-manager command: `winget install --id Google.OSVScanner -e`.
2. From the repository root, run `osv-scanner scan --format json -L .\package-lock.json` and save stdout to a report in `$env:TEMP`.
3. Run `npm audit --package-lock-only --json` from the same root and save stdout to a separate report in `$env:TEMP`.
4. Share the two reports or their complete output for triage. A non-zero scanner exit code can mean vulnerabilities were found; it is not, by itself, a scanner failure.

These commands read the lockfile and query advisory databases; they do not install ContractLens dependencies, edit package manifests/lockfiles, run project scripts, build or deploy. Do not run `npm audit fix`, OSV guided remediation, `npm install`, or package upgrades in this discovery phase.


## Local dependency audit results and source-precondition recheck — 2026-12-06

### User-provided local evidence

- [x] User ran `npm audit --package-lock-only --json` from `D:\\2026 projects\\ContractLens-Current` using Node 22.17.0 and npm 10.9.2.
- [x] The command exited 1 because npm reported vulnerabilities; this is not, by itself, a scanner execution failure.
- [x] The report at `%TEMP%\\contractlens-npm-audit.json` reported 19 findings: 2 critical, 9 high and 8 moderate.
- [x] The audit's Prisma aggregate entry is High, marked direct, with `via: @prisma/config, mysql2`; fixAvailable is true.
- [x] `npm explain deepmerge-ts` confirms `deepmerge-ts@7.1.5` is transitive through `@prisma/config@7.10.0`, under the Prisma CLI development dependency path.
- [x] `npm explain mysql2` confirms `mysql2@3.15.3` is transitive through `prisma@7.10.0`, also in the Prisma CLI development dependency path.
- [x] The local package tree reports `next@16.3.6`, `prisma@7.10.0`, `sharp@0.35.4`, `mysql2@3.15.3`, and `minimatch@3.1.5` / `10.2.6`.
- [x] User's local source search found no `use cache`, `cacheComponents`, `experimental.useCache`, `unstable_cache`, `draftMode`, `next/image` or `ImageResponse` matches in `app` and `src`.
- [x] User's local `next.config.ts` does not configure image options; it lists `pdf-parse`, `pdfjs-dist`, and `@napi-rs/canvas` as server external packages.

### Critical scope qualification

The audit was run against the **modified local working-tree lockfile**, not a verified byte-for-byte copy of the authoritative GitHub `main` lockfile at `9d1e4a5ff300920fcd28cf28b838cab795c88c8f`. The local checkout has pre-existing modified manifests, lockfile and generated Prisma files. The local audit counts and package versions must therefore be treated as local-working-copy evidence only. They must not be represented as the authoritative committed-main or production dependency inventory.

The local manifest was previously observed to remove SQLite adapter/dependency declarations that remain in the committed GitHub manifest. The full local lockfile diff/hash against GitHub `main` remains unverified. Do not overwrite, reset, clean, stage or otherwise alter these local changes.

### Updated disposition

- The Prisma audit aggregate is explained by vulnerable transitive dependencies in the Prisma CLI tree; it does not establish use of MySQL by the ContractLens application. The configured application datasource/runtime adapter is PostgreSQL.
- The absence of the searched Next.js feature patterns narrows some advisory preconditions but does not establish that the built-in image optimizer is unreachable or that Vercel's runtime mitigation covers every affected path.
- The local report is a useful completed audit of that local lockfile, but it does not close the authoritative dependency review.
- CL-P0-R10 remains OPEN. Keep the authoritative risk rating provisional pending reconciliation and an audit of the exact committed `main` lockfile. Do not update dependencies during P0 discovery.

### Next single task

Reconcile the local modified `package-lock.json` against the exact GitHub `main` lockfile without modifying the local checkout, then obtain a non-mutating audit of the authoritative lockfile. Continue to keep the local 19-finding report separate from committed-main evidence. OSV scan and GitHub Dependabot/code-scanning inventory remain outstanding.

**Parked item:** Vercel deployment rate-limit category, quota counter, scope and reset time remain OPEN — BLOCKED pending the user's/account owner's Vercel reply.


## Authoritative lockfile reconciliation — 2026-12-06

### User-provided comparison evidence

- [x] Downloaded reference `package.json` and `package-lock.json` from authoritative GitHub `main` commit `9d1e4a5ff300920fcd28cf28b838cab795c88c8f` into the Windows temporary directory `%TEMP%\\contractlens-main-reference`.
- [x] SHA-256 of local `package.json`: `E369747D14389C94B7991B5C9FB4894FDFDA0B888E9591EAF5BBD9BF3B7EC393`; reference manifest: `3C749DEFD9E4F38347A91C689298AD532416210B7BAD2B802A0DE76F0BF00A70`.
- [x] SHA-256 of local `package-lock.json`: `3CDBFEAA48CD6C118AB311F21DECE996DBCCBA6E3C64A7CEFE65953040843F0D`; reference lockfile: `9F4674C4D83FE43611AC6E851F193366DFED527764FAFB4D5A83915A0FC5D0FD`.
- [x] `git diff --no-index --stat` reports local lockfile relative to the reference as 419 changed lines: 9 additions and 410 deletions.
- [x] Manifest comparison reports 3 deletions in the local manifest relative to the reference.

### Interpretation

The local manifest and lockfile are conclusively not byte-identical to the authoritative main-commit files. The lockfile difference is substantial, not a line-ending-only difference. The previous local npm audit (19 findings) cannot be used as the vulnerability count for authoritative GitHub `main` or production.

### Next single task

Run `npm audit --package-lock-only --json` from the temporary reference directory containing the exact manifest and lockfile from the recorded main commit. Save the report separately and share the severity summary and package/advisory details. This is a non-mutating audit of the authoritative committed dependency baseline; do not run install or fix commands. Then compare the authoritative results with the local audit and keep both evidence sets distinct.

**Scope protection:** the local checkout remains untouched; do not reset, clean, stage, overwrite or update its modified files. No package changes, build, deployment or production operation was performed.


## Authoritative main-lockfile npm audit completed — 2026-12-06

### Confirmed result

- [x] User ran `npm audit --package-lock-only --json` from `%TEMP%\\contractlens-main-reference`, which contains `package.json` and `package-lock.json` downloaded from authoritative `main` commit `9d1e4a5ff300920fcd28cf28b838cab795c88c8f`.
- [x] npm audit exited 1 because vulnerabilities were reported.
- [x] Authoritative main lockfile summary: 2 Critical, 9 High, 8 Moderate; 19 total.
- [x] Findings by package reported: `next` (Critical, direct), `cross-spawn` (Critical), `@prisma/config` (High), `deepmerge-ts` (High), `effect` (High), `mysql2` (High), `prisma` (High, direct aggregate), `sharp` (High), `source-map-js` (High), `ws` (High), `zod` (High), `fast-uri` (Moderate), five `@typescript-eslint/*` packages (Moderate), `minimatch` (Moderate), and `typescript-eslint` (Moderate).
- [x] npm reports a fix available for each listed package; for Next.js the displayed suggested fix is `16.5.0`. This is audit metadata, not approval to upgrade or proof that a blanket fix is safe.

### Important package aggregation

The `prisma` aggregate is High and marked direct, but the actual child findings include `@prisma/config`, `deepmerge-ts` and `mysql2`. Treat the package aggregate and its child packages as one dependency tree when assessing unique vulnerabilities; do not add the aggregate row as an extra independent advisory. The application's PostgreSQL runtime datasource/adapter remains distinct from MySQL2 in the Prisma CLI dependency tree.

### Risk disposition

The authoritative main lockfile is now confirmed to contain the same overall npm severity totals as the modified local lockfile, but the package-level inventory is now grounded in the main-commit reference report. CL-P0-R10 remains OPEN pending advisory-by-advisory precondition/applicability analysis, OSV cross-check, and security-alert inventory. The 2 Critical count is a dependency audit severity count, not proof of two exploitable vulnerabilities in the deployed app. No dependencies were installed or updated, and no source, build, deployment or production changes were made.

### Next single task

Extract full `via` advisory metadata for the Critical and High package findings from `contractlens-main-npm-audit.json`, then classify runtime versus development/build-only paths and code/deployment preconditions. Preserve the authoritative report and do not run remediation.


### Additional authoritative advisory metadata received — Prisma dependency tree (2026-12-06)

- [x] `deepmerge-ts`: GHSA-ggr8-5vv4-36mx, recursive object-graph merge stack exhaustion, High, affected <8.0.0; npm reports effect on `@prisma/config`.
- [x] `effect`: GHSA-7589-6fvf-x4pw, ReDoS in `Schema.TemplateLiteral` compiled regex, High, affected <=3.22.0; npm reports effect on `@prisma/config`.
- [x] `mysql2`: GHSA-3f6p-5ww8-9rcr, authentication plugin downgrade / plaintext credential exposure, High, affected <3.22.0; and GHSA-rgwj-5xj2-c3m3, compressed-protocol decompression-bomb DoS, Moderate, affected <=3.23.0. npm reports effect on `prisma`.
- [x] `prisma`: no direct advisory object in `via`; npm's High direct-package row is an aggregate of `@prisma/config` and `mysql2`. Do not count it as a separate Prisma-specific advisory.
- [x] Dependency context previously confirmed by `npm explain`: `prisma@7.10.0` is a root devDependency; `mysql2@3.15.3` is nested under Prisma. This supports classifying these paths as development/CLI tooling unless further evidence shows production installation or execution.

The remaining Critical findings `next` and `cross-spawn`, plus the `@prisma/config` aggregate detail, have not yet been provided in the extracted output. CL-P0-R10 remains OPEN.


## Authoritative dependency advisory triage hand-off — 2026-12-06

### Completed evidence

- [x] Confirmed the authoritative application baseline is GitHub `main` commit `9d1e4a5ff300920fcd28cf28b838cab795c88c8f`; the reference manifest and lockfile were audited separately from the modified local checkout.
- [x] Completed `npm audit --package-lock-only --json` against the exact reference manifest and lockfile in `%TEMP%\\contractlens-main-reference`. npm reported 2 Critical, 9 High and 8 Moderate package-level findings (19 total); exit code 1 reflects reported findings.
- [x] Preserved the local modified-lockfile audit as a separate evidence set. Its matching severity totals do not make its package inventory authoritative for GitHub `main` or production.
- [x] Established that the High Prisma aggregate is not an additional independent Prisma advisory: its child findings include `@prisma/config`, `deepmerge-ts` and `mysql2`. The inspected Prisma CLI dependency path is development tooling; the application's configured database runtime remains PostgreSQL.
- [x] Completed preliminary metadata and ancestry review for `deepmerge-ts`, `effect` and `mysql2`; their presence through the Prisma CLI dependency path does not establish application runtime use.

### Revised next single task

Complete advisory-by-advisory applicability triage of the **authoritative GitHub `main` lockfile** findings. Extract and assess the full Critical and High advisory metadata, including `next`, `cross-spawn`, `sharp`, `source-map-js`, `ws` and remaining High findings. For each advisory, record:

- exact locked version and affected/fixed version range;
- dependency ancestry and production versus development/build/optional classification;
- required code, runtime, platform and deployment preconditions;
- evidence that a precondition is present, absent from inspected scope, or still unknown;
- disposition as confirmed applicable, conditional, not demonstrated, or unresolved.

Do not count npm's package-level aggregate rows as additional unique advisories. Do not equate severity totals with confirmed exploitability.

### Still outstanding

- [ ] Full OSV-Scanner cross-check of the authoritative lockfile.
- [ ] GitHub Dependabot and code-scanning alert inventory, including whether vulnerability alerts are enabled.
- [ ] Vercel Security Review findings inventory or account-owner confirmation.
- [ ] Deployment-specific confirmation of the Next.js image-optimization mitigation coverage, if available from Vercel.
- [ ] Isolated clean-checkout lint/build and test-execution evidence.
- [ ] Independent monitoring/retention evidence and manual database backup/restore evidence.

### Scope protection

The modified local checkout remains untouched. Do not reset, clean, stage, overwrite or update its files. Do not install or update packages, edit manifests or lockfiles, run remediation, change application source, access database contents, change environment values, build, deploy, or alter Vercel/GitHub settings during this discovery task.

**Status:** CL-P0 / P0.1 remains IN PROGRESS. CL-P0-R10 remains OPEN pending advisory applicability triage, OSV cross-check and authorised security-alert inventory. The npm audit's 2 Critical, 9 High and 8 Moderate totals are dependency audit results, not proof of 19 exploitable production vulnerabilities.


## Authoritative npm and OSV lockfile reconciliation — 2026-12-06

### OSV scan evidence

- [x] Executed OSV-Scanner **2.7.1** (osv-scalibr **0.5.3**) against the isolated reference `package-lock.json` downloaded from authoritative GitHub `main` commit `9d1e4a5ff300920fcd28cf28b838cab795c88c8f`.
- [x] The scanner reported that it scanned the reference lockfile and found **773 packages**. The JSON report was generated and parsed successfully; the scanner exited **1** because findings were reported.
- [x] The reference lockfile SHA-256 was identical before and after scanning: `9F4674C4D83FE43611AC6E851F193366DFED527764FAFB4D5A83915A0FC5D0FD`.
- [x] OSV JSON contains **33 package-advisory records**, **33 unique GHSA IDs**, across **11 packages**.
- [x] The standalone scanner installation did not install or change ContractLens project dependencies.

### npm / OSV reconciliation

- [x] The authoritative npm audit output contains **31 distinct GHSA advisory records** across the same 11 affected packages. Its package-level severity summary remains 2 Critical, 9 High and 8 Moderate (19 npm package-level finding entries); those counts are not directly comparable to OSV's advisory-record count.
- [x] **31 GHSA IDs are common** to the two reports. No npm-only advisory ID was identified in the supplied output.
- [x] OSV reports two additional cross-spawn advisories not present in the npm output:
  - `GHSA-ghv9-86vm-4v8m` / `CVE-2026-137199` — Windows command injection when spawning batch files.
  - `GHSA-m6qr-m48x-3xhh` / `CVE-2026-137198` — Windows argument injection involving backslashes before a double quote.
- [x] The cross-spawn advisory `GHSA-w3gc-668g-rf8f` is present in both reports. Do not count npm's package-level aggregate rows (including Prisma) as additional unique advisories.
- [x] Retained the npm JSON report and OSV JSON report as separate evidence files in the user's Windows temporary directory; no report was committed to the repository.

### Preliminary applicability boundary

- The locked `cross-spawn@7.0.6` is present through development-tooling ancestry (including ESLint and the Prisma development/CLI tree), not established as a production application runtime dependency.
- The user's development environment is Windows, so the operating-system condition is relevant to developer tooling. The advisories require specific Windows command/batch-file invocation conditions; no application-controlled untrusted-input path to those conditions has been demonstrated by the inspected application source.
- These two additional records therefore require explicit dependency-path and invocation-precondition review. Their presence in the lockfile is not proof of exploitable application behavior.
- Advisory metadata surfaced for GHSA-ghv9 identifies the affected 7.x range as `>=7.0.0 <7.1.0`, fixed in `7.1.0`. GHSA-m6qr metadata surfaced as `>=7.0.4 <7.1.0`, fixed in `7.1.0`; verify this against the canonical advisory record during the next task. The shared cross-spawn advisory GHSA-w3gc has npm's reported range `>=7.0.0 <7.1.1`, so do not infer a single safe remediation version from the two additional records alone.
- No dependency update or remediation is authorised by this scan or tracker entry.

### Revised next single task

**CL-P0-R10-B — Complete applicability review of the two OSV-only cross-spawn advisories.** Verify canonical advisory affected/fixed-version metadata, trace the locked package's development-tooling invocation paths, and determine whether untrusted input can reach the Windows command/batch-file conditions. Record the evidence and disposition; do not remediate.

### Outstanding P0 security and assurance evidence

- [ ] GitHub Dependabot/code-scanning alert inventory and vulnerability-alerts-enabled state.
- [ ] Vercel Security Review findings inventory or account-owner confirmation.
- [ ] Deployment-specific confirmation of Next.js image-optimization mitigation coverage, if available.
- [ ] Isolated clean-checkout lint/build and test-execution evidence.
- [ ] Independent monitoring/retention evidence and manual database backup/restore evidence.

**Status:** CL-P0 / P0.1 remains IN PROGRESS. CL-P0-R10 remains OPEN — HIGH triage priority. The OSV cross-check, npm/OSV identity reconciliation and CL-P0-R10-B cross-spawn applicability review are complete; broader dependency-risk disposition and security-alert inventories remain open. Scanner findings are dependency/advisory evidence, not proof of 33 exploitable production vulnerabilities.

**Scope protection:** the modified local checkout remains untouched. No ContractLens dependencies, manifests, lockfiles, application source, configuration, database, environment values, deployment or repository security settings were changed. The only repository change in this update is this Progress Tracker file.


## Cross-spawn advisory applicability review — 2026-12-06

### Completed review — CL-P0-R10-B

- [x] Reviewed the two OSV-only advisories affecting the authoritative lockfile's `cross-spawn@7.0.6`: `GHSA-ghv9-86vm-4v8m` and `GHSA-m6qr-m48x-3xhh`.
- [x] Canonical metadata review recorded the affected ranges as `>=7.0.0 <7.1.0` and `>=7.0.4 <7.1.0` respectively, with `7.1.0` as the fixed version for these two advisories. Both affect the locked `7.0.6`.
- [x] Traced dependency ancestry through ESLint and the Prisma development/CLI tooling tree. The reviewed paths are development-tooling dependencies; production application runtime use was not established.
- [x] Confirmed a Windows developer-tooling invocation path in ESLint 9.39.5's `--inspect-config` CLI path, which invokes `cross-spawn`. The normal declared `lint` script invokes `eslint` without that option.
- [x] No application-controlled untrusted-input path into the identified command/batch-file conditions was demonstrated in the inspected application source. Prisma's ordinary command path reaching the vulnerable invocation conditions was not established.

### Applicability disposition

The locked version is affected by both advisory ranges, and the Windows platform condition is relevant to the user's development environment. A conditional Windows developer-tooling invocation path is evidenced; exploitation through untrusted input is **not demonstrated**. Production application exploitability is **not established**. These findings must not be described as confirmed exploitable production vulnerabilities.

The shared npm/OSV advisory `GHSA-w3gc-668g-rf8f` also affects the locked version and has an affected range reported by npm as `>=7.0.0 <7.1.1`. Therefore, the `7.1.0` fix metadata for the two OSV-only advisories is not, by itself, a complete cross-spawn remediation target. No upgrade or remediation is authorised.

### Verification limits and remaining risk

- This was a read-only source/dependency applicability review, not a penetration test or proof that every developer invocation is safe.
- No ContractLens source, manifest, lockfile, configuration, database, environment, repository security setting or deployment was changed.
- CL-P0-R10 remains **OPEN**. Its overall priority remains **HIGH triage priority** pending the wider dependency disposition and security-alert inventories; package audit severity totals do not establish production exploitability.

### Revised next single task

**CL-P0-R10-C — Obtain the GitHub Dependabot and code-scanning alert inventories and verify whether vulnerability alerts are enabled.** If the connected GitHub security surface does not expose the required inventory, record the precise limitation and keep the state UNKNOWN; do not infer zero alerts or change repository settings.

**Scope protection:** continue read-only discovery. Do not upgrade dependencies, run remediation, modify application source, change repository security settings, access production data, change environment values, build or deploy.


## GitHub security-alert inventory access check — 2026-12-06

### CL-P0-R10-C — attempted, evidence unavailable through connected GitHub surface

- [x] Confirmed repository identity: `Pedurabo/ContractLens`; repository is public and the connected repository metadata reports admin permission.
- [x] Attempted read-only retrieval of the repository Dependabot alerts endpoint, code-scanning alerts endpoint and vulnerability-alerts endpoint.
- [x] All three requests were rejected by the connected GitHub fetch surface as unsupported URLs before a GitHub alert payload was returned.
- [x] Confirmed the connected GitHub tool catalog exposes no dedicated Dependabot-alert, code-scanning-alert or vulnerability-alerts-enabled operation.
- [ ] Dependabot alert inventory: **UNKNOWN** — no alert list/count retrieved.
- [ ] Code-scanning alert inventory: **UNKNOWN** — no alert list/count retrieved.
- [ ] Vulnerability-alerts-enabled state: **UNKNOWN** — repository metadata response does not expose this setting.

### Interpretation and scope

The connector's endpoint rejection is a tooling limitation, not a GitHub response indicating that there are zero alerts, and not evidence that vulnerability alerts are disabled. The repository's reported admin permission does not change the connected tool's endpoint allowlist. No security settings were changed, and no alerts were dismissed, closed or modified.

### Revised next single task

**CL-P0-R10-C1 — Obtain native GitHub UI evidence** from the repository Security tab and Settings → Advanced Security for Dependabot alerts, code-scanning alerts and the vulnerability-alerts-enabled state. Capture the observation date and counts/status, preserving UNKNOWN for any surface that remains unavailable. Do not change settings or remediate.

**Scope protection:** no application source, dependency manifests, lockfiles, configuration, database, environment values, GitHub security settings or deployment were changed. This tracker is the only repository file changed by this documentation update.


## Native GitHub Security overview — 2026-12-06

### CL-P0-R10-C1 — overview evidence received

Evidence source: user-provided text copied from the native `https://github.com/Pedurabo/ContractLens/security` page. This is an observation of the overview only; it is not an API export and does not expose individual alert records.

| GitHub Security overview control | Observed state |
|---|---|
| Security policy | **Disabled** |
| Security advisories | **Enabled** |
| Private vulnerability reporting | **Disabled** |
| Dependabot alerts | **Disabled** |
| Code scanning alerts | **Needs setup** |
| Secret scanning alerts | **Enabled** |

- [x] Dependabot alert feature state recorded as **DISABLED** from the Security overview.
- [x] Code-scanning feature state recorded as **NEEDS SETUP** from the Security overview.
- [x] Secret-scanning alert state recorded as **ENABLED**.
- [ ] Dependabot alert records/count: **UNKNOWN**; the supplied overview text did not include an alert list/count, and the feature is shown disabled.
- [ ] Code-scanning alert records/count: **UNKNOWN**; the supplied overview text did not include an alert list/count, and code scanning needs setup.
- [ ] Settings → Advanced Security detail: **NOT PROVIDED**; no independent settings-page confirmation was available in the supplied evidence.

### Interpretation

The overview provides affirmative evidence that Dependabot alerts are disabled and code scanning is not set up. This is not evidence that the repository has no vulnerable dependencies; the independent npm/OSV lockfile audit remains relevant. Secret-scanning alerts are shown enabled, but no detected-secret inventory was supplied. Security advisories are enabled; that control is distinct from Dependabot alerts and private vulnerability reporting. Security policy and private vulnerability reporting are shown disabled.

No setting was changed. No workflow was added. No alerts were dismissed or modified.

### Revised next single task

**CL-P0-R10-C2 — Read-only review of existing repository CI/security automation and preparation of a bounded recommendation** for enabling Dependabot alerts and establishing code scanning. Document the exact proposed settings/workflow changes, prerequisites, expected alert coverage and verification steps. Do not enable settings, add workflows, or remediate until separately authorised.

**Scope protection:** no ContractLens source, dependency manifest, lockfile, configuration, database, environment, GitHub security setting or deployment was changed. This tracker is the only repository file changed by this documentation update.


## Repository CI and security automation review — 2026-12-06

### CL-P0-R10-C2 — read-only inspection completed

**Authoritative application baseline:** `main` at `9d1e4a5ff300920fcd28cf28b838cab795c88c8f`. The enterprise planning branch was also inspected to ensure planning changes did not introduce or obscure automation.

#### Repository evidence

- [x] Read the repository README, `AGENTS.md`, package manifest, current Progress Tracker, Master Roadmap and P0 Risk Register before recording this review. `WORKING_RULES.md` is not present at the repository root (previous read returned 404); `AGENTS.md` contains Next.js-specific code-authoring guidance, not security workflow policy.
- [x] Inspected the complete recursive Git tree for `main` and the planning branch. Neither contains a `.github/` directory, Actions workflow YAML, `dependabot.yml`, CodeQL workflow/configuration or other repository-managed scanner configuration.
- [x] Queried the GitHub Actions workflow-runs collection: `total_count: 0`. No GitHub Actions workflow runs were returned.
- [x] The authoritative `main` branch metadata reports `protected: false` and protection `enabled: false`; required status checks are not configured through branch protection on the inspected branch.
- [x] The authoritative commit has external Cloudflare check-runs and Vercel status contexts. These are deployment-provider integration signals, not Dependabot or CodeQL analysis. The Cloudflare check-runs returned for the inspected commit were completed with failure; they do not establish security scanning coverage.
- [x] The package manifest declares `build` as `prisma generate && next build` and `lint` as `eslint`. It has no test script. This is a manifest observation only; no build, lint, test, workflow or deployment was run during this task.
- [ ] GitHub Actions enablement state: **UNKNOWN**. Zero workflow files/runs does not prove Actions is disabled; the native Actions settings were not supplied.
- [ ] Dependency graph enablement state: **UNKNOWN**. The Security overview supplied earlier shows Dependabot alerts disabled, but does not show the dependency graph toggle.

#### Bounded security automation recommendation

1. **Dependency graph + Dependabot alerts (first priority):** in repository Settings → Advanced Security, verify that the dependency graph is enabled; enable it if it is not. Then enable Dependabot alerts. GitHub documents that the dependency graph is a prerequisite for Dependabot alerts and that enabling security analysis performs read-only analysis. After activation, capture the initial alert count/list and reconcile it with the already completed npm/OSV audit. Enabling alerts is separate from enabling Dependabot security updates or version-update pull requests; do not enable automatic update PRs as part of this task.
2. **Code scanning (second priority):** verify GitHub Actions is enabled and that the repository remains public/eligible. Prefer GitHub CodeQL **default setup** for the JavaScript/TypeScript codebase, because GitHub recommends default setup and automatically selects languages, query suites and scan triggers. Review the proposed configuration before enabling it. Advanced setup and a committed `.github/workflows/codeql.yml` should be considered only if default setup cannot meet a documented requirement. Do not add a workflow speculatively.
3. **Branch protection follow-up:** after scans run successfully and their checks are stable, consider a separately reviewed branch ruleset requiring appropriate code-scanning and CI checks before merging. The inspected `main` branch currently reports no branch protection. Do not make a ruleset change during this discovery task.
4. **Triage discipline:** do not auto-dismiss findings. Capture alert identifiers, affected file/package, severity, fixed-version guidance and status; reconcile duplicate/root-cause advisories with the npm/OSV findings. No dependency upgrades are implied by enabling alerts.

#### Decision and prerequisites

GitHub's current documentation says Dependabot alerts require the dependency graph, while CodeQL default setup requires GitHub Actions to be enabled and a public repository (or an eligible paid private-repository plan). The Security overview indicates this repository is public, but Actions and dependency-graph enablement still need confirmation in Settings → Advanced Security / Actions. Official guidance: [Dependabot alerts configuration](https://docs.github.com/en/code-security/how-tos/secure-your-supply-chain/secure-your-dependencies/configure-dependabot-alerts), [repository security settings](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/enabling-features-for-your-repository/managing-security-and-analysis-settings-for-your-repository), and [CodeQL default setup](https://docs.github.com/en/code-security/how-tos/find-and-fix-code-vulnerabilities/configure-code-scanning/configure-code-scanning).

**Disposition:** CL-P0-R10-C2 is complete as a read-only review and recommendation. No repository settings were enabled or disabled, no workflow was created or edited, no source/dependency/configuration files were changed, and no build/test/deployment was initiated.

### Revised next single task

**CL-P0-R10-D — Obtain the Vercel Security Review findings inventory or account-owner confirmation.** Record the review date, finding IDs, severities, statuses and any unavailable surfaces. Keep inaccessible findings UNKNOWN; do not change deployment settings or remediate.

**Scope protection:** this update changes only the Progress Tracker on the enterprise planning branch. The local modified checkout and authoritative `main` source remain untouched.


## Vercel Security Review inventory access check — 2026-12-06

### CL-P0-R10-D — read-only account inventory attempt

**Account/project identity evidence**
- [x] Vercel team discovery returned team **Perdurabo**, slug `perdurabo`, ID `team_V2qTrbT9kweDOna4jb3bhvTG`.
- [x] Project discovery returned **contract-lens**, ID `prj_2nvA9tgJKLxMeiEbCMCATbmbXIUQ`, under that team.
- [x] Project metadata read succeeded and confirmed the project record. The returned project metadata did not include a Security Review findings inventory or a security-review enablement/status field.

**Security Review findings API attempts**
- [x] Queried the Vercel Security Review findings inventory for the ContractLens Git repository at team scope.
- [x] Queried the findings inventory for the identified ContractLens Vercel project.
- [x] Queried both open and closed statuses; all requests returned Vercel API HTTP **404** for operation `list_security_findings`.
- [x] The tool's documented CLI fallback points to the same Security Review findings endpoint; no separate authenticated native dashboard/browser evidence was available in this session.
- [ ] Open finding count/list: **UNKNOWN**.
- [ ] Closed finding count/list: **UNKNOWN**.
- [ ] Security Review availability/enablement for this team/project: **UNKNOWN**.
- [ ] Account-owner confirmation: **NOT RECEIVED**.

**Interpretation and scope**
The HTTP 404 responses are an access/resource/feature availability limitation for the connected findings endpoint. They are **not** evidence of zero findings, no vulnerabilities, or a disabled Security Review feature. Project metadata being readable does not establish Security Review inventory access. No finding was dismissed, closed, changed or remediated.

**Disposition:** CL-P0-R10-D is **BLOCKED — native dashboard evidence or account-owner confirmation required**. Keep all finding counts and statuses UNKNOWN until that evidence is available.

### Next single task — CL-P0-R10-D1

Obtain a read-only screenshot or copied text from the native Vercel Security Review page for the **contract-lens** project/team, showing any findings, severities and statuses, or an explicit empty-state/unavailable message. If the page cannot be accessed, obtain account-owner confirmation of Security Review availability and findings status. Do not change deployment settings or remediate.

**Scope protection:** no Vercel settings, firewall configuration, deployment, project configuration, source, dependencies, database or environment were changed. This Progress Tracker is the only repository file changed by this documentation update.


### CL-P0-R10-D1 — access-path clarification — 2026-12-06

A second read-only attempt was made using the Vercel Security Review findings operation with (a) team-only scope, (b) repository scope `Pedurabo/ContractLens`, and (c) the identified `contract-lens` project ID. All three returned HTTP **404** from operation `list_security_findings`. The response's documented CLI fallback uses the same findings endpoint, so invoking that fallback would not provide an independent retrieval path.

Official Vercel documentation reviewed:
- Security Review is a public-beta Vercel Agent capability for Pro and Enterprise teams and must be enabled in Vercel Agent Settings; it can be scoped to all projects or selected projects. See [Vercel Security Review announcement](https://vercel.com/blog/vercel-security-review).
- Findings are listed in the Security dashboard's Vulnerability view and can also be listed with `vercel security vulnerabilities`. See [Vercel Security CLI documentation](https://vercel.com/docs/cli/security).
- The unified security dashboard surfaces issues requiring action, including dependency and deployment-protection issues. See [Unified security actions dashboard](https://vercel.com/changelog/unified-security-actions-dashboard).

These public documents explain the product's availability and the intended access path; they do **not** reveal this team's feature enablement state or ContractLens findings. No Agent Settings or dashboard access tool is exposed in the connected Vercel tool set. The repeated 404 is not proof that Security Review is disabled or that there are zero findings.

**Current evidence state remains unchanged:** open findings UNKNOWN; closed findings UNKNOWN; severity distribution UNKNOWN; Security Review enablement UNKNOWN. Native Vercel dashboard evidence or account-owner confirmation remains necessary.

**Next task remains CL-P0-R10-D1:** obtain the native Vercel Security dashboard's Vulnerability view for the Perdurabo team / ContractLens project, or account-owner confirmation of whether Security Review is enabled and whether any findings exist. No settings, policies, deployments or findings were changed.


## Vercel Security Dashboard overview evidence — 2026-12-06

### CL-P0-R10-D1 — native dashboard overview received

**Evidence source:** user-provided copied text from the authenticated Vercel Security Dashboard for team `perdurabo`. The supplied content is the dashboard Overview, not the Vulnerabilities or Scans detail view.

#### Observed account/team security posture

- [x] Dashboard headline: **1 high priority issue remaining**.
- [x] Account and Authentication: the dashboard surfaces **Protect your account with 2FA** as High and explicitly reports **1 team member without 2FA** as High. The dashboard text does not identify the member in the evidence retained here.
- [x] Owner count is balanced.
- [x] All PATs have expirations.
- [x] All eligible projects use OIDC.
- [x] All projects have Git fork deploy prevention.
- [x] All projects have preview deployment protection.
- [x] All environment variables are marked Sensitive.
- [x] All environment variables were updated within 90 days.
- [x] No environment variables are exposed via a web application framework.
- [x] Dashboard recommendation: review the entire codebase for vulnerabilities using Vercel deepsec, described in the dashboard as an open-source scanner that runs in the user's own infrastructure.

#### What this evidence does and does not establish

This is account/team-level Security Dashboard posture evidence. It establishes that the dashboard currently flags a high-priority 2FA protection gap and reports one team member without 2FA. The other listed controls are represented as satisfied by the dashboard for the scope described there.

The supplied Overview does **not** show:
- a ContractLens-specific vulnerability finding count or list;
- any scan execution result or scan coverage;
- Security Review Agent Settings enablement state;
- open/closed Security Review finding identifiers, severities or statuses;
- the detailed Issues, Scans or Vulnerabilities page contents.

The dashboard's recommendation to run deepsec is a recommendation only; it is not evidence that a scan has been run. Do not interpret the single high-priority dashboard issue as a vulnerability count or as the number of Security Review findings.

**Evidence disposition:** CL-P0-R10-D1 is complete for the Overview page only. Account/team 2FA gap is recorded as a high-priority posture issue. ContractLens vulnerability/scan inventory and Security Review findings remain **UNKNOWN** pending the corresponding detail views. No 2FA setting, security setting, project setting, deployment or finding was changed.

### Next single task — CL-P0-R10-D2

Obtain the native Vercel Security → **Vulnerabilities** and **Scans** views for the Perdurabo team / ContractLens project. Capture any finding/scan counts, identifiers, severity, status, timestamps and scope, or an explicit empty/unavailable state. Keep the Security Review findings inventory UNKNOWN unless the detail page or Agent Settings directly establishes it. Do not change settings, launch scans, dismiss findings or remediate.

**Scope protection:** only this Progress Tracker update is being made on the enterprise planning branch. No local checkout, application source, dependency, Vercel configuration, account security control, deployment, database or environment was changed.


## Vercel Security → Vulnerabilities page evidence — 2026-12-06

### CL-P0-R10-D2-A — Vulnerabilities page inspected from user-provided content

**Evidence source:** user-provided copied text from the authenticated Vercel project Security → Vulnerabilities page for `contract-lens` under team `perdurabo`.

#### Visible page content

The page is headed **Vulnerabilities** and displays a search field and filter controls labelled Environment, Status and Severity. The copied text includes the values Production, Closed and Critical near those controls; it is not clear from the text alone whether these are active filter selections or filter option labels, so they are not treated as confirmed applied filters.

The page displays a Pro upsell message: **“Find Vulnerabilities Before They Ship with Pro”**, followed by a description of Vercel Security Review and these three vulnerability-like entries:

| Displayed title | Displayed environment | Displayed age |
|---|---|---|
| Hardcoded API key in server config | Production | 2m ago |
| Missing authorization check on chat route | Preview | 2m ago |
| SQL injection in search query | Production | 3d ago |

The page also describes Security Review as reviewing code changes, tracking findings until fixed, reporting in GitHub, and offering suggested fixes through Vercel Agent.

#### Evidence interpretation and limitations

- [x] The authenticated project Vulnerabilities page is reachable and renders the above content.
- [x] The page visibly presents a **Pro** upsell immediately above the vulnerability-like entries. The connected Vercel team/project context previously showed the team plan as **Hobby**. This is consistent with Security Review functionality being plan-gated for this team, but the page text alone does not establish every feature entitlement or Agent Settings state.
- [ ] The three displayed entries cannot yet be treated as verified live ContractLens findings. The page text supplies no finding IDs, commit/PR references, per-entry severity, per-entry status, or detail links. The Pro upsell context means these may be illustrative/locked preview content rather than an accessible findings inventory.
- [ ] Do not treat the words Production, Closed and Critical beside the filter controls as attributes of all three entries. The entries themselves explicitly show two Production and one Preview environment, and no per-entry status/severity.
- [ ] Open/closed finding totals, complete inventory, severity distribution and Security Review enablement remain **UNKNOWN**.
- [ ] No scan was launched; no finding was opened, dismissed, closed, changed or remediated.

**Disposition:** CL-P0-R10-D2-A is complete as a page-access/content observation only. It is not a verified vulnerability inventory. The three titles are preserved as displayed labels for follow-up, not asserted as confirmed defects. Security Review availability/entitlement should be confirmed from plan/Agent Settings or account-owner evidence.

### Next single task — CL-P0-R10-D2-B

Inspect the native Vercel Security → **Scans** page for the Perdurabo team / ContractLens project. Record whether scanning is available, any scan history/status/scope/results, or an explicit Pro/permission/unavailable state. Do not launch scans, change settings, upgrade the plan, dismiss findings or remediate.

**Scope protection:** only this Progress Tracker update is being made on the enterprise planning branch. No local checkout, application source, dependency, Vercel configuration, account security control, deployment, database or environment was changed.


### CL-P0-R10-D2 — Vercel Security Vulnerabilities and Scans page review (2026-12-06)

**Evidence source:** user-provided copied text from the authenticated Vercel Security → Vulnerabilities and Security → Scans pages for the Perdurabo team / ContractLens project.

- Both pages display the promotional heading “Find Vulnerabilities Before They Ship with Pro” and descriptive Security Review marketing text.
- Both pages display the same three entries: “Hardcoded API key in server config” (Production; displayed age 2m), “Missing authorization check on chat route” (Preview; displayed age 2m), and “SQL injection in search query” (Production; displayed age 3d).
- The Vulnerabilities page also shows filter controls labelled Environment: Production, Status: Closed and Severity: Critical. The Scans page shows filter controls labelled Has Vulnerabilities, Status: Running and Severity: Critical. These are filter controls, not evidence that the displayed entries have those states or severities.
- No finding IDs, per-finding severity/status metadata, scan IDs, scan run timestamps, scan completion states, scan scope, or explicit empty-state message are visible in the supplied page text.
- The identical example entries under a “with Pro” promotional heading cannot be treated as confirmed ContractLens findings or scan results. They may be illustrative/locked promotional content; the supplied evidence does not distinguish that from live data.
- Security Review entitlement/enablement and the actual project findings/scan inventory therefore remain UNKNOWN. No scan was launched, no setting was changed, and no finding was dismissed or remediated.

**Disposition:** CL-P0-R10-D2 page inspection is complete, but it did not establish an actual Vercel vulnerability or scan inventory. Next evidence is account-owner confirmation of plan entitlement and whether these entries are live project data or promotional examples. Do not infer zero findings or zero scans.

### CL-P0-R10-D3 — Vercel Security Review plan entitlement and dashboard interpretation (2026-12-06)

**Evidence sources:** authenticated Vercel team metadata returned by the connected Vercel account integration; user-provided Vulnerabilities and Scans page text; Vercel's official Security Review public-beta announcement and current security CLI documentation.

- The connected Vercel account metadata identifies the Perdurabo team (team_V2qTrbT9kweDOna4jb3bhvTG, slug perdurabo) on plan hobby, with the contract-lens project (prj_2nvA9tgJKLxMeiEbCMCATbmbXIUQ) linked to Pedurabo/ContractLens.
- Vercel's official 3 November 2026 public-beta announcement states Security Review is available to Pro and Enterprise teams. The team's verified Hobby plan is therefore not eligible for this public beta under the published eligibility terms.
- Vercel's official documentation says Security Review must be enabled for the team before the vercel security vulnerabilities CLI inventory can be used. No evidence establishes it is enabled for this team; current plan eligibility indicates it is not available under the present plan.
- The Vulnerabilities and Scans page texts both show the same three generic example entries beneath “Find Vulnerabilities Before They Ship with Pro.” No finding references, branch/commit identifiers, detailed records or scan run identifiers were supplied. Given the plan mismatch and promotional heading, these entries are treated as promotional/example content, not verified ContractLens findings or scan results.
- Actual Vercel Security Review findings and scan execution history remain UNKNOWN, not zero. This does not exclude vulnerabilities identified by independent dependency scanners, GitHub alerts or other security controls.
- No account-owner confirmation was received, no plan upgrade or paid purchase was made, no feature was enabled, no scan was launched, and no finding was dismissed or remediated.

**Disposition:** CL-P0-R10-D3 complete based on verified team-plan metadata and Vercel's published beta eligibility. The remaining Vercel Security Review inventory is blocked by the current Hobby-plan entitlement; retain UNKNOWN. Next task is to obtain a supported inventory only if the team later has eligible access or the account owner supplies direct authoritative evidence. No production or application changes were made.

### CL-P0-R10-D4 — Vercel Security Review inventory access disposition (2026-12-06)

- Rechecked the current planning tracker and authoritative team-plan evidence. The Perdurabo Vercel team remains on Hobby; Vercel's published Security Review public-beta eligibility is Pro and Enterprise. The connected GitHub tool surface does not provide Dependabot or code-scanning alert-list endpoints; prior attempts to retrieve those inventories through the available connected API surface were unsupported.
- No authoritative account-owner evidence was supplied that changes the team entitlement or establishes that the generic entries on the Vulnerabilities/Scans pages are live findings.
- **Disposition: BLOCKED.** Vercel Security Review finding and scan inventories remain UNKNOWN, not zero. GitHub Dependabot and code-scanning individual alert inventories also remain UNKNOWN; the supplied GitHub Security overview showed Dependabot alerts DISABLED and code scanning NEEDS SETUP, but did not expose alert records.
- No plan upgrade, paid purchase, feature enablement, scan launch, finding dismissal, remediation, repository setting change or application change was performed.
- Resume D4 only when eligible team access or authoritative account-owner evidence becomes available. Continue independent P0 work in parallel.

### CL-P0-R10-D5 — authoritative lockfile applicability review: fast-uri and minimatch (2026-12-06)

**Evidence source:** package-lock.json from authoritative GitHub main; package-lock dependency graph parsed read-only. Repository source search for direct fast-uri and minimatch usage returned no results.

**fast-uri**
- Locked version: fast-uri@3.1.8.
- Dependency ancestry: fast-uri is a dependency of ajv@8.20.0, nested under @prisma/streams-local@0.1.11, which is a dependency of @prisma/dev@0.24.17, beneath root development dependency prisma@7.10.0. This places the observed path in the Prisma CLI/development toolchain, not an identified application runtime dependency path.
- Four advisories affect the locked 3.1.8 version: GHSA-333x-w4r6-6crp (suffix-reference scheme injection), GHSA-w74x-v6f9-j3xg (percent-encoded scheme spoofing), GHSA-wjr9-j795-jxcr (host canonicalization confusion), and GHSA-xhq7-xmqj-769h (relative-reference path equivalence). The published fixed version for the 3.x line is 3.1.9.
- The relevant advisory preconditions require use of the affected URI parsing/normalization operations and, for some issues, particular non-default options or untrusted relative references. No direct application call site was found in repository search. The exact Prisma CLI execution context and whether any affected operation processes untrusted data are not established.
- The earlier GHSA-hrr3-gc8f-f4qj is fixed in 3.1.8 and is not an affected-version overlap for this lock entry.

**minimatch**
- Locked versions include minimatch@10.2.6 under @typescript-eslint/typescript-estree@8.70.1, and a separate minimatch@3.1.5. The 10.2.6 dependency path is marked development-only in the lockfile; its parent is part of the ESLint/TypeScript-ESLint tooling chain. The 3.1.5 instance is outside the affected ranges of the two advisories below.
- Two advisories affect 10.2.6: GHSA-g3hv-75wg-m249 (glob-parts amplification; fixed in 11.0.1) and GHSA-c859-jr93-m5j4 (escape() pattern semantics; fixed in 11.0.8).
- The first requires attacker-controlled patterns reaching the affected high-optimization processing path. The second requires application use of minimatch.escape() on untrusted input in a security-sensitive matching decision. Repository source search found no direct minimatch call site; the package is present in development tooling. No such application-level precondition was established.
- The two advisories are dependency-level findings, not evidence that ContractLens exposes a production endpoint to attacker-controlled glob patterns.

**Disposition**
- Confirmed vulnerable-version overlap exists in the authoritative lockfile for both packages. Current evidence places the observed dependency paths in development/CLI tooling and does not establish a production application call path or exploit precondition.
- Retain both as dependency-risk items for separately approved dependency maintenance; do not call them confirmed production vulnerabilities or dismiss them as harmless solely because their current paths are development-oriented.
- No dependency, manifest, lockfile, source, build, deployment or environment was changed.

**Primary advisory references**
- https://github.com/advisories/GHSA-333x-w4r6-6crp
- https://github.com/advisories/GHSA-w74x-v6f9-j3xg
- https://github.com/advisories/GHSA-wjr9-j795-jxcr
- https://github.com/advisories/GHSA-xhq7-xmqj-769h
- https://github.com/advisories/GHSA-g3hv-75wg-m249
- https://github.com/advisories/GHSA-c859-jr93-m5j4


### CL-P0-R10-D6 — authoritative lockfile applicability review: deepmerge-ts and effect (2026-12-06)

**Evidence source:** `package-lock.json` from authoritative GitHub `main`; dependency ancestry parsed read-only; repository code search for direct package/API usage returned no matching application call sites.

**deepmerge-ts**
- Locked version: `deepmerge-ts@7.1.5`, affected by GHSA-ggr8-5vv4-36mx / CVE-2026-40345; affected versions are below 8.0.0 and the patched version is 8.0.0.
- Dependency ancestry: `deepmerge-ts` is required by `@prisma/config@7.10.0`, which is required by `prisma@7.10.0). Root `prisma` is a development dependency. The runtime `@prisma/client` and adapter dependency paths do not bring in `@prisma/config` in the authoritative lockfile.
- The advisory concerns uncontrolled recursion when both values passed to merge APIs contain matching self-referential object graphs. Plain JSON input alone does not create the required cyclic object graph.
- No direct application import or merge call site was found. No evidence establishes attacker-controlled cyclic objects entering Prisma CLI/config merge operations or any production request path.

**effect**
- Locked version: `effect@3.20.0`, affected by GHSA-7589-6fvf-x4pw / CVE-2026-121707; affected versions are <=3.22.0 and the patched version is 3.22.1.
- Dependency ancestry is the same Prisma CLI chain: `effect@3.20.0` is required by `@prisma/config@7.10.0`, itself required by root development dependency `prisma@7.10.0`. No separate runtime dependency path from `@prisma/client` or the adapters was found in the lockfile.
- The advisory precondition is use of a `Schema.TemplateLiteral` with two or more ambiguous `Schema.String` spans to decode untrusted input. The vulnerable regular expression can cause excessive matching time on non-matching input.
- Repository code search found no direct `effect` import or `Schema.TemplateLiteral` use. No ContractLens request-handling path meeting the advisory precondition was established. Internal Prisma CLI use of the affected API was not independently inspected and remains an uncertainty.

**Disposition**
- Both packages have confirmed vulnerable-version overlap in the authoritative lockfile. Current dependency ancestry places them under the Prisma CLI/config development toolchain, not the observed application runtime Prisma client/adapter chain.
- The source review did not establish the specific vulnerable API use or attacker-controlled input preconditions in ContractLens. Treat these as dependency/tooling risks requiring controlled maintenance, not confirmed production exploit paths. Do not dismiss them as harmless.
- No dependency, manifest, lockfile, source, build, deployment or environment was changed.

**Primary advisory references**
- https://github.com/advisories/GHSA-ggr8-5vv4-36mx
- https://github.com/advisories/GHSA-7589-6fvf-x4pw

**Next task:** CL-P0-R10-D8 — reconcile the complete npm/OSV advisory set, deduplicate shared root causes and consolidate all package exposure dispositions.


### CL-P0-R10-D7 — production-tree dependency exposure review: sharp, source-map-js and ws (2026-12-06)

**Evidence sources:** authoritative `main` package manifest (`package.json`, blob `91339394e6cdd7a420d423638c5efb83b2fce200`), lockfile (`package-lock.json`, blob `1d4743b5219e5f8facaeeac71249b583fb7e732a`), Next config and relevant app route/page source files from `main`. Read-only inspection only.

**sharp**
- Locked `sharp@0.35.4`, an optional dependency of production dependency `next@16.3.6`. The lockfile also includes platform-specific optional sharp binaries and sharp-libvips packages, including Linux variants.
- GHSA-wq5f-xc86-pv6w affects sharp versions below 0.35.5; patched in 0.35.5. The advisory describes a librsvg memory issue that can lead to possible RCE under specific runtime conditions on glibc-based Linux. Its stated workarounds include blocking SVG decoding or using a PIE Node executable.
- No direct `sharp` import or use was found in the application route/page files inspected. The five App Router page files contain no `next/image` import; `next.config.ts` contains no image-optimizer customization and no explicit SVG-blocking call.
- This reduces evidence of application-triggered use but does not prove the Next/Vercel image-optimization path is unreachable, nor establish the exact production Node binary, libc, image-decoder runtime or platform mitigation coverage for this distinct sharp advisory. Treat as a **production-tree conditional exposure, runtime reachability UNKNOWN**, not a confirmed exploitable RCE and not a clean result.

**source-map-js**
- Locked `source-map-js@1.2.1`. It is required by Next's nested production `postcss@8.5.23` (`next@16.3.6`); separate copies are also present in development-only PostCSS/Tailwind paths.
- GHSA-68fv-2mgg-jv7q affects versions >=1.0.0 and <1.2.2; patched in 1.2.2. The issue is event-loop denial of service when processing indexed source maps with extremely large section offsets.
- The identified production ancestry is Next's PostCSS dependency. Repository route/page source inspection found no direct `source-map-js` import, source-map parsing endpoint or application feature that accepts source-map files. PostCSS/source-map processing appears associated with framework build/CSS processing; whether this package is loaded in the deployed request runtime or exposed to untrusted indexed maps was not established.
- Treat as a **production dependency-tree/build-tooling exposure with request-runtime reachability unproven**. Do not label it an internet-exploitable ContractLens endpoint finding.

**ws**
- Locked `ws@8.21.3`, a production dependency of root production dependency `@google/genai@2.24.0`.
- GHSA-37g9-w4hg-h9qr affects ws 8.x versions below 8.23.0; patched in 8.23.0. The issue allows a malicious WebSocket peer to cause unbounded buffering of automatic Pong responses when the receiving peer stops reading, potentially exhausting process memory.
- Relevant ContractLens server routes use `gemini.models.generateContentStream()` (single- and multi-document chat) and `gemini.models.generateContent()` (comparison and research). No `live.connect()`, direct `WebSocket` construction or application WebSocket server use was found in those routes or the inspected application pages.
- The vulnerable ws code path is therefore not evidenced as used by the current ContractLens request workflows. The SDK's separate Live/WebSocket feature is not evidenced as invoked. This is a **production dependency with no application-level WebSocket attack path established**, not proof that every internal SDK code path is unreachable.

**Consolidated disposition**
- All three packages have confirmed vulnerable-version overlap in the authoritative lockfile and production dependency ancestry (with `sharp` optional under Next).
- `sharp` remains the highest-priority unresolved production-tree item because the advisory includes a conditional RCE outcome and exact Vercel runtime/mitigation coverage is unknown. `source-map-js` currently appears tied to framework CSS/source-map processing, with request-time reachability unproven. `ws` is present through the GenAI SDK, but the app's inspected workflows use HTTP generation methods rather than its Live/WebSocket API.
- These are dependency exposure assessments, not confirmation that any attack has occurred. No dependency changes, overrides, source changes, builds, deployments, runtime tests, image-decoder tests or environment changes were made.
- Previous reviews already cover Next.js, cross-spawn, fast-uri, minimatch, mysql2, deepmerge-ts and effect; zod was previously assessed as a development-tooling path. The next reconciliation must verify the full npm/OSV record set and ensure no package/advisory has been omitted or double-counted.

**Primary advisory references**
- https://github.com/advisories/GHSA-wq5f-xc86-pv6w
- https://github.com/advisories/GHSA-68fv-2mgg-jv7q
- https://github.com/advisories/GHSA-37g9-w4hg-h9qr

**Next task:** CL-P0-R10-D8 — reconcile the complete npm/OSV advisory set, deduplicate shared root causes and consolidate all package exposure dispositions.


### CL-P0-R10-D8 — consolidated npm/OSV dependency-risk record (2026-12-06)

**Authoritative baseline:** GitHub `main` at `9d1e4a5ff300920fcd28cf28b838cab795c88c8f`; `package.json` blob `91339394e6cdd7a420d423638c5efb83b2fce200`; `package-lock.json` blob `1d4743b5219e5f8facaeeac71249b583fb7e732a`. The exact lockfile and manifest were confirmed unchanged during this review.

**Consolidated artifact:** [`docs/product-vision/DEPENDENCY_RISK_RECORD.md`](DEPENDENCY_RISK_RECORD.md). CL-P0-R10 in the risk register was updated from Medium to **High priority for remediation planning**, while its disposition remains **OPEN**.

**Inventory reconciliation**
- npm audit (Node 22.17.0 / npm 10.9.2, `npm audit --package-lock-only --json` against exact main manifest/lockfile): 19 package-level records — 2 Critical, 9 High, 8 Moderate.
- OSV Scanner 2.7.1: 33 package/advisory records across 11 affected package identities and 33 unique GHSA identities.
- Recorded cross-tool comparison: 31 shared GHSA identities, 2 OSV-only (GHSA-ghv9-86vm-4v8m and GHSA-m6qr-m48x-3xhh, both cross-spawn), and no npm-only identities.
- npm's 19 rows include dependency parent/aggregate nodes (`prisma`, `@prisma/config`, `typescript-eslint` and `@typescript-eslint/*` rows). These are not additional unique vulnerabilities and must not be added to OSV's 33 records.
- The 11 OSV package identities and their record counts are: next (16), cross-spawn (3), fast-uri (4), minimatch (2), mysql2 (2), deepmerge-ts (1), effect (1), sharp (1), source-map-js (1), ws (1), zod (1). Total 33.
- Confirmed root-cause grouping: Next.js GHSA-2464-fhr4-w9xw and sharp GHSA-wq5f-xc86-pv6w both relate to CVE-2026-96889 / the upstream librsvg SVG use-after-free. Retain both package/advisory records but group them as one root-cause cluster for prioritisation. Do not collapse distinct advisory IDs or assume other same-package advisories share a root cause.

**Exposure disposition**
- Production tree: next@16.3.6, optional sharp@0.35.4, source-map-js@1.2.1 via Next/PostCSS, and ws@8.21.3 via @google/genai. Source inspection reduces evidence of some feature-specific paths, but does not prove all framework/runtime preconditions absent. The Next/sharp image-decoder cluster remains highest priority because exact Vercel mitigation coverage and runtime conditions are unknown.
- Development/CLI tree: cross-spawn, fast-uri, minimatch, mysql2, deepmerge-ts, effect and zod. No direct application call sites or attacker-controlled application request paths were established in the prior targeted reviews. CI/build tool execution exposure remains incompletely verified.
- npm severity buckets are scanner output categories, not a count of independent root causes or proof of production exploitability.

**Explicit evidence limitation**
- The original npm audit JSON and OSV JSON/SARIF outputs are not retained in the repository or accessible current files. The tracker preserves totals, package breakdown and overlap result, but the exact 33-ID set comparison has not been re-derived from raw reports. The full 16-record Next.js advisory ID roster is also not retained.
- Therefore D8 completes the consolidated summary-level reconciliation and root-cause grouping, but does not close CL-P0-R10. The artifact explicitly preserves the raw-export gap rather than inventing missing Next.js IDs.
- GitHub Dependabot/code-scanning inventory remains UNKNOWN; Dependabot alerts were shown DISABLED and code scanning NEEDS SETUP. Vercel Security Review inventory and deployment-specific image-optimizer mitigation coverage remain UNKNOWN.

**Change boundary:** only planning documentation changed. No dependencies, source, manifest, lockfile, build, deployment, environment, database, GitHub security settings or Vercel settings were changed.

**Next task:** CL-P0-R10-D9B — produce fresh npm JSON and OSV JSON/SARIF reports from an isolated temporary copy of the exact authoritative-main manifest and lockfile, then compare GHSA sets. Keep CL-P0-R10 OPEN.


### CL-P0-R10-D9 — archived advisory-roster recovery (2026-12-06)

**Recovered evidence:** Library file `Pasted text(20261205-210804).txt` contains the archived npm audit-style package table and the complete 16-GHSA Next.js roster. The previous D5–D7 records preserve the remaining package advisory identifiers. The full roster and reconstructed npm/OSV ID sets are now documented in [`DEPENDENCY_RISK_RECORD.md`](DEPENDENCY_RISK_RECORD.md), section 9.

**Reconstructed inventory:** npm set 31 GHSA IDs; OSV set 33; intersection 31; OSV-only 2 (GHSA-ghv9-86vm-4v8m and GHSA-m6qr-m48x-3xhh); npm-only 0; distinct union 33. This is reconstructed from the archived terminal table and retained D5–D7 records, not re-derived from raw JSON/SARIF.

**Evidence limitation:** the original npm audit JSON and OSV Scanner JSON/SARIF exports were not recovered from the Library or repository. A separate archived PowerShell transcript shows `Get-Command osv-scanner` returned no executable on PATH in that captured session; this does not disprove the previously recorded OSV Scanner 2.7.1 run. No fresh scan was executed in this task. The local checkout is modified and must not be used for another scan.

**D9 status:** PARTIALLY COMPLETE. The full Next.js roster and internally consistent 31/2/0 set arithmetic are recovered; raw scanner artifacts and independently reproducible comparison remain outstanding. CL-P0-R10 remains OPEN.

**Next task:** CL-P0-R10-D9B — obtain the original JSON/SARIF outputs from the account owner, or run fresh read-only scans against a temporary isolated copy of the exact authoritative-main manifest and lockfile. Do not modify dependencies or the local working checkout.


### CL-P0-R10-D9B — isolated scan preparation (2026-12-06)

**Authoritative inputs verified:** GitHub `main` resolves to commit `9d1e4a5ff300920fcd28cf28b838cab795c88c8f`. Its `package.json` blob is `91339394e6cdd7a420d423638c5efb83b2fce200`; its `package-lock.json` blob is `1d4743b5219e5f8facaeeac71249b583fb7e732a`. These match the previously recorded D8 authoritative-main input hashes.

**Scanner method confirmed:** npm documents `npm audit --package-lock-only --json` for lockfile-only audit reporting. OSV Scanner v2.7.1 release includes a Windows x64 binary and checksum manifest; its documented v2 CLI supports `scan -L package-lock.json --format json` and SARIF output. The user-run procedure downloads only the pinned manifest, lockfile, scanner executable and checksum into a new temporary directory; validates both Git blob IDs and the executable SHA-256; and runs the scans without `npm install`, dependency changes, or touching the local checkout.

**Execution limitation:** the available isolated execution container could not resolve `raw.githubusercontent.com` (DNS failure), so no fresh scan was run in this environment and no raw scanner reports are claimed. The PowerShell procedure is supplied to run on the user's Windows machine; generated reports should be returned for exact ID-set reconciliation.

**D9B status:** COMPLETED — the user supplied raw `npm-audit.json`, `osv-results.json`, `osv-results.sarif` and the scan summary. Exact extraction confirms 33 unique GHSA IDs in npm JSON, OSV JSON and OSV SARIF; 33 shared, zero npm-only and zero OSV-only. The summary's apparent 34th OSV ID (`GHSA-3xgq-45jj-v275`) is descriptive cross-reference text inside another advisory, not a separate finding. The full package/advisory roster and corrected severity interpretation are recorded in `DEPENDENCY_RISK_RECORD.md`, Section 10. CL-P0-R10 remains OPEN.

**Next action:** CL-P0-R10-D10 — establish deployment-specific Next.js/sharp runtime and Vercel image-optimization mitigation coverage. Do not change dependencies or deployment settings.

### CL-P0-R10-D9B — raw scanner reconciliation completed (2026-12-06)

**Evidence received:** user-supplied `npm-audit.json`, `osv-results.json`, `osv-results.sarif` and `D9B-summary(1).json`.

**Scan provenance:** scan time `2026-12-05T22:24:58.6961784Z`; authoritative `main` commit `9d1e4a5ff300920fcd28cf28b838cab795c88c8f`; manifest blob `91339394e6cdd7a420d423638c5efb83b2fce200`; lockfile blob `1d4743b5219e5f8facaeeac71249b583fb7e732a`; Node `v22.17.0`; npm `10.9.2`; OSV Scanner `2.7.1`. All three scanner commands returned exit code 1 with findings present.

**Verified inventory**
- npm JSON: 19 package-level summary rows (2 Critical, 9 High, 8 Moderate); 33 unique advisory IDs extracted from actual advisory objects in `via`.
- OSV JSON: 33 actual vulnerability objects across 11 package identities; 33 unique top-level advisory `id` values.
- OSV SARIF: 33 result records; 33 unique GHSA IDs extracted from result identifiers/messages, accounting for SARIF entries whose `ruleId` is a CVE rather than a GHSA.
- Exact set comparisons: npm/OSV JSON 33 shared, 0 npm-only, 0 OSV-only; npm/SARIF 33 shared, 0 only; JSON/SARIF 33 shared, 0 only.
- Individual advisory severity: 3 Critical, 11 High, 16 Moderate, 3 Low. This differs from npm's 19-row aggregate summary buckets; do not conflate the two.
- The apparent extra `GHSA-3xgq-45jj-v275` in the summary was extracted from descriptive historical text inside `GHSA-m6qr-m48x-3xhh`; it is not a separate OSV JSON or SARIF finding.
- The prior reconstructed 31 shared / 2 OSV-only / 0 npm-only comparison is superseded by the raw-report 33 / 0 / 0 result.

**Root-cause and exposure disposition:** retain all 33 advisory/package records. Group the Next.js and sharp SVG/librsvg advisories as one shared upstream root-cause cluster, preserving the OSV sharp alias/reference inconsistency noted in the dependency risk record. Existing package exposure assessments remain unchanged: production runtime/mitigation is not proven; development/CLI ancestry does not establish a production request path.

**D9B:** COMPLETE. **CL-P0-R10:** remains OPEN, HIGH priority for remediation planning. Remaining evidence: deployment-specific Next.js/sharp runtime and Vercel mitigation coverage, GitHub Dependabot/code-scanning alert inventory, and CI/build dependency installation/execution boundaries.

**Change boundary:** planning documentation only. No dependency, source, manifest, lockfile, local checkout, build, deployment, environment, database, GitHub security setting, Vercel setting or production resource changed.

### CL-P0-R10-D10 — production deployment applicability review (2026-12-06)

**Verified Vercel evidence**
- Project `contract-lens` (`prj_2nvA9tgJKLxMeiEbCMCATbmbXIUQ`) is configured for Next.js and Node `24.x`.
- Current READY production deployment `dpl_7GUG45p3ku6xbZWq8sQUppCQsSaN` is tied to authoritative `main` commit `9d1e4a5ff300920fcd28cf28b838cab795c88c8f`; deployment type `LAMBDAS`, region `iad1`.
- Build log detects Next.js `16.3.6` and shows `npm install`, then `prisma generate && next build`. Prisma CLI execution in the Vercel build environment is therefore confirmed.
- Deployed `next.config.ts` has no image configuration. Earlier source review found no `next/image` import or direct `sharp` import.
- Vercel Security Review findings lookup returned HTTP 404 for this project scope; inventory remains UNKNOWN.

**Interpretation:** the production deployment matches the scanned authoritative commit and the affected Next.js version. No explicit application-triggered image optimization was found, but the image-optimizer route's unavailability and project-specific platform mitigation were not established. Project Node setting `24.x` does not establish the actual Lambda executable's PIE status, libc, or native librsvg version. Vercel's public platform-wide mitigation article covers a distinct libheif/AVIF issue, not the librsvg/SVG CVE-2026-96889; it must not be used to mark this finding mitigated.

**D10 status:** PARTIALLY COMPLETE / BLOCKED pending authoritative runtime and platform mitigation evidence. **CL-P0-R10 remains OPEN, High priority.**

**Next:** CL-P0-R10-D11 — classify build-time execution and vulnerable-call-path applicability for the development/CLI dependency findings. No dependencies, source, deployment or settings were changed.

### CL-P0-R10-D11 — build-time dependency execution boundary (2026-12-06)

**Evidence:** authoritative `main` package-lock ancestry and the current Vercel production build log.

- Build log confirms `npm install`, `prisma generate` and `next build`; Prisma config loads and Prisma Client generation completes.
- Build log contains no ESLint/lint command.
- `cross-spawn` and `fast-uri` are in Prisma/CLI-related dependency ancestry; `deepmerge-ts` and `effect` are under `@prisma/config`; `mysql2` is under Prisma; `minimatch` and `zod` are in the ESLint/TypeScript-ESLint chain.
- Prisma CLI/config execution in the build environment is confirmed. The specific vulnerable API call paths and attacker-controlled preconditions for those transitive packages are not established. ESLint execution is not evidenced in this build.
- Production-tree assessments for Next.js, optional sharp, source-map-js and ws remain as documented in `DEPENDENCY_RISK_RECORD.md`.

**D11 status:** COMPLETE for the bounded build-execution classification. Do not call these transitive findings confirmed production request vulnerabilities, and do not dismiss the Prisma build-toolchain findings as harmless. **CL-P0-R10 remains OPEN, High priority.**

**Next:** CL-P0-R10-D12 — obtain authoritative Vercel runtime/mitigation evidence for librsvg/SVG and authoritative GitHub Dependabot/code-scanning alert inventory. These are external evidence gaps; no account setting or dependency change is authorised.


## P1-A external-counterparty scope update — 2026-12-06

### Completed — design-only planning update

- [x] Recorded the product-scope decision that external counterparties are included in the initial enterprise release; they are not excluded or automatically treated as organisation members (Decision Log D-006).
- [x] Updated `P1_A_IDENTITY_TENANT_ACCESS_CONTROL_ARCHITECTURE.md` with a distinct external identity concept, recipient-bound invitations, resource/action-scoped share grants, expiry/revocation, bounded session/cache invalidation, least-privilege defaults, audit events and negative-test acceptance criteria.
- [x] Defined the P1/P3 boundary: P1 provides secure identity, invitation, sharing and audit foundations; full negotiation, redlining, approval routing and lifecycle collaboration remain in P3.
- [x] Preserved the rule that external access does not confer organisation/workspace membership or tenant-wide listing/search. Default external access is limited to the specifically shared document; chats, messages, citations, downloads, exports and derived analysis require separate authorisation.

### Status and constraints

- P1-A remains a **design proposal pending user approval**; it is not Design 1.0 approved and no implementation has started.
- P1 remains **Not started** in the phase-status table; this documentation work is preparatory design, not phase completion.
- P0 remains **In progress**. CL-P0-R10 remains OPEN / High priority, with D10 partially complete/blocked and D12 blocked. This update does not waive P0 exit criteria.
- No source, dependencies, manifests, schema, migrations, database, identity provider, environment, GitHub/Vercel settings, deployment or production resources were changed.

### Next bounded action

Resolve the remaining P1-A design decisions: identity provider/session architecture; initial workspace model; default role/permission matrix (including external-sharing authority); owner recovery and support-access governance; audit/retention policy; and evidence-based ownership/recovery treatment for legacy records. Then issue P1-A Design 1.0 for explicit approval. No implementation is authorised.


## P1-A decision-baseline review — 2026-12-06

### Completed — recommendations documented, not approved

- [x] Added a proposed decision baseline to P1-A for all six remaining areas: provider-neutral OIDC identity/session architecture; one default workspace with multi-workspace-ready tenancy; four candidate internal roles plus a distinct external collaborator grant; owner recovery and just-in-time support access; append-only audit with policy-driven retention; and evidence-based legacy ownership with restricted quarantine for unresolved records.
- [x] Added a candidate role/capability matrix and recorded which details remain subject to product, legal, operational and source-evidence review.

### Decision and completion status

- These are recommendations for user review, not approved product decisions or vendor selections.
- Legacy ownership remains blocked by the unresolved production database/schema/history evidence (CL-P0-R02); no ownership mapping or backfill is approved.
- Audit retention duration remains unset pending legal/customer requirements; no retention commitment is made.
- P1-A remains a draft proposal pending explicit approval. P1 implementation remains not started and unauthorised.
- P0 remains in progress; this design work does not waive P0 exit criteria or close any P0 risk.
- No source, dependencies, manifests, schema, migrations, database, identity provider, environment, GitHub/Vercel settings, deployment or production resources were changed.

### Next bounded action

Obtain user review of the proposed baseline, beginning with the initial workspace launch model and the candidate role/permission boundaries. Incorporate only confirmed decisions, then prepare P1-A Design 1.0 for explicit approval. Keep provider selection, retention duration and legacy ownership conditional on their required evidence and policy decisions.

## P1-A workspace launch decision — 2026-12-06

### Agreed product decision

- [x] Confirmed one default workspace per organisation for the initial enterprise release.
- [x] Retained an organisation-to-many-workspaces architecture and workspace-aware resource authorisation so multiple workspaces can be enabled in a later release without changing the organisation security boundary.
- [x] Recorded the decision as D-007 in `DECISION_LOG.md` and updated P1-A to remove the workspace launch-model question from its unresolved decisions.

### Status and constraints

- This is a product-scope decision only. It does not authorise schema changes, implementation, migrations, provider selection, deployment or production changes.
- P1-A remains a draft pending resolution/review of the remaining identity-provider, role/permission, owner-recovery, audit/retention and legacy-record decisions and explicit design approval.
- P1 implementation remains not started and unauthorised. P0 remains in progress; CL-P0-R10 remains OPEN / High priority, with D10 partially complete/blocked and D12 blocked.
- No application source, dependencies, manifests, schema, migrations, database, identity provider, environment, GitHub/Vercel settings, deployment or production resources were changed.

### Next bounded action

Review the candidate Owner/Admin/Member/Reviewer and External Collaborator permission boundaries, including who may create and revoke external-counterparty shares. Keep the P0-R10 D12 evidence gap open and do not change account settings or dependencies.

## P1-A external-invitation authority decision — 2026-12-06

### Agreed product decision

- [x] Confirmed that an Owner may invite external counterparties.
- [x] Confirmed that an Admin may invite external counterparties only after an Owner explicitly grants a separate external-invitation permission.
- [x] Confirmed Members and Reviewers have no external-invitation authority by default.
- [x] Recorded the decision as D-008; updated P1-A's open-decision list, recommendation baseline and candidate role matrix.
- [x] Clarified that delegated invitation authority does not automatically permit an Admin to broaden or alter an existing share's resource/action scope.

### Status and constraints

- The separate permission must be explicit, revocable by an authorised Owner and auditable.
- The broader role/action matrix, including internal sharing and resource-level share/revoke authority, remains open for review.
- P1-A remains a draft pending remaining decisions and explicit design approval. P1 implementation remains not started and unauthorised.
- P0 remains in progress; CL-P0-R10 remains OPEN / High priority, with D10 partially complete/blocked and D12 blocked.
- No application source, dependencies, manifests, schema, migrations, database, identity provider, environment, GitHub/Vercel settings, deployment or production resources were changed.

### Next bounded action

Review the complete role/action matrix, starting with internal sharing and resource-level external-share creation, modification and revocation. Preserve the distinction between permission to invite a counterparty and authority over the scope of an existing share.

## P1-A Member internal-sharing decision — 2026-12-06

### Agreed product decision

- [x] Confirmed Members may share documents with colleagues already authorised within the same workspace.
- [x] Confirmed this does not permit Members to grant new access, cross workspace boundaries, bypass resource authorisation or elevate their own rights.
- [x] Confirmed Owners and Admins may manage internal sharing within organisation policy; Reviewers and External Collaborators have no onward-sharing authority by default.
- [x] Recorded the decision as D-009 and updated the P1-A candidate permission matrix and safeguards.

### Status and constraints

- Member internal sharing does not confer external-counterparty invitation or external-share creation authority.
- Detailed resource-level grant, modification and revocation authority remains under review.
- P1-A remains a draft pending remaining decisions and explicit design approval. P1 implementation remains not started and unauthorised.
- P0 remains in progress; CL-P0-R10 remains OPEN / High priority, with D10 partially complete/blocked and D12 blocked.
- No application source, dependencies, manifests, schema, migrations, database, identity provider, environment, GitHub/Vercel settings, deployment or production resources were changed.

### Next bounded action

Resolve external-share grant lifecycle authority: who may create a document-level external grant, who may modify its scope or expiry, and who may revoke it. Keep counterparty invitation permission distinct from share administration.

## P1-A external document-sharing grant decision — 2026-12-06

### Agreed product decision

- [x] Confirmed an Owner may create an external document-sharing grant.
- [x] Confirmed an Admin may create an external grant only after an Owner explicitly grants a separate external-share-creation permission; this is distinct from external-counterparty invitation authority.
- [x] Confirmed Members, Reviewers and External Collaborators cannot create external grants by default.
- [x] Confirmed each grant is bound to a verified recipient, a specific document and explicitly permitted actions; expiry must be supported and governed by policy.
- [x] Confirmed external access does not implicitly include chats, messages, citations, other documents, downloads, exports or derived analysis.
- [x] Confirmed Owner revocation authority and recorded D-010. Updated the P1-A permission matrix and external-sharing safeguards.

### Status and constraints

- Admin delegation must be explicit, separately represented, revocable by an Owner and auditable. It does not permit self-elevation or unilateral expansion of an existing grant's scope.
- The detailed authority to modify grant scope/expiry and the complete revocation matrix remain open for review.
- P1-A remains a draft pending remaining decisions and explicit design approval. P1 implementation remains not started and unauthorised.
- P0 remains in progress; CL-P0-R10 remains OPEN / High priority, with D10 partially complete/blocked and D12 blocked.
- No application source, dependencies, manifests, schema, migrations, database, identity provider, environment, GitHub/Vercel settings, deployment or production resources were changed.

### Next bounded action

Resolve external-share lifecycle controls: who may modify an existing grant's permitted actions/expiry, and the complete revocation authority matrix, preserving the Owner's ultimate ability to revoke external access.

## P1-A external document-sharing modification decision — 2026-12-06

### Agreed product decision

- [x] Confirmed Owners may modify any external document grant's permitted actions and expiry.
- [x] Confirmed Admins may modify an existing external grant only after an Owner explicitly grants a separate external-share-modification permission, and only within the delegated scope.
- [x] Kept invitation, grant-creation and grant-modification permissions separate.
- [x] Required explicit, revocable and auditable delegation; modifications preserve verified recipient identity, specific-document scope and least privilege.
- [x] Confirmed Owners retain ultimate authority to revoke external access; recorded D-011 and updated the P1-A permission matrix and safeguards.

### Status and constraints

- Whether an Admin may revoke grants under a separate delegated permission, and the detailed revocation matrix for other roles, remain open.
- P1-A remains a draft pending remaining decisions and explicit design approval. P1 implementation remains not started and unauthorised.
- P0 remains in progress; CL-P0-R10 remains OPEN / High priority, with D10 partially complete/blocked and D12 blocked.
- No application source, dependencies, manifests, schema, migrations, database, identity provider, environment, GitHub/Vercel settings, deployment or production resources were changed.

### Next bounded action

Resolve external-share revocation authority: confirm whether Admins may revoke grants under a separate Owner-delegated permission, while preserving Owners' unconditional ability to revoke any external grant.

## P1-A external document-sharing revocation decision — 2026-12-06

### Agreed product decision

- [x] Confirmed Owners may revoke any external document-sharing grant at any time.
- [x] Confirmed Admins may revoke external grants only after an Owner explicitly grants a separate external-share-revocation permission, and only within the delegated scope.
- [x] Kept revocation delegation distinct from invitation, grant-creation and grant-modification permissions.
- [x] Confirmed Members, Reviewers and External Collaborators cannot revoke external grants by default.
- [x] Required prompt access invalidation, including relevant sessions, cached access and outstanding links where technically applicable, plus an auditable revocation event.
- [x] Recorded D-012 and updated the P1-A permission matrix and safeguards.

### Status and constraints

- Admin revocation delegation must be explicit, separately represented, revocable by an Owner and auditable.
- P1-A remains a draft pending remaining decisions and explicit design approval. P1 implementation remains not started and unauthorised.
- P0 remains in progress; CL-P0-R10 remains OPEN / High priority, with D10 partially complete/blocked and D12 blocked.
- No application source, dependencies, manifests, schema, migrations, database, identity provider, environment, GitHub/Vercel settings, deployment or production resources were changed.

### Next bounded action

Review the complete external-share lifecycle matrix for consistency and identify any remaining open role/action boundaries before P1-A is consolidated for design approval.

## P1-A external-sharing lifecycle consistency review — 2026-12-06

### Completed review

- [x] Reconciled the external-sharing policy text with D-008 through D-012.
- [x] Made invitation, grant creation, grant modification and grant revocation separate capabilities; none implies another.
- [x] Reconciled the role matrix: Owner authority is unconditional for grant modification/revocation; Admin authority requires the corresponding separate Owner-delegated permission; Member, Reviewer and External Collaborator have no grant administration authority by default.
- [x] Clarified that invitation authority does not itself grant document access or grant-management authority.
- [x] Clarified grant lifecycle states, automatic expiry denial, fail-closed handling and access invalidation requirements.
- [x] Added a decision-log clarification that older “open” statements in D-010/D-011 were superseded by the later agreed decisions.
- [ ] Resolve whether an invitation is issued independently before grant creation or may reference a pre-authorised pending grant.
- [ ] Set a measurable revocation/invalidation bound and define its verification criteria.
- [ ] Complete remaining internal-sharing, audit-log and privileged-support permission boundaries.

### Status and constraints

- P1-A remains a draft pending the remaining decisions and explicit design approval. P1 implementation remains not started and unauthorised.
- P0 remains in progress; CL-P0-R10 remains OPEN / High priority, with D10 partially complete/blocked and D12 blocked.
- No application source, dependencies, manifests, schema, migrations, database, identity provider, environment, GitHub/Vercel settings, deployment or production resources were changed.

### Next bounded action

Resolve the invitation-to-grant relationship: should an external invitation be independent of a ShareGrant, or may it reference a pre-authorised pending grant, with access activating only after verified acceptance?

## P1-A invitation-to-grant relationship decision — 2026-12-06

### Agreed decision — D-013

- [x] Adopted the pre-authorised pending ShareGrant model.
- [x] The authorised grantor creates the pending grant before issuing the invitation.
- [x] The invitation references that exact grant; it cannot create, broaden or activate access.
- [x] No document access is available while the grant is pending.
- [x] Activation requires authenticated acceptance by the intended recipient, identity match, and a still-valid, unrevoked invitation and grant.
- [x] Acceptance activates only the pre-authorised document/action scope; mismatches, expiry, cancellation, revocation and failed verification fail closed.
- [x] Recorded D-013 and replaced the open design-gap text in P1-A.

### Status and constraints

- Invitation permission and grant-creation permission remain distinct; Admin delegation remains separately Owner-controlled.
- P1-A remains a draft pending remaining decisions and explicit design approval. P1 implementation remains not started and unauthorised.
- P0 remains in progress; CL-P0-R10 remains OPEN / High priority, with D10 partially complete/blocked and D12 blocked.
- No application source, dependencies, manifests, schema, migrations, database, identity provider, environment, GitHub/Vercel settings, deployment or production resources were changed.

### Next bounded action

Define the measurable revocation/invalidation bound and its acceptance tests, including active sessions, cached authorisation decisions, outstanding links and long-running streams.

## P1-A revocation propagation target — proposed for approval — 2026-12-06

### Proposed measurable baseline

- [ ] Adopt a maximum 30-second global invalidation window, measured from successful revocation commit, across fresh requests, existing sessions, caches, outstanding links and in-flight operations.
- [ ] Require new requests to deny on the next authoritative authorisation check.
- [ ] Cap cached authorisation decision lifetime at 5 seconds; actively invalidate caches where available.
- [ ] Require long-running streams and active downloads to revalidate at least every 5 seconds and terminate when revocation is detected.
- [ ] Require all view/download links to resolve current server-side grant state; no long-lived bearer URL may bypass revocation.
- [ ] Verify with timestamped integration/concurrency tests across all application instances/regions and access paths.
- [ ] Treat the 30-second and 5-second values as proposed security targets, not approved SLAs or implementation authorisation.

### Acceptance-test outline

- [ ] Revoke an active grant and verify new requests fail on the next authoritative check.
- [ ] Keep an authenticated recipient session open during revocation; verify session presence does not preserve grant access.
- [ ] Exercise cached allow decisions and verify no decision remains usable beyond 5 seconds after creation; verify active invalidation where supported.
- [ ] Reuse previously issued view/download links after revocation; verify server-side grant state denies access.
- [ ] Revoke during an active download or stream; verify revalidation no slower than 5 seconds and termination after revocation is detected.
- [ ] Repeat tests across application instances/regions and include delayed event delivery, cache-node failure and retry scenarios.
- [ ] Verify expiry produces equivalent denial without manual revocation.
- [ ] Record revocation commit time, first-denial time, last-byte/last-event time and relevant instance/region for evidence.

### Status and constraints

- This proposed security target was subsequently approved by the user and recorded as D-014; see the approved revocation propagation limits section below.
- P1-A remains a draft. No implementation, schema, migration, database, provider, environment, deployment or production changes are authorised.
- P0 remains in progress; CL-P0-R10 remains OPEN / High priority, with D10 partially complete/blocked and D12 blocked.

### Next bounded action

Confirm whether to adopt the proposed 30-second global invalidation maximum and 5-second cache/stream revalidation limits, or revise the thresholds.

## P1-A revocation propagation limits — approved — 2026-12-06

### Approved decision — D-014

- [x] Approved maximum global access-denial window: **30 seconds** from successful revocation commit.
- [x] Approved maximum cached authorisation decision lifetime: **5 seconds**, with active invalidation where available.
- [x] Approved stream and active-download revalidation interval: at least every **5 seconds**, with termination when revocation is detected.
- [x] Approved server-side grant-state resolution for all outstanding view/download links; no long-lived bearer URL may bypass revocation.
- [x] Applied the 30-second maximum across existing sessions, caches, links, application instances/regions and in-flight operations.
- [x] Required timestamped integration/concurrency evidence, including delayed invalidation and cache-node failure/recovery cases.
- [x] Recorded D-014 and updated P1-A acceptance criteria.

### Status and constraints

- These are approved product security requirements and release acceptance targets; current compliance is not established until tested.
- They are not, by themselves, externally published contractual SLAs.
- P1-A remains a draft pending remaining decisions and explicit design approval. P1 implementation remains not started and unauthorised.
- P0 remains in progress; CL-P0-R10 remains OPEN / High priority, with D10 partially complete/blocked and D12 blocked.
- No application source, dependencies, manifests, schema, migrations, database, identity provider, environment, GitHub/Vercel settings, deployment or production resources were changed.

### Next bounded action

Complete the remaining P1-A role/action boundaries for internal sharing, audit-log access and privileged support access, then reconcile all open decisions before requesting architecture approval.

## P1-A internal sharing, audit and privileged support boundaries — approved — 2026-12-06

### Approved policy decisions

- [x] Retain D-009: Members may share only with colleagues who already have access in the same workspace; no new permission, membership or workspace entitlement is created.
- [x] Owners may manage internal document access for organisation members within workspace policy; Admins may manage it only within delegated organisation/workspace scope.
- [x] Reviewers and External Collaborators have no onward-sharing authority.
- [x] Owners may read all organisation audit events.
- [x] Admins have no default audit access; an Owner may separately delegate scoped `audit:read`, revocable and auditable, with no onward delegation.
- [x] Members, Reviewers and External Collaborators have no audit access by default.
- [x] Audit export is distinct from audit reading and reserved to Owners in the initial release; Admin audit-read delegation does not include export.
- [x] Platform support is a separate platform principal, not an organisation role; no standing access, impersonation or unrestricted browsing.
- [x] Support access is ticket/purpose/operator/tenant/resource-bound, just-in-time, dual-controlled and expires within 60 minutes unless freshly approved.
- [x] Operational metadata is the default support scope. Customer-confidential content requires named Owner approval plus a second platform approver, is read-only by default and excludes export/download/change/admin actions.
- [x] Exceptional access without prior Owner approval is limited to a separately governed legal or active-security-incident procedure, with two-person platform approval, recorded necessity, prompt notification where permissible and post-event review.
- [x] All support access and audit export activity is itself audited; expiry/revocation terminates access.

### Status and constraints

- User approved these policy boundaries on 2026-12-06. Decisions D-015, D-016 and D-017 are recorded in the Decision Log and reconciled into P1-A.
- D-009 and D-014 remain approved; D-015 (internal sharing), D-016 (audit access/export) and D-017 (privileged platform support) are now approved.
- P1-A remains a draft. No implementation, source, schema, migration, database, provider, environment, deployment or production changes are authorised.
- P0 remains in progress; CL-P0-R10 remains OPEN / High priority, with D10 partially complete/blocked and D12 blocked.

### Next bounded action

Validate the approved permission boundaries against the complete route/service inventory, then continue the remaining P1-A identity-provider, owner-recovery, audit-event/retention and legacy-record decisions.

## P1-A route/service permission-boundary validation — completed — 2026-12-06

- [x] Inspected complete authoritative `main` Git tree at `9d1e4a5ff300920fcd28cf28b838cab795c88c8f` (52 tracked files; tree complete).
- [x] Reviewed all eight API route files / ten handlers: documents list/upload, document read/delete, document chat history, single chat, multi-document chat, stop, compare and research.
- [x] Reviewed Prisma schema and initial migration; confirmed only Document, DocumentChunk, Chat, Message and Citation models, with no tenant/identity/membership/role/share-grant/audit-event models.
- [x] Mapped every handler to the approved Owner/Admin/Member/Reviewer/External Collaborator and platform-support permission boundaries.
- [x] Identified route-specific relationship gaps requiring design coverage: chatId/documentId relationship; messageId/parent-chat authority; multi-document analysis source set; citation-to-message/source-document relationships; stream-time grant revocation.
- [x] Identified that document detail and chat history expose contract text, chunks, messages and citations and therefore require protected-content authorisation.
- [x] Recorded route-specific negative and regression acceptance tests in P1-A.

### Findings and status

- No authentication/session resolution, verified principal, tenant/workspace context, role/permission enforcement, share-grant resolution or audit-event write is visible in the inspected API handlers. The repository tree contains no middleware/proxy file and package.json has no authentication SDK. This is a source-level finding only; hosting-side controls remain unknown.
- The chat stop flag is not an authorisation or grant-revocation mechanism. The inspected streams do not evidence D-014's 5-second revalidation or 30-second global revocation requirement.
- Multi-document chats are anchored to the first document while citations may reference other documents; P1 must explicitly model all source-document relationships and derived-content access.
- This task is a read-only source review and planning-document update. No application source, dependencies, schema, migrations, database, environment, deployment or production settings changed.
- P1-A remains a draft, not implementation-ready. P0 remains in progress; CL-P0-R01/R02 remain open and CL-P0-R10 remains OPEN / High.

### Next bounded task

Resolve the remaining P1-A owner recovery and identity-provider/session decisions, while keeping audit event catalogue/retention and legacy record ownership open until the required legal/operational and P0-R02 evidence is available. Do not begin implementation without full P1-A approval and separate implementation authorisation.

## P1-A sole-Owner recovery policy — approved — 2026-12-06

### Approved decision — D-018

- [x] Confirmed every organisation must retain at least one active Owner; a second Owner is encouraged but not mandatory.
- [x] Required normal recovery to use the identity provider's documented process and restore the same verified identity; no different identity may automatically inherit ownership.
- [x] Required exceptional recovery to be used only when normal recovery has failed or is unavailable, with independently verified organisational authority from an authoritative source.
- [x] Required a documented case/evidence record, two-person review by authorised recovery personnel, recorded decision and audit trail.
- [x] Approved notification through previously registered organisational contact channels where available and a **48-hour notification/challenge period** before ownership transfer.
- [x] Required any emergency deviation to use a separately approved procedure, documented urgency, two-person approval, prompt notification when permissible and post-event review.
- [x] Required preservation of organisation resources/history and revocation of obsolete sessions and recovery credentials.
- [x] Kept recovery separate from D-017 platform support access; recovery does not grant access to contract contents or permit silent impersonation.
- [x] Required denial when organisational authority cannot be independently established; ownership must never be inferred from document contents, filenames or usage history.
- [x] Recorded D-018 in the Decision Log and incorporated the approved policy into P1-A.

### Status and constraints

- User approved D-018 on 2026-12-06. Decision Log and P1-A architecture have been updated.
- Operational evidence standards, acceptable authoritative sources, recovery operator roles, emergency procedure and applicable legal/contractual requirements must be documented before the policy is operationalised.
- Identity-provider selection, audit event catalogue/retention and legacy record ownership remain open. Legacy ownership remains dependent on P0-R02 production schema/history evidence.
- P1-A remains a draft pending remaining decisions and explicit full design approval. P1 implementation remains unauthorised.
- P0 remains in progress; CL-P0-R10 remains OPEN / High priority. No application source, dependencies, schema, migrations, database, identity provider, environment, deployment or production settings were changed.

### Next bounded task

Evaluate identity-provider and server-side session architecture options against the approved requirements, without selecting or connecting a provider. Keep audit retention and legacy ownership separate until their required legal/operational and P0-R02 evidence is available.


## P1-A identity-provider candidate preference — 2026-12-06

### Approved direction — D-019

- [x] User approved WorkOS AuthKit as the preferred candidate for further due diligence.
- [x] Retained Auth0 as the fallback candidate; provider selection remains OPEN.
- [x] Recorded the distinction between a preferred candidate and a final provider selection. No vendor account, connection, procurement or paid plan was authorised.
- [x] Reviewed current WorkOS documentation for Next.js 16 integration, invitations, sessions, session revocation and MFA; recorded material limitations in D-019 and the P1-A architecture.
- [x] Recorded that Hosted AuthKit does not provide a built-in session-bound MFA-completion claim and that its access tokens do not include an `aud` claim by default.
- [x] Recorded the need to validate Next.js 16 `proxy.ts` compatibility and to prove application-level revocation independently of provider APIs.
- [x] Updated the Master Roadmap, Decision Log and P1-A architecture to match this direction.

### Status and constraints

- WorkOS is a due-diligence candidate, not a selected provider. Auth0 remains the fallback.
- ContractLens remains authoritative for internal identity, tenant/workspace membership, authorisation, application sessions, external ShareGrants, audit and D-018 recovery governance.
- P1-A remains a draft; full design approval and separate implementation authorisation are still required. No provider account, connection, source/dependency, schema/migration, environment, deployment or production changes were made.
- P0 remains in progress and its blockers remain active. P1-A design work is proceeding in parallel by explicit user agreement; this does not waive P0 exit evidence or authorise P1 implementation.

### Next bounded task

Review D-020's conditional WorkOS recommendation and explicitly decide whether to retain WorkOS as preferred candidate despite the backend-controlled MFA evidence requirement and published US primary/backup regions, or elevate Auth0 for deeper comparison. Do not select, connect or implement either provider.


## P1-A WorkOS/Auth0 due-diligence assessment — completed — 2026-12-06

- [x] Rechecked current WorkOS AuthKit MFA, sessions/token claims, session revocation, Next.js 16 SDK, Hosted UI recovery, organisation-member MFA reset, DPA, security review, staging/production separation and pricing/support documentation.
- [x] Rechecked Auth0 MFA `amr` guidance, Actions custom claims, Next.js 16 SDK v4 proxy integration, refresh-token revocation, recovery/MFA reset, regional deployment and pricing.
- [x] Recorded that WorkOS Hosted AuthKit has no built-in session-bound MFA claim/field; Required MFA does not apply generally to SSO, and existing sessions/refresh are not MFA proof. A backend-controlled, session-bound challenge/verification record is required where ContractLens needs that assurance.
- [x] Recorded WorkOS token validation caveat: no default `aud`; exact trusted issuer plus application `client_id` binding is required unless an explicit audience is configured.
- [x] Confirmed both providers document Next.js 16 `proxy.ts` support; exact Next.js 16.3.6/Vercel compatibility remains untested.
- [x] Reconciled WorkOS list/revoke-session and Auth0 refresh-token revocation with D-014: neither replaces ContractLens local server-side session state, five-second cache/stream revalidation and 30-second global denial.
- [x] Recorded WorkOS published data location (AWS us-east-1; replicated backups us-west-2), DPA/security evidence, Auth0 public/private regional options, and the need for contractual confirmation.
- [x] Recorded public support/SLA and indicative pricing structures for both vendors; no like-for-like quote exists yet.
- [x] Confirmed provider account recovery/MFA reset does not replace D-018 organisational ownership recovery.
- [x] Added D-020 and updated P1-A architecture and Master Roadmap with a conditional recommendation and explicit selection gates.

### Assessment outcome

- WorkOS remains the preferred candidate for continued evaluation, conditionally; Auth0 remains fallback. Provider selection is **OPEN**.
- Continue WorkOS only if the user accepts the need for ContractLens-controlled session-bound MFA evidence and the published US primary/backup data location is acceptable for target customers. If either condition fails, elevate Auth0 for final comparison; its `amr`/Actions approach is a stronger starting point, but must still be tested for access-token/session binding, SSO and refresh.
- Written DPA/subprocessor/SOC 2 review, exact data/backup/DR commitments, support and uptime SLA, realistic total-cost quote, exact issuer/client/audience validation, Next.js/Vercel cache tests and D-014 end-to-end revocation proof remain selection gates.
- No vendor account, connection, procurement, paid plan, source/dependency, schema/migration, secret/environment, deployment or production change occurred.
- P1-A remains draft; implementation NOT STARTED and NOT AUTHORISED. P0 remains in progress with its existing blockers unchanged.

### Next bounded task

Obtain the user's explicit decision on the conditional WorkOS recommendation and whether to retain WorkOS as preferred candidate despite the custom MFA evidence and US data/backup constraints, or elevate Auth0 for a deeper final comparison. Do not connect or implement either provider.

## MFA assurance policy approved — 2026-12-06

**Decision:** D-021 approved the MFA assurance policy; see P1-A Section 18. Approved controls include A1/A2/A3 application assurance tiers; MFA for human accounts; preferred passkeys and permitted TOTP alternative; sensitive/privileged step-up; trusted SSO assurance requirements; server-controlled session-bound evidence; 12-hour absolute session lifetime; one-hour inactivity timeout; 10-minute A2 and five-minute A3 freshness; invalidation, audit and fail-closed requirements.

**Verified documentation state:** D-021, P1-A Section 18, the roadmap update and this tracker update are recorded on the planning branch only after successful write and refetch verification.

**Still open:** identity-provider selection; WorkOS SSO/session-bound MFA proof against D-021; data/backup residency and contractual DPA; pricing/support/SLA; exact Next.js/Vercel/token-validation and cache-isolation tests; end-to-end D-014 revocation proof; audit-event catalogue/retention; legacy-record ownership/tenant mapping; remaining route/service permission decisions and full P1-A design approval.

**Scope:** This approval is policy-only. No provider selected or connected; no procurement, paid plan, source/dependency, schema/migration, environment/secret, deployment or production change authorised. P0 remains in progress and its blockers remain unchanged.

### Next bounded P1-A task

Define the audit-event catalogue, required fields, integrity/access controls and retention policy, reconciling D-016 and the approved MFA/step-up events. Keep this as design work only; do not implement audit storage or change schemas.

### P0 hand-off

Continue the existing blocked P0 evidence work independently. Preserve unknown alert inventories and deployment-specific mitigation status; do not change dependencies, enable account settings, retry blocked deployments or modify production resources.

## Approved audit-event catalogue and retention policy — 2026-12-06

**Approved:** The user explicitly approved D-022 and P1-A Section 19. The event catalogue, required event envelope, append-only/tamper-evident integrity model, role-separated access, audit-query/export self-auditing, durable capture/fail-closed behaviour and data-minimisation requirements are now approved product/security policy.

**Approved default retention:** 7 years for tenant administrative/access-control/sharing/resource-governance and audit access/export events; 2 years for authentication/MFA/session/security decisions; 7 years for platform-support and ownership recovery; 90 days for operational telemetry outside the authoritative audit ledger. These are ContractLens defaults, not statutory claims. Legal/privacy/customer-contract review before implementation and customer rollout must identify overriding obligations; deviations require documented approval and audit.

**Existing decisions preserved:** D-016 remains authoritative for tenant audit read/export; D-017 for platform support; D-018 for sole-Owner recovery; D-021 for MFA and step-up audit events. No source, schema, migration, database, storage, dependency, key, environment, provider, deployment or production change is authorised.

### Next bounded P1-A task

Define resource-lineage and derived-analysis access policy for multi-document chat, comparison, research outputs and citations, reconciling the route inventory and source-resource revocation rules. Design only; no implementation or schema changes.

### P0 hand-off

Continue the existing blocked P0 evidence work independently. Preserve unknown alert inventories and deployment-specific mitigation status; do not change dependencies, enable account settings, retry blocked deployments or modify production resources.


## Resource lineage and derived-analysis access policy approved — 2026-12-06

**Decision:** D-023 and P1-A Section 20 were explicitly approved. Derived artifacts require current authorisation to the parent context and every required source, plus permission for the requested operation. Multi-document sources are independently authorised; comparisons require access to both documents; research/tool rounds remain within authorised scope; citations revalidate on open. Source ShareGrants do not confer derived-artifact sharing rights.

**Revocation:** If a required source becomes inaccessible, deny the complete dependent artifact by default. Revalidate history, caches, citations, exports and active streams, preserving D-014's five-second cache/stream checks and 30-second global denial bound. Partial redaction/recomputation requires separate approval and verification. Export links must be controlled and expire; previously downloaded copies cannot reliably be recalled.

**Acceptance:** RL-01 through RL-10 are recorded in P1-A Section 20. D-006–D-014, D-016–D-018 and D-021–D-022 remain controlling. No implementation, source, schema/migration, database, storage, dependency, provider, key, environment, deployment or production change is authorised.

### Next bounded P1-A task

Continue P1-A design-only review of remaining architecture decisions and unresolved acceptance criteria. D-024 legacy-record ownership/mapping policy is approved and recorded; no schema, migration, data or production changes are authorised.

### P0 hand-off

Continue existing blocked P0 evidence work independently. Preserve unknown alert inventories and deployment-specific mitigation status; do not change dependencies, enable account settings, retry blocked deployments or modify production resources.


### D-024 — Legacy-record ownership and reconciliation policy approved (2026-12-06)

- [x] User approved E1–E4 ownership-evidence classifications and deny-by-default quarantine for unknown, conflicting, orphaned and inconsistent records.
- [x] Approved parent-context inheritance for chunks, chats and messages; independent citation lineage/source-scope validation.
- [x] Approved evidence-backed mapping proposals, independent review, separately authorised dry runs and separately authorised production migration.
- [x] Required preservation of identifiers, timestamps and provenance; integrity checks, idempotency, source/destination reconciliation, audit history, backups and rollback criteria.
- [x] Recorded D-024 in the Decision Log and P1-A Section 21; roadmap and tracker synchronised.

**Status:** Design/policy approved only. No source, schema, migration, database, data, storage, dependency, provider, key, environment, deployment, production or account changes authorised. P1-A remains a draft; P0 remains in progress.


## D-025 — Initial role/action matrix and route-level enforcement approved — 2026-12-06

- [x] User approved the initial Owner, Admin, Member, Reviewer and External Collaborator role/action matrix.
- [x] RM-01: Members may create/upload documents in their authorised workspace.
- [x] RM-02: Members may generate Q&A, comparison and research within authorised workspace sources, subject to D-023.
- [x] RM-03: Contract-data export is Owner-controlled; Admin export requires separate explicit, revocable and audited Owner delegation; audit export remains Owner-only under D-016.
- [x] RM-04: Reviewers are read/review-only within assigned scope and cannot generate analysis under the initial baseline.
- [x] RM-05: Only the initiating user may stop their own active generation by default; no Owner/Admin override.
- [x] Approved route enforcement mapping for all ten inspected handlers/eight API route files, including tenant/workspace scope, parent-child checks, source authorisation and D-014/D-023 controls.
- [x] Recorded D-025 in the Decision Log and P1-A Section 22; roadmap and tracker synchronised.

**Status:** Design/policy approved only. No source, schema, migration, database, data, storage, dependency, provider, key, environment, deployment, production, account or implementation changes authorised. P1-A remains a draft; P0 remains in progress. D-020 identity-provider selection remains OPEN.


## D-020 provider-selection evidence revalidated — 2026-12-06

- [x] Rechecked current official WorkOS AuthKit MFA, sessions, revocation events, Next.js 16 SDK, security review and pricing documentation.
- [x] Rechecked current official Auth0 MFA/Actions, Next.js 16 SDK guidance, application-session synchronisation and pricing documentation.
- [x] Confirmed WorkOS Hosted AuthKit still lacks a built-in session-bound MFA-completion claim/field; its environment-wide Required MFA does not generally apply to SSO.
- [x] Recorded Auth0's post-MFA ID-token amr and Actions approach as a stronger MFA-evidence starting point, not a passed D-021 proof.
- [x] Recorded both vendors' Next.js 16 proxy support as framework-level evidence only; exact ContractLens 16.3.6/Vercel compatibility remains untested.
- [x] Reconfirmed WorkOS published US East primary/US West backup posture; Auth0's exact proposed tenant/backup/DR regions remain unverified.
- [x] Added P1-A Section 17.9 gate matrix and Section 17.10 outstanding evidence requirements; roadmap and tracker synchronised.

**Disposition:** D-020 remains OPEN; WorkOS remains conditional preferred candidate under D-019; Auth0 remains a credible alternative with stronger documented MFA evidence starting point. No provider selected. No account, procurement, contract, paid plan, SDK/dependency, source, schema, migration, environment, deployment or production change authorised.


## D-020 additional regional-resilience and passkey findings — 2026-12-06

- [x] Identified Auth0 public-cloud tenant sub-region cannot be manually selected; Private Cloud region selection is a separate offering.
- [x] Identified Auth0 public-cloud backup/restore is customer-administered; provider-managed public-cloud backup/restore is not offered; Private Cloud restoration is an additional SKU.
- [x] Confirmed Auth0 JWT access tokens remain valid until expiry; local D-014 denial remains essential.
- [x] Recorded Auth0 Post-Login Action passkey detection as a useful but incomplete factor-specific signal; generic amr:mfa is not sufficient A3 evidence.
- [x] Reconfirmed WorkOS passkey user-verification support while preserving the Hosted AuthKit backend session-evidence gap.
- [x] Added vendor-neutral evidence request and staging acceptance package to P1-A Sections 17.12–17.13.

**Disposition:** D-020 remains OPEN; WorkOS remains conditional preferred candidate for evaluation, Auth0 remains credible but has explicit public-cloud recovery and region-control constraints. No vendor outreach, account, procurement, contract, paid plan, staging connection, code, dependency, environment, deployment or production action performed or authorised.


## D-020 vendor-neutral evaluation worksheet created — 2026-12-06

- [x] Created `docs/product-vision/P1_A_IDENTITY_PROVIDER_EVALUATION_WORKSHEET.md`.
- [x] Consolidated mandatory provider eligibility gates and evidence ownership/review responsibilities.
- [x] Added D-021 A1/A2/A3 and SSO positive/negative acceptance cases.
- [x] Added D-014 multi-instance session/cache/stream revocation acceptance cases.
- [x] Added like-for-like 12-/36-month commercial input schedule and non-compensable decision rule.
- [x] Cross-referenced worksheet from P1-A architecture and roadmap.

**Next prerequisite:** Product owner must establish the internal ContractLens sizing/service scenario before comparable provider quotations can be meaningfully requested. No vendor outreach, account, contract, procurement, paid plan, staging connection, source, dependency, environment, deployment or production action is authorised. D-020 remains OPEN; no provider selected.


## Target-market priority confirmed — 2026-12-06

- [x] Confirmed combined target market: small law firms, mid-sized organisations and large enterprises.
- [x] Recorded mid-sized organisations and large enterprises as the primary commercial/planning emphasis.
- [x] Retained small law firms as an in-scope secondary segment.
- [x] Added segment profiles and a separate sizing-input framework to the identity-provider evaluation worksheet.
- [ ] Obtain approved numeric sizing assumptions for each segment; MAU, organisation counts/growth, SSO/SCIM, passkey/MFA adoption, domains, audit volume, support/SLA and region remain TBD.

**Decision boundary:** Market priority is qualitative only. No numeric forecast, provider selection, vendor outreach, staging connection, procurement, implementation or production change is authorised. Common security and tenant-isolation requirements remain mandatory for all segments.


## Capacity-led 12-month customer target — 2026-12-06

- [x] Product owner directed ContractLens to target the greatest customer volume it can sustainably support rather than choosing an arbitrary fixed organisation-count cap.
- [x] Preserved the approved segment mix: small law firms remain in scope; mid-sized organisations and large enterprises are the primary commercial emphasis.
- [x] Defined the target as a measured sustainable operating envelope, constrained by peak/concurrent MAU, tenant/identity limits, onboarding throughput, support capacity, database/storage/document/AI throughput and cost, audit obligations, security/privacy, availability, recovery and regional requirements.
- [ ] Establish numeric 12-month organisation and MAU ceilings from measured capacity, peak-load tests, operating budget, service commitments and approved unit economics.
- [ ] Calculate segment-specific base/peak profiles, identify the binding bottleneck and include operational headroom.

**Status:** Direction approved; numeric capacity remains NOT SET. “The most it can” is not an unlimited-capacity claim, numeric forecast, revenue projection or authorisation to increase infrastructure spend, procure services, contact vendors, connect staging providers or change production. D-020 remains OPEN; no identity provider selected.


## Sustainable-capacity measurement plan — 2026-12-06

- [x] Added separate low/typical/peak workload profiles for small law firms, mid-sized organisations and large enterprises.
- [x] Defined required measurement dimensions: application/API, database, document processing, AI/provider quotas, identity/SSO/SCIM, storage/egress, audit, onboarding, support, resilience/security and unit economics.
- [x] Defined the ceiling as the tightest binding technical, operational or financial constraint, validated against a combined mixed-segment workload and an explicitly approved headroom reserve.
- [x] Separated technical, operational, financial ceilings and the proposed 12-month acquisition target.
- [x] Added a staged evidence sequence and required exit evidence; unavailable plan/usage/monitoring values remain UNKNOWN.
- [ ] Complete read-only architecture, quota, observability and cost inventory.
- [ ] Approve representative segment workload assumptions.
- [ ] Obtain separate authorisation before any isolated load test or test-environment changes.
- [ ] Produce measured bottleneck/capacity report and obtain product-owner approval of numerical target.

**Status:** Design/evidence plan recorded. No numeric capacity or headroom is invented. No production load test, quota increase, plan upgrade, vendor outreach, procurement, infrastructure or application change authorised. D-020 remains OPEN.


## Initial read-only capacity inventory — 2026-12-06

- [x] Confirmed Vercel team and ContractLens project identity from read-only metadata.
- [x] Recorded Next.js framework and Node.js 24.x project runtime setting.
- [x] Queried project-view Vercel integration configurations; none were returned in that view (does not disprove other Marketplace resources).
- [x] Queried Vercel AI Gateway usage for 30 days; no project usage rows were returned (does not establish absence of direct/non-Gateway AI use).
- [ ] Establish live MAU/concurrency/traffic and application request metrics.
- [ ] Establish database plan/resource limits, connections, query latency, storage and growth from authoritative database metrics.
- [ ] Identify direct AI providers and obtain non-secret quotas, usage and cost metadata.
- [ ] Establish document pipeline volumes, audit-event rates, storage/egress, monitoring and support/onboarding throughput.

**Status:** Initial read-only inventory PARTIAL. Empty query results remain scoped to their specific reporting surfaces and are not treated as zero usage. No secret values were retrieved; no settings, deployment, plan, integration or production resource was changed.


## Database and AI-provider inventory — 2026-12-06

- [x] Identified Prisma Postgres as the connected database integration and confirmed its resource status, region and project linkage from read-only resource metadata.
- [x] Recorded the reported Free plan allowances: 100,000 database operations/month and 500 MB total storage.
- [x] Recorded the dated usage snapshot: 14 operations on 2026-12-05; 14 operations in the billing period through 2026-12-05. Not extrapolated.
- [x] Inspected application source and identified direct Google Gemini integration via `@google/genai`.
- [x] Confirmed environment-variable names and deployment targets with decryption disabled; no values retrieved.
- [ ] Obtain Prisma Postgres storage-used, connection, query latency/throughput, peak load and recovery metrics.
- [ ] Obtain Google Gemini API request/token/model usage, quota/rate limits and billing/cost data from an authorised provider reporting surface.
- [ ] Repair or replace the Vercel observability query path before using request/function metrics.
- [ ] Establish Vercel platform charges through an authoritative billing surface; current billing-charge endpoint returned `costs_not_found`.
- [ ] Correlate provider metrics with application MAU, concurrency, document and analysis workload.

**Status:** Provider identity and plan limits established; performance, demand and AI unit economics remain UNKNOWN. Empty AI Gateway results are not treated as zero direct Gemini usage. No secrets, provider configuration, plans, deployments or production resources were changed.


## Provider evidence correction and access boundary — 2026-12-06

- [x] Corrected the Prisma Postgres Free-plan storage allowance to **2 GB total** using the full resource billing-plan metadata; the earlier 500 MB figure is withdrawn.
- [x] Reconfirmed the 100,000 monthly database-operation allowance and the dated 14-operation usage snapshot.
- [x] Rechecked project-scoped Vercel AI Gateway usage for 2026-11-29 through 2026-12-07 UTC; no rows/series returned. This does not measure direct Google Gemini use.
- [x] Checked team Observability Plus configuration; API reports that Observability Plus is not enabled. The attempted request/function query returned HTTP 400.
- [ ] Obtain authoritative Prisma Postgres storage-used, connection, query latency/throughput and recovery evidence.
- [ ] Obtain Google Gemini request/token/model usage, quota/rate-limit and billing evidence through an authorised provider reporting surface.
- [ ] Obtain Vercel request/function metrics without enabling paid features; otherwise record the plan/access limitation and request owner-supplied aggregate evidence.
- [ ] Correlate measured traffic, database and AI consumption with segment workload profiles.

**Status:** Provider identities and contractual plan allowances are known; actual performance and direct Gemini usage remain UNKNOWN. No paid feature was enabled, no provider was connected, no secrets were read, and no production resource was changed.


## Application-side capacity telemetry inspection — 2026-12-06

- [x] Inspected Prisma client/adapter setup, Gemini client, upload and AI API routes, and package scripts at the recorded `main` baseline.
- [x] Confirmed no explicit Prisma pool sizing/timeouts in `lib/prisma.ts`; effective defaults and runtime connections remain UNKNOWN.
- [x] Confirmed no structured request/database timing, concurrency, workload-size or Gemini token-usage aggregation in the inspected routes.
- [x] Confirmed document extraction/chunking/persistence is synchronous in the upload request path; no durable queue/worker evidenced there.
- [ ] Obtain owner-supplied/authorised non-secret Prisma and Gemini usage exports.
- [ ] Obtain any existing Vercel request/function aggregate report available without enabling Observability Plus.
- [ ] If existing reports cannot supply workload dimensions, prepare a separate telemetry design proposal for approval before implementation.

**Disposition:** Application-side measurement gaps are now evidenced. No source, dependency, logging, database pool, queue, environment, deployment or production changes were made.


## Provider dashboard paths and plan discrepancy — 2026-12-06

- [x] Cross-checked Prisma's public metrics documentation: average query duration, response size, egress, operations and cache utilisation are documented in Prisma Console.
- [x] Recorded discrepancy: live linked Vercel resource metadata reports 100,000 monthly operations; current general Prisma Postgres docs describe 200,000 on Free. Keep the live resource-specific figure provisional pending confirmation in the linked resource billing view.
- [x] Identified Google AI Studio Dashboard > Usage as the direct Gemini usage evidence path; actual ContractLens project usage remains unverified.
- [x] Corrected Vercel distinction: basic Observability is available on all plans; Observability Plus adds advanced metrics/query engine and longer retention. Team Plus configuration is not enabled.
- [x] Read-only runtime-log grouping over the latest 30 minutes returned no application log events for Production or Preview. This is not request traffic telemetry and must not be interpreted as zero requests.
- [ ] Obtain Prisma Console database metrics and linked-resource billing allowance confirmation.
- [ ] Obtain Google AI Studio usage, rate-limit and billing views for the project/key used by ContractLens, without disclosing API keys.
- [x] Review available dashboard evidence supplied in this pass; close further UI navigation and retain unavailable metrics as UNKNOWN.


## Gemini usage and application resilience evidence — 2026-12-06

### Completed in this evidence pass
- [x] Recorded the supplied 28-day Gemini API dashboard snapshot: Free tier; 15 requests; 9,842 input tokens; 4,595 output tokens; Gemini 3.5 Flash Lite in the model panels. The API Errors panel displayed “No data available”; this is not a zero-error result.
- [x] Completed a read-only scan of 22 tracked TypeScript/JavaScript source files and targeted inspection of Gemini configuration and chat, multi-chat, comparison and research handlers.
- [x] Confirmed no application token accounting or structured request-duration/latency telemetry in the inspected source. The Date.now() match is a 15-second duplicate-generation guard.
- [x] Classified the different fallback/timeout behaviours and identified a multi-chat stream-error path that can return before updating the pre-created assistant message.
- [x] Recorded the dashboard/source findings in the capacity worksheet, roadmap and P0 risk register. No application code or local checkout was changed.

### Verified / not verified
- **Verified:** aggregate Gemini API consumption for the supplied 28-day window; direct Google GenAI SDK integration; inspected route-level fallback and timeout behaviour.
- **Not verified:** peak RPM/TPM/RPD and limits, API error rate, latency percentiles, deployed Production model value, provider cost, per-feature token use, and sustainable customer capacity.
- **Disposition:** Gemini usage evidence is PARTIAL; Gemini capacity remains UNVERIFIED. Do not extrapolate the 15-request observation into a forecast or capacity ceiling.

### Next authorised task
Validate the qualitative customer workload hypotheses in `docs/product-vision/P0_CAPACITY_WORKLOAD_PROFILES.md` through customer discovery or owner-supplied evidence. Obtain product-owner approval of the three segment profiles and proposed mixed-segment scenario before assigning numeric workload assumptions. Keep the Vercel dashboard-navigation/export pursuit closed. No telemetry implementation, load test, provider/quota/plan change or production action without separate explicit approval.

### Do not touch
No application source, local working copy, instrumentation, dependencies, schema/migrations, secrets, provider connections, billing/plan changes, quotas, load tests, deployments or production settings.

### Vercel observability follow-up — 2026-12-06
- [x] Queried existing Production runtime-error clusters for the latest 24 hours: one PostgreSQL SSL-mode alias warning group, 12 occurrences across 4 users, route /api/documents. Classified as compatibility warning, not confirmed application failure.
- [x] Queried Production and Preview runtime-log groupings for the latest 30 minutes: no rows returned. These are log events, not request totals; do not infer zero traffic.
- [x] Attempted a read-only project request-count Observability query: HTTP 400, no metrics returned; cause unresolved.
- [x] Close the standard Vercel dashboard/export pursuit for this evidence task; keep request volume, Function duration/TTFB and External API activity UNKNOWN.

### Vercel Observability entitlement confirmation — 2026-12-06
- [x] Corrected the initial project-scope shape and retried using `{ type: "project", ownerId: teamId, projectIds: [projectId] }`.
- [x] Confirmed Vercel returns HTTP 402 `payment_required`: Observability Plus is required for Query API execution on team `perdurabo` (Pro/Enterprise). The earlier HTTP 400 was the malformed initial request, not the final blocker.
- [x] Attempted six read-only Production metrics for 2026-11-08–2026-12-06 UTC: request count, function invocation count by route, function duration p95, TTFB p95, external API request count and external API duration p95. All were blocked; no metric values returned.
- [x] Close further dashboard/export pursuit for this evidence task; leave unavailable traffic and latency values UNKNOWN.
- [ ] Do not upgrade, purchase, alter settings, create drains/monitors, install CLI tools, or add instrumentation as part of this task.

### Seven-day Vercel runtime-warning scope follow-up — 2026-12-06
- [x] Recheck latest seven-day runtime-error groups: one PostgreSQL SSL-mode compatibility warning group, 23 occurrences, 5 affected users, routes `/api/chat`, `/api/chat/multi` and `/api/documents`; last seen 2026-12-05T22:37:13Z.
- [x] Recheck latest 30-minute Production and Preview runtime logs: no rows returned. Do not interpret bounded log absence as zero traffic or complete logging coverage.
- [ ] Keep request volume, latency, concurrency and database saturation UNKNOWN pending authorised aggregate evidence.
- [ ] Do not change database connection settings or inspect connection-string secrets as part of this task.

### Production Functions dashboard evidence — 2026-12-06
- [x] Capture user-provided Production → Functions dashboard readings for Last 12 hours: Compute Model Fluid; Active CPU P75 320 ms; average memory 242 MB / 2.05 GB; CPU Throttle P75 5.2%; one matching `/api/documents` route entry.
- [ ] Do not classify the additional 320 ms route-result value as duration/TTFB until its column heading is confirmed; copied screen layout also shows `Cold Start % 100%` with ambiguous label/value association.
- [ ] Keep project-wide request volume, peak concurrency, all-route latency, external API activity and sustainable customer ceiling unverified.

### `/api/documents` route-detail clarification — 2026-12-06
- [x] Clarify 320 ms: Active CPU P75, not request duration/TTFB.
- [x] Record visible route metrics: average memory 242 MB / 2.05 GB; CPU Throttle P75 5.2%; Cold Start 100%; TTFB P75 has no visible numeric value.
- [x] Record External APIs panel: no results for this route/window; this is not proof of zero external API calls.
- [ ] Keep cold-start sample size/interpretation and isolated `9m` string unclassified; no reliable context is visible.
- [ ] Keep route request volume, peak concurrency, project-wide latency and sustainable ceiling unverified.

### Production CDN Requests dashboard evidence — 2026-12-06
- [x] Capture Production → CDN Requests, Last 12 hours: chart says `No data in this time range`; Routes/Paths table nevertheless has entries.
- [x] Record visible rows: `/favicon.ico` (`1`, `0%`), `/api/documents` (`1`, `0%`), multiple Next.js static assets (`1`, `100%`); table page 1 of 2.
- [ ] Do not interpret numeric columns because their headings are absent from the text capture; do not treat partial rows as total request counts. Preserve chart/table discrepancy.
- [x] Close further dashboard navigation; retain project-wide Function invocations, concurrency and latency as UNKNOWN / UNVERIFIED.


### Vercel dashboard-navigation closure — 2026-12-06
- [x] Closed the dashboard-navigation attempt after repeated return attempts left the Functions view filtered to `/api/documents`; no visible clear control was available. No further dashboard navigation or export chase is requested in this evidence task.
- [x] Retained the confirmed `/api/documents` Production route-detail readings (Last 12 hours): Active CPU P75 320 ms; average memory 242 MB / 2.05 GB; CPU Throttle P75 5.2%; Cold Start 100% displayed; TTFB P75 label with no visible numeric value; External APIs panel shows no results for this route/window.
- [x] Classified 320 ms as Active CPU P75, not request duration/TTFB. Cold-start sample size/interpretation remains unknown; no External APIs results does not prove zero external API calls.
- [ ] Keep project-wide Function request volume, peak concurrency, overall latency/TTFB, `/api/chat` and `/api/chat/multi` route performance, external API activity and sustainable customer capacity UNKNOWN / UNVERIFIED. Do not infer zero traffic.
- [x] No application/source, instrumentation, deployment, plan, billing or account-setting changes made.

### Capacity evidence synthesis and blocking gaps — 2026-12-06
- [x] Consolidated the supplied Gemini 28-day usage snapshot, Prisma Console/project readings, Vercel `/api/documents` route detail and CDN screenshot into one evidence-limited capacity assessment.
- [x] Preserved key qualifications: Gemini `No data available` is not zero errors; Prisma 0 ms/0.00 ms dashboard values are not proof of zero latency/load; Prisma operation allowances conflict (100,000 vs 200,000); Vercel 320 ms is Active CPU P75, not request duration; empty External APIs results do not prove zero calls.
- [x] Closed Vercel dashboard-navigation/export pursuit under this task.
- [ ] Keep technical, operational and financial capacity ceilings, numeric 12-month customer target, peak concurrency, provider quotas/costs and representative segment workload profiles UNVERIFIED until supported by evidence.
- [x] No production load test, paid upgrade, provider/account change, instrumentation, application source or deployment change made.

## Representative customer workload profiles and synthetic scenarios — 2026-12-06

- [x] Created `docs/product-vision/P0_CAPACITY_WORKLOAD_PROFILES.md` with qualitative workload profiles for small law firms (secondary), mid-sized organisations (primary) and large enterprises (primary).
- [x] Generated explicitly synthetic low/typical/peak per-organisation assumptions for provisioned and active users, concurrency, monthly document uploads, pages/file sizes, AI feature operations, token budgets, source-payload growth, onboarding effort and support-ticket demand.
- [x] Added the machine-readable model `docs/product-vision/P0_CAPACITY_WORKLOAD_SCENARIOS.json`.
- [x] Added an illustrative 2-small / 5-mid-sized / 3-enterprise mixed portfolio, including derived user, concurrency, document, AI-token and gross source-payload totals.
- [x] Marked all generated values SYNTHETIC and UNVALIDATED—not customer evidence, market benchmarks, forecasts, approved service levels, load-test approval or capacity certification.
- [x] Complete the first sensitivity analysis; record enterprise workload concentration, low-to-peak multipliers, AI feature-mix effects, page-volume scenarios and unquantified financial inputs in `P0_CAPACITY_SENSITIVITY_ANALYSIS.md` and `.json`.
- [ ] Obtain product-owner approval before using the scenarios as formal non-production load-test inputs; any load test requires separate explicit approval.
- [ ] Replace synthetic assumptions with measured or customer-supplied evidence when available, preserving source, period, owner and confidence.
- [ ] Prepare a separate telemetry design proposal if existing evidence cannot measure required workload and performance dimensions. Do not implement instrumentation under this task.
- [ ] Keep technical, operational and financial ceilings and the 12-month acquisition target NOT SET until measured evidence, verified quotas/costs, approved headroom, service commitments and unit economics support a decision.

**Boundaries:** Vercel dashboard navigation/export remains closed. No application source, local checkout, instrumentation, dependency, schema/migration, provider connection, secret, quota, billing/plan, procurement, production setting, deployment or load-test changes are authorised.


### Synthetic capacity sensitivity analysis — 2026-12-06
- [x] Completed arithmetic sensitivity analysis over the generated low/typical/peak scenarios; all results remain classified as synthetic and unvalidated.
- [x] Identified the synthetic enterprise-heavy portfolio concentration: enterprises contribute approximately 85–92% of technical workload totals and approximately 69% of onboarding/support volume.
- [x] Calculated segment low-to-peak multipliers, page-volume scenarios and AI feature-mix token contributions; documented why operation counts alone are insufficient.
- [x] Recorded dominant measurement priorities: AI demand/feature mix; document ingestion/extraction; concurrency and tenant fairness; support/onboarding; storage, identity, audit and egress.
- [x] Deliberately left financial sensitivity unmonetised because verified provider prices, actual unit consumption and fully loaded operating costs are absent.
- [ ] Prepare a telemetry and non-production validation design for separate review/approval. Implementation and execution are not authorised.
- [ ] Keep technical, operational and financial ceilings and the 12-month acquisition target NOT SET until measured evidence, verified quotas/prices, service commitments and approved headroom support decisions.

**Boundaries:** synthetic assumptions remain unvalidated. No load test, telemetry implementation, source/local checkout change, provider/quota/plan change, procurement, production setting or deployment is authorised. Vercel dashboard-navigation/export remains closed.


### Telemetry and non-production validation design — 2026-12-06
- [x] Prepared `P0_TELEMETRY_NONPRODUCTION_VALIDATION_DESIGN.md` for separate product-owner review.
- [x] Specified evidence classifications/provenance, required metric and event domains, privacy/redaction, bounded cardinality, sampling, telemetry failure handling, access and proposed retention.
- [x] Reconciled current Gemini, Prisma, Vercel and application-source evidence gaps; preserved unknowns and the closed Vercel dashboard-navigation/export boundary.
- [x] Defined isolated non-production safeguards, staged validation gates, workload families, stop conditions and required evidence outputs.
- [ ] Obtain product-owner approval of the telemetry design before any implementation proposal.
- [ ] Obtain separate explicit approval for instrumentation implementation, if desired.
- [ ] Obtain separate explicit approval of a specific non-production test plan and its execution; no load test is currently authorised.
- [ ] Keep technical, operational and financial ceilings and the 12-month acquisition target NOT SET until measured evidence, verified quotas/prices, approved headroom, service commitments and unit economics support decisions.

**Boundaries:** design only. No instrumentation, source/local checkout change, dependency, schema/migration, queue/worker, database, provider/identity connection, secret, quota, billing/plan, procurement, infrastructure, production setting, deployment or test execution is authorised. Vercel dashboard-navigation/export remains closed.


### Telemetry design approval and implementation proposal — 2026-12-06
- [x] Recorded product-owner approval of `P0_TELEMETRY_NONPRODUCTION_VALIDATION_DESIGN.md` as a design baseline only.
- [x] Prepared `P0_TELEMETRY_INSTRUMENTATION_IMPLEMENTATION_PROPOSAL.md` with source-specific candidate touchpoints, staged implementation boundaries, metrics catalogue, privacy controls, test requirements, compatibility preflight and rollback.
- [x] Mapped candidate instrumentation boundaries to the inspected documents, single-chat, multi-chat, compare and research routes and shared Gemini client on `main`; recorded inspected blob identifiers.
- [ ] Obtain separate explicit approval for exact instrumentation stage(s) before any source edit, dependency, configuration or pull request.
- [ ] Complete read-only compatibility preflight, including inspection of version-matched Next.js 16.3.6 documentation from the installed package as required by root `AGENTS.md`, before any code is written.
- [ ] Verify SDK streaming usage-metadata semantics before considering AI token instrumentation (I4).
- [ ] Obtain separate approval for any non-production deployment or test execution.

**Boundaries:** approval of the telemetry design is not implementation approval. No source/local checkout change, dependency/lockfile change, schema/migration/database action, queue/worker, provider/telemetry vendor connection, secret, quota, billing/plan, procurement, infrastructure, deployment, production setting or test execution is authorised. Vercel dashboard-navigation/export remains closed.


### I0 compatibility preflight — 2026-12-06
- [x] Re-fetched the application source and configuration from `main`; reconfirmed source commit `9d1e4a5ff300920fcd28cf28b838cab795c88c8f` during review.
- [x] Inspected root `AGENTS.md`, package manifest/lockfile, TypeScript config, Next config, target API handlers and shared document/Gemini utilities read-only.
- [x] Confirmed Next.js 16.3.6, Next engine requirement `>=20.9.0`, lockfile `@types/node` 20.19.43 and TypeScript 5.9.3; exact installed Node runtime remains unverified.
- [x] Checked the inspected source paths for existing instrumentation/observability and deployment configuration; no existing application telemetry layer was found in those inspected locations.
- [ ] Inspect the exact version-matched guide under local `node_modules/next/dist/docs/` as required by root `AGENTS.md`; GitHub-only access cannot satisfy this requirement.
- [ ] Verify exact runtime version and confirm a dedicated non-production environment, isolation boundary, provider budget and named operator.
- [ ] Complete I0 exit review before starting I1–I3 implementation.

**Disposition: I0 PARTIALLY COMPLETE / BLOCKED.** I1–I3 remain within approved scope but have not started. No code, dependency, configuration, database, environment, deployment or test changes were made. The modified local checkout remains untouched. Vercel dashboard-navigation/export remains closed.


## Telemetry I0 preflight evidence update — 2026-12-06

The user supplied read-only local evidence confirming Node.js `v22.17.0` and installed Next.js `16.3.6`, matching the repository lockfile. The installed version-matched App Router instrumentation guide, instrumentation file-convention guide and Route Handlers guide were reviewed. This closes the previously outstanding local runtime and repository-mandated documentation checks. The documented constraints include one-time awaited server registration, runtime-specific imports via `NEXT_RUNTIME`, async `onRequestError` reporting that is awaited, safe narrowing of unknown errors, and explicit privacy-safe metadata allowlisting.

The multi-document stream excerpt identifies an early controller-close/return branch before later persistence code; full lifecycle inspection is required before I2 so cancellation, provider failure and normal completion are distinguished without changing persistence behaviour. Other supplied compare/research excerpts are partial windows only.

**Current telemetry status:** I0 local compatibility/documentation checks verified; I0 overall remains BLOCKED pending evidence of a dedicated isolated non-production environment, data boundary, provider/resource budget and named operator, plus final implementation-specific compatibility/rollback record. I1–I3 have not started. No source, dependency, configuration, database, test, environment or deployment changes were made. Local checkout remains untouched.


## Telemetry source lifecycle review — 2026-12-06

Read-only review of the complete relevant route lifecycle sections at source commit `9d1e4a5ff300920fcd28cf28b838cab795c88c8f` is recorded in the implementation proposal. Single-chat provider errors can be represented as stopped/interrupted; multi-chat provider errors close before assistant-message persistence and may leave a blank pre-created assistant record; research request aborts and failed writes share a close flag, and abort does not itself cancel an in-flight provider operation. Comparison is non-streaming. Upload has distinct synchronous validation, buffering, extraction, chunking and transaction stages.

These are observations, not fixes. Instrumentation must distinguish terminal causes without changing message persistence, stream payloads, upload status transitions, provider fallback or request behaviour. The proposal now records runtime compatibility, privacy allowlists, failure isolation and rollback controls. No tests or application changes were made.

**I0 status:** local Node/Next/docs and source lifecycle/compatibility/rollback reviews complete. I0 remains BLOCKED pending a verified isolated non-production environment/data boundary, provider/resource budget and named operator. I1–I3 remain unstarted.


## Telemetry I0 remote Vercel environment evidence — 2026-12-06

Read-only Vercel API inspection established that the linked `contract-lens` project has READY Preview deployment records for `product/enterprise-platform-vision` and READY Production deployment records for `main`. The project Node.js setting is `24.x`, while the local PowerShell runtime is `v22.17.0`; Vercel documents 24.x as supported. The source manifest has no `engines` override and Next.js 16.3.6 declares `>=20.9.0`. Exact deployed Node patch remains unverified.

The environment metadata returned distinct Preview and Production `GEMINI_API_KEY` entries, but the secret values were not accessed, so credential distinctness remains UNKNOWN. `GEMINI_MODEL` exists only in Production. The three integration-managed database variables `DATABASE_URL`, `POSTGRES_URL` and `PRISMA_DATABASE_URL` each have one record targeting both Preview and Production; no separate Preview database value is evidenced. The project has zero custom environments. Thus Preview deployments exist but are NOT isolated from Production at the database-configuration level.

No provider spend cap or named operational owner was established. A Vercel AI Gateway budget would not govern the application's direct Google Gemini SDK calls. Provider-side caps and an accountable operator remain open. **I0 remains BLOCKED; I1–I3 have not started.** Do not use the current Preview environment for telemetry tests or synthetic load while its database configuration is shared with Production. No decrypted values, code, dependencies, settings, databases, tests or deployments were changed. Local modified checkout remains untouched; Vercel dashboard-navigation/export remains closed.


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


## Gemini Preview/Production project identity confirmation — 2026-12-06

The user confirmed that the Preview and Production Gemini API keys both belong to the same Google Cloud project: project ID `gen-lang-client-0290302748`, project number `185366950024`. These are two identifiers for one project. This supersedes the earlier UNKNOWN provider-project identity status. No API key value was requested, decrypted or shared.

**Tracker impact:** Gemini project-level quota isolation is **CONFIRMED ABSENT** between Preview and Production. Separate Vercel environment-variable records/API keys do not isolate project-level quotas. A separate provider project and independently governed credentials/quota/billing controls are required before Preview telemetry validation or synthetic provider traffic. The Preview/Production database variables also remain shared, and the named operator/stop authority and explicit resource/provider caps remain unverified.

**Disposition:** I0 remains BLOCKED; I1–I3 remain unstarted. No code, dependencies, configuration, provider settings, credentials, database, tests, environments or deployments were changed. The modified local checkout remains untouched.


## P1-A Section 25 approval — 2026-12-06

- [x] Product owner approved the four-level data classification scheme and Confidential default for customer content/derived artifacts.
- [x] Product owner approved no-training-by-default for third-party general-purpose AI processors absent explicit customer opt-in under reviewed contractual terms.
- [x] Product owner approved the customer-content retention principle, separate from D-022 audit retention.
- [x] Product owner approved scoped legal holds, tenant-scoped exports, deletion verification and backup tombstone/hold reapplication requirements.
- [ ] Define exact retention periods, termination/export windows, deletion SLAs and backup-expiry cycles after legal/privacy and provider terms review.
- [ ] Validate processor-specific training/use, retention, region, subprocessor and deletion commitments before enabling each processor.

**Disposition:** Section 25 and its acceptance criteria are APPROVED as design policy. No provider, contract, implementation, source/schema/data, environment, deployment or production change is authorised. P1-A remains open on D-020 and final architecture/acceptance traceability and Design 1.0 approval. P0 remains frozen.


## D-020 session revocation and exact-stack evidence update — 2026-12-06

- [x] Reviewed official WorkOS Sessions API, session events, AuthKit session and Next.js SDK documentation.
- [x] Reviewed official Auth0 JWT access-token invalidation, refresh-token revocation/back-channel logout and Next.js 16 SDK v4 guidance.
- [x] Recorded the comparative implications in provider worksheet Section X and P1-A Architecture Section 17.18.
- [ ] IDP-05: run ContractLens multi-instance revocation, cache-expiry and active stream/download denial acceptance tests; obtain any applicable written provider commitment.
- [ ] IDP-10: run bounded exact-stack compatibility tests on Next.js 16.3.6 and actual Vercel topology across proxy, route handlers, Server Actions, cookies/headers, streaming, preview domains, caching and failure paths.
- [ ] IDP-13: obtain complete provider recovery/factor-reset evidence and verify no provider recovery path bypasses D-018 organisational ownership checks.

**Disposition:** IDP-05 OPEN / OPEN; IDP-10 OPEN / OPEN; IDP-13 OPEN / OPEN. WorkOS has a documented session API/event path; Auth0 JWT access tokens remain valid until expiry and refresh-token revocation is eventually consistent. Neither provider's public docs prove ContractLens D-014 latency bounds. Both document a Next.js 16 integration path, but exact-stack acceptance remains untested. D-020 remains OPEN and no provider is selected. No vendor outreach, account, procurement, contract, implementation, source/schema/dependency, secret/environment, deployment or production change is authorised. P0 remains frozen.


## P1-A D-020 account recovery evidence — 2026-12-06

Completed a public official-documentation review of WorkOS/AuthKit password recovery, MFA factor removal and passkey administration, and Auth0 password reset, recovery codes, MFA reset and support-mediated recovery. Findings are recorded in provider worksheet Section 8, architecture Section 17.19 and the D-020 Decision Log addendum.

Key distinction: provider credential recovery cannot grant or restore ContractLens tenant ownership, membership or authority. D-018 remains independent. WorkOS documents password-reset session revocation but its reviewed public docs do not establish a complete built-in lost-factor recovery-code journey; Auth0 documents recovery codes and support-mediated MFA reset, but recovery-code login does not automatically re-enroll MFA and password reset may leave the app-local session active unless ContractLens clears it.

**Current affected gate statuses:** IDP-02 PARTIAL/PARTIAL; IDP-03 PARTIAL/PARTIAL; IDP-05 OPEN/OPEN; IDP-13 OPEN/OPEN. D-020 remains OPEN; no provider selected. Public evidence review is not a substitute for written provider commitments or isolated staging tests. Vendor outreach and staging tests remain unauthorised. P0 remains frozen.


## P1-A D-020 evidence ownership and closure sequencing — 2026-12-06

Consolidated the remaining D-020 work into a per-gate evidence ownership register. The worksheet now distinguishes provider-only written commitments (SSO assurance semantics, recovery/reset proofing, revocation/event/token behaviour, residency/subprocessors, DPA/AI/deletion terms, backup/restore/portability, SLA/support and comparable B2B pricing) from ContractLens-only acceptance tests (A1 token validation, A2/A3 binding/freshness, tenant isolation, D-014 local denial, D-018 bypass rejection, identity-link uniqueness, exact-stack compatibility and restore/export).

A vendor question set and closure sequence are recorded in worksheet Section 9 and architecture Section 17.20. **No vendor outreach is authorised**; no questionnaires, emails, support tickets or procurement enquiries may be sent. Staging tests require separate approval and an isolated environment. D-020 remains OPEN; no provider selected. P0 remains frozen.


## P1-A tenant-isolation source traceability review — 2026-12-06

Read-only inspection of the authoritative `main` source baseline confirmed the Prisma schema has only Document, DocumentChunk, Chat, Message and Citation models and no identity/tenant/workspace/membership/permission model. The eight current API handlers in the P1-A enforcement map contain no visible principal/session/membership/tenant/permission enforcement. Unscoped operations were confirmed in document listing/upload/read/delete, chat history/generation/stop, multi-document analysis, comparison and research. The single-chat handler does not explicitly validate that a supplied chat belongs to the requested document; Citation's independent foreign keys do not prove message/document source-context consistency.

Architecture Section 17.21 and worksheet Section 10 now record the source evidence, target controls and mandatory IDP-06 negative-test matrix. This is source inspection only, not a penetration test or proof of live production exposure. Hosting-side controls remain unknown. No tests were run and no source/schema/database/configuration/environment/provider/deployment changes were made.

**IDP-06 remains OPEN for both candidates.** The principal remaining design ambiguity is whether WorkspaceMembership is mandatory or workspace access inherits from organisation membership under an explicit policy. This must be decided before implementation. P0 remains frozen; this work is P1-A design/evidence review only.


## P1-A D-025 role/action matrix consistency review — 2026-12-06

Completed a design traceability review of D-025 against tenancy, resource ownership, internal/external sharing, D-016 audit, D-017 privileged support, D-018 recovery and D-023 derived lineage. Detailed findings and acceptance cases are recorded in architecture Section 17.22 and provider worksheet Section 11.

**Historical review finding:** D-025's Admin membership wording and RA-02–RA-07 specification gaps were resolved by explicit product-owner approval of RA-01–RA-07. See the approved resolution record immediately below and architecture Sections 17.23–17.24. This pre-approval finding is superseded; it is not a current blocker. D-025 remains approved and unchanged. No source/schema/database/provider/environment/deployment changes or tests were performed. P0 remains frozen.

## P1-A RA-01–RA-07 resolutions — product-owner approved — 2026-12-06

The product owner explicitly approved the complete resolution package for all seven role/resource-access clarifications. Sections 17.23–17.24 of the architecture are now normative approved policy. Detailed policy and acceptance evidence are in architecture Section 17.23 and provider worksheet Section 12.

- RA-01: narrow Admin membership administration; no creation/invitation or privilege elevation by implication.
- RA-02: derive one default workspace from active organisation membership for the initial D-007 release.
- RA-03: workspace is an eligibility boundary, not blanket document read; explicit document-access defaults approved.
- RA-04: external document read is in-app rendered view only; no binary download/export or derived resources.
- RA-05: Owner-issued exact-capability, scoped, expiring, audited, A2-protected, non-transitive delegation.
- RA-06: separate JIT support grant with ticket, named operator, separate approver, Owner approval for content, read-only scope and 60-minute maximum.
- RA-07: narrowly defined legal/active-incident exceptional support procedure with two platform approvers, strict scope, audit, notification and post-event review.

**Status:** APPROVED by explicit product-owner decision on 2026-12-06. D-025 remains approved and unchanged. D-020 remains OPEN. No source/schema changes, tests, vendor outreach or production actions. P0 remains frozen.

## P1-A consolidated authorization model and final consistency review — 2026-12-06

Completed a design-level consolidation and cross-check of the approved RA-01–RA-07 resolutions against D-007, D-008, D-014–D-018, D-021–D-023 and D-025. Architecture Section 17.24 and worksheet Section 13 record the consolidated authorization decision sequence, principal boundaries, capability separation, A2/A3 assurance, revocation and final findings.

**Result:** Final authorization-policy consistency pass after explicit product-owner approval of RA-01–RA-07. No direct policy contradiction remains. D-021 A3 step-up is now explicitly required for routine and exceptional platform-support access; customer Owner approval and platform dual control remain separate requirements.

**Not complete:** D-020 provider selection/evidence remains OPEN; the consolidated P1-A Design 1.0 baseline awaits complete-design approval. No implementation or tests were performed. P0 remains frozen.


## P1-A Design 1.0 consolidation and RA approval — 2026-12-06

- [x] Product-owner approval recorded for RA-01–RA-07; architecture Sections 17.23–17.24 and worksheet Sections 12–13 are normative.
- [x] Account-linking policy (Section 24) and data-classification/customer-content lifecycle policy (Section 25) reconciled as APPROVED, not open decisions.
- [x] Architecture front matter, Section 12, Section 14, Section 23, and Design 1.0 exit conditions reconciled to the approved decisions and remaining D-020/P0-R02 dependencies.
- [x] Consolidated Design 1.0 baseline prepared in the P1-A architecture document and approval boundary recorded in Section 26.
- [x] Final authorization-policy consistency review completed; no unresolved policy contradiction identified across D-007–D-025.
- [ ] D-020 provider selection/evidence gates closed or bounded limitation explicitly accepted by product owner.
- [ ] Complete P1-A Design 1.0 explicitly approved.

**Current status:** Design 1.0 baseline consolidated; complete-design approval pending D-020. No implementation, tests, vendor outreach, staging connection or production changes authorised. P0 remains frozen.

## P1-A D-020 consolidated provider-evidence closure register — 2026-12-06

- [x] Reconciled all 13 IDP gates into one controlling provider worksheet Section 15 register, including evidence already reviewed, provider-written commitments, ContractLens-owned acceptance, decision owners and exit conditions.
- [x] Reconciled provider-specific statuses: WorkOS 0 PASS / 6 PARTIAL / 7 OPEN; Auth0 0 PASS / 6 PARTIAL / 7 OPEN.
- [x] Distinguished public documentation from contractual commitments and ContractLens integration/test evidence; public evidence alone does not pass a gate.
- [x] Recorded D-020 closure sequence and explicit authorisation dependencies for vendor outreach, staging/provider connections and implementation.
- [x] Obtain product-owner approval of representative workload/segment assumptions for like-for-like commercial comparison — base-case forecast approved 2026-12-06 and recorded in the controlled numeric schedule.
- [ ] Obtain separate explicit authorisation for vendor outreach before requesting written provider commitments, quotes or DPA clarifications.
- [ ] Obtain separate explicit authorisation and isolated test plan before provider connections or staging acceptance tests.
- [ ] Complete provider-owned and ContractLens-owned evidence, disposition every gate PASS/FAIL/accepted bounded exception, then present provider decision and complete P1-A Design 1.0 for explicit approval.

**Current status:** D-020 remains OPEN; no provider selected; no gate PASS. The authorised next work is read-only public evidence and internal design/assumption preparation only. No vendor outreach, staging tests, provider/account changes, implementation or production changes. P0 remains frozen.

## P1-A no-numbers provider commercial workload baseline — 2026-12-06

- [x] Created `docs/product-vision/P1_A_PROVIDER_COMMERCIAL_WORKLOAD_ASSUMPTIONS.md` as the common qualitative WorkOS/Auth0 comparison baseline.
- [x] Preserved approved segment priority: mid-sized organisations and large enterprises primary; small law firms secondary.
- [x] Defined shared identity, tenant, authentication/session, SSO, SCIM, MFA/passkey/A2/A3, domain/environment, audit, residency, support, recovery and portability assumptions.
- [x] Added qualitative routine/peak event patterns and like-for-like quote-normalisation rules.
- [x] Kept all numeric workload quantities, customer counts, MAU, connection counts, percentages, prices, budgets, forecasts and capacity ceilings unassigned.
- [x] Explicitly separated the existing unvalidated synthetic P0 numeric capacity scenarios from approved P1-A commercial assumptions.
- [x] Product owner approved the qualitative workload assumptions baseline on 2026-12-06.
- [x] Created blank controlled numeric input template `P1_A_PROVIDER_COMMERCIAL_NUMERIC_ASSUMPTIONS_SCHEDULE.md`; no numeric values populated.
- [ ] Populate numeric fields only when evidence is available and the product owner separately approves each applicable assumption.
- [ ] Obtain separate explicit authorisation before vendor outreach, quote requests, provider connections or staging tests.

**Current status:** IDP-12 remains OPEN for both providers; no quote, cost model, budget, score or provider selection. No vendor outreach, staging, provider/account changes, procurement, implementation or production activity. D-020 remains OPEN; P0 remains frozen.


## P1-A qualitative baseline approval and numeric schedule — 2026-12-06

- [x] Product owner explicitly approved the qualitative segment and workload assumptions baseline.
- [x] Recorded the approval scope and limitations in the baseline, architecture, worksheet and decision log.
- [x] Created a separately versioned blank numeric commercial assumptions input schedule.
- [x] Kept every numeric input TBD; no unsupported estimates, zeroes, budgets, forecasts or provider quotes inserted.
- [ ] Obtain evidence-backed numeric inputs and separate product-owner approval before populating the schedule.
- [ ] Obtain separate explicit authorisation before vendor outreach, quote requests, provider connections or staging tests.

**Current status:** IDP-12 remains OPEN for both providers; no quote, cost model, budget, score or provider selection. D-020 remains OPEN; P0 remains frozen.

## P1-A numeric commercial assumptions schedule — structure approved — 2026-12-06

- [x] Product owner approved the blank numeric schedule structure and its evidence-provenance/quote-normalisation controls.
- [x] Confirmed approval is limited to the template; no numeric quantities, forecasts, budgets, prices or capacity assumptions are approved.
- [x] Kept synthetic P0 capacity scenarios excluded and P0 frozen.
- [ ] Receive authorised evidence-backed or product-owner-supplied numeric inputs with definitions, units/windows, provenance and limitations.
- [ ] Obtain separate explicit product-owner approval for each proposed numeric assumption before commercial modelling.
- [ ] Obtain separate explicit authorisation before vendor outreach/quotes, provider connections or staging tests.

**Current status:** schedule structure APPROVED; numeric inputs remain TBD; quote fields NOT REQUESTED; cost totals NOT CALCULATED; IDP-12 and D-020 remain OPEN. No customer-data extraction, vendor contact, provider connection, staging test, implementation or production activity is authorised. P0 remains frozen.


## P1-A numeric evidence-intake framework — product-owner approved — 2026-12-06

- [x] Product owner approved the evidence-intake and validation process for future numeric commercial assumptions.
- [x] Required definition, unit/window, segment, source/date, calculation, limitations/confidence, named owner and separate approval recorded.
- [x] Missing values remain TBD; conflicting evidence requires reconciliation; no default zeroes.
- [x] Synthetic P0 capacity scenarios remain excluded and P0 remains frozen.
- [ ] Receive authorised evidence-backed or explicitly owner-supplied numeric values.
- [ ] Validate and reconcile each proposed value, then obtain separate explicit approval before commercial modelling.

**Current status:** intake framework APPROVED; no numeric values approved or populated. No customer-data extraction, P0 work, vendor outreach, quote requests, provider connections, staging tests, implementation or production activity authorised. IDP-12 and D-020 remain OPEN.


## P1-A customer and identity-population forecast — base case approved — 2026-12-06

- [x] Generated a 12-month segment-based customer acquisition and identity-population forecast because no customer pipeline or measured population was present in the GitHub evidence.
- [x] Product owner approved the base case for internal commercial planning: 7 new organisations (2 small law firms, 4 mid-sized organisations, 1 large enterprise).
- [x] Approved base-case month-12 new-customer cohort: 506 provisioned human identities and 279 ContractLens-defined MAU.
- [x] Recorded provisional attachment assumptions: 3 SSO-enabled organisations/production connections and 2 SCIM-enabled organisations/production connections.
- [x] Recorded the approval and provenance in `P1_A_CUSTOMER_AND_IDENTITY_POPULATION_FORECAST_DRAFT.md` and populated the approved base-case entries in `P1_A_PROVIDER_COMMERCIAL_NUMERIC_ASSUMPTIONS_SCHEDULE.md`.
- [x] Preserved conservative/stretch scenarios as unapproved sensitivities; kept observed customer baseline UNKNOWN and sustainable customer capacity NOT ESTABLISHED.
- [x] Kept P0 synthetic capacity scenarios excluded and P0 frozen.
- [ ] Revisit assumptions when authorised customer/pipeline evidence, onboarding measurements, identity population data or provider-specific billing definitions become available.
- [ ] Obtain separate authorisation before vendor outreach/quotes, provider connections, staging tests, implementation or production activity.

**Current status:** base-case planning assumptions APPROVED; confidence LOW / UNVALIDATED; no verified customer pipeline or opening customer population established. IDP-12 and D-020 remain OPEN; no provider selected; quote fields NOT REQUESTED; budget and total cost NOT CALCULATED. No customer-data extraction, vendor outreach, provider connection, staging test, procurement, implementation or production activity authorised. P0 remains frozen.


## P1-A IDP-12 workload input reconciled — 2026-12-06

- [x] Updated provider worksheet Section 15 IDP-12 evidence row with the approved base-case customer and identity quantities and their controlled-source references.
- [x] Recorded that the owner-approved workload-input prerequisite for IDP-12 is satisfied.
- [x] Preserved IDP-12 OPEN for both WorkOS and Auth0 because provider-specific billable definitions and comparable written 12/36-month B2B quotes remain outstanding.
- [x] Clarified that public pricing reconciliation may proceed read-only, while written quote collection still requires separate explicit vendor-outreach authorisation.
- [x] Superseded the historical no-numbers/blank-schedule disposition with the approved forecast record without altering the qualitative baseline or P0.
- [ ] Complete provider-specific pricing and entitlement normalisation using current public documentation where possible.
- [ ] Obtain separate explicit authorisation before vendor outreach/quotes, provider connections or staging tests.

**Current status:** IDP-12 owner-approved workload input SATISFIED; provider commercial comparison OPEN. WorkOS and Auth0 remain unselected; no comparable written quote, cost total or weighted score. D-020 remains OPEN; P0 remains frozen.


## P1-A IDP-12 public list-price baseline — 2026-12-06

- [x] Reconciled current official WorkOS public pricing for AuthKit, SSO, Directory Sync, custom domains and audit-log add-ons.
- [x] Reconciled current official Auth0 B2B pricing guidance, public plan entitlements and MAU counting definition.
- [x] Calculated an indicative WorkOS base-case connection run-rate: 3 SSO × $125 + 2 Directory Sync × $125 = $625/month; simple annualised $7,500 and 36-month $22,500.
- [x] Recorded Auth0 B2B Essentials public starting-price reference: $150/month up to 500 MAU, with 3 Enterprise SSO connections; simple annualised $1,800 and 36-month $5,400.
- [x] Recorded unpriced/uncertain Auth0 SCIM connection treatment, plan entitlements and provider-specific MAU differences; no zero-cost assumption made for unresolved items.
- [x] Kept public-price illustrations separate from written quotes, budget, TCO and provider selection; no like-for-like cost winner or weighted score claimed.
- [x] Added official source URLs and access date to numeric schedule Section 15 and provider worksheet Section 21.
- [ ] Obtain separate explicit authorisation before vendor outreach or quote requests to resolve remaining commercial terms and billing definitions.

**Current status:** read-only public list-price baseline prepared. WorkOS $625/month and Auth0 $150/month are non-equivalent indicative references only, not a provider recommendation or comparable total cost. IDP-12 / D-020 remain OPEN; no provider selected; quote fields NOT REQUESTED; TCO NOT CALCULATED. No vendor outreach, provider connection, staging test, procurement, implementation or production activity authorised. P0 remains frozen.


## P1-A free-only authentication direction — 2026-12-06

- [x] Applied the product owner's instruction: only free packages/services; no paid identity provider, per-connection fee, managed infrastructure add-on or upgrade.
- [x] Determined WorkOS managed production SSO/Directory Sync is not free; its staging environment is free but is not a production solution.
- [x] Determined Auth0 Free does not cover the approved base case of 7 organisations and 3 SSO connections (published limits: 5 organisations and 1 Enterprise Connection).
- [x] Selected the self-hosted Better Auth open-source package path for detailed design/preflight: `better-auth`, `@better-auth/sso`, `@better-auth/scim` (MIT licences).
- [x] Explicitly excluded paid Better Auth Infrastructure; self-service SSO onboarding is deferred; customer SSO connections would be operator-managed only.
- [x] Recorded SCIM native-interactive-transaction prerequisite, application-owned tenant/role mapping, deprovisioning/session invalidation and unchanged D-007–D-025 security controls.
- [x] Created `P1_A_FREE_ONLY_AUTHENTICATION_IMPLEMENTATION_PLAN.md` with F0–F5 sequence and acceptance gates.
- [ ] Complete F0 read-only compatibility preflight: exact package versions/licences, local Next.js 16.3.6 guide, Prisma 7.10 adapter, native transaction support, database isolation and migration reconciliation.
- [ ] Reconcile Better Auth's generated schema with the approved ContractLens tenant/workspace model and obtain explicit revised P1-A Design 1.0 approval.
- [ ] Implement core authentication/session and tenant/resource authorization only after the revised design and safe isolated database/environment gates are satisfied.
- [ ] Add operator-managed SSO and SCIM only after core authorization, assurance, revocation, recovery and audit acceptance passes.

**Current status:** free-only self-hosted Better Auth direction selected for design/preflight. WorkOS/Auth0 managed plans NOT SELECTED; Better Auth Infrastructure excluded; no package installed, source/schema/migration changed or test executed. Main source currently has no auth/session or tenant/membership models. P0 remains frozen; the existing migration/database inconsistency and local Next.js documentation requirement remain blockers to source changes. P1-A revised complete-design approval remains outstanding.


## P1-A free-only Better Auth F0 preflight — 2026-12-06

- [x] Confirmed main uses Next.js 16.3.6.
- [x] Confirmed lockfile versions: Prisma 7.10.0, Prisma Client 7.10.0 and PostgreSQL adapter 7.10.0.
- [x] Confirmed `lib/prisma.ts` uses `PrismaPg` with the generated Prisma client and `prisma7.config.ts` points at `prisma/migrations`.
- [x] Confirmed Better Auth packages are not yet present in the main package manifest; no dependency change made.
- [x] Identified a blocking migration inconsistency: `prisma/migrations/migration_lock.toml` declares SQLite while the current runtime/schema uses PostgreSQL.
- [ ] Reconcile migration history under the separately governed P0 process; do not modify migrations during the freeze.
- [ ] Inspect the locally installed Next.js 16.3.6 auth/route-handler/proxy documentation required by root `AGENTS.md`.
- [ ] Verify SCIM native interactive transaction behaviour on the exact Prisma 7.10.0/PostgreSQL adapter in a dedicated non-production database.
- [ ] Verify isolated database credentials and resource boundaries before any auth integration test.

**F0 status:** PARTIAL / BLOCKED. No package installation, source/schema/migration change or test execution. P0 remains frozen. Revised P1-A design approval remains outstanding.


## Superseding execution status — D-026 and F0 reconciliation — 2026-12-06

This section supersedes earlier tracker wording that treated the D-020 WorkOS/Auth0 managed-provider comparison as the active provider-selection path. The historical D-020 research and gate statuses remain part of the decision record, but they do not override the later product-owner decision D-026.

### Controlling direction

- [x] D-026 free-only requirement recorded: no paid identity-provider plans, paid per-connection services, paid managed infrastructure add-ons, paid email/SMS services or infrastructure upgrades.
- [x] WorkOS and Auth0 managed plans marked NOT SELECTED for the current release; D-020 managed-provider selection CLOSED FOR CURRENT RELEASE SCOPE AS DEFERRED / NO MANAGED PROVIDER SELECTED. This is not a PASS of historical vendor gates.
- [x] Self-hosted, open-source Better Auth path selected for detailed design and read-only preflight: `better-auth`, `@better-auth/sso`, `@better-auth/scim`; paid Better Auth Infrastructure excluded; customer self-service SSO onboarding deferred.
- [x] ContractLens remains authoritative for principal, tenant, membership, workspace, role, permission, audit, recovery and resource-access decisions.

### F0 read-only preflight — current evidence

- [x] Main manifest confirms Next.js 16.3.6.
- [x] Main lockfile confirms Prisma, Prisma Client and PostgreSQL adapter 7.10.0.
- [x] Main runtime uses `PrismaPg` with the generated Prisma client; Prisma CLI config points to `prisma/migrations`.
- [x] Better Auth core/SSO/SCIM packages are not present in the main package manifest; no packages installed.
- [x] Migration inconsistency confirmed: runtime/schema are PostgreSQL while `prisma/migrations/migration_lock.toml` declares SQLite and the initial migration is SQLite-style.
- [ ] Inspect locally installed Next.js 16.3.6 authentication, route-handler and proxy guidance required by root `AGENTS.md`; GitHub source inspection is not a substitute.
- [ ] Verify native interactive-transaction behaviour for SCIM on the exact Prisma 7.10.0/PostgreSQL adapter without touching production or the frozen database.
- [ ] Verify a genuinely isolated non-production database, independent credentials and resource boundary before any database-backed test.
- [ ] Reconcile migration history only through the separately governed P0 process; no migration, schema generation/application or database operation during the freeze.

**F0 disposition: PARTIAL / BLOCKED.** Existing PostgreSQL adapter shape is consistent with the documented integration pattern, but this does not prove exact-adapter SCIM transaction behaviour or migration readiness. No package installation, test execution, source/schema/migration change, provider connection, environment/secret change or deployment has occurred or is authorised.

### Revised P1-A Design 1.0 approval path

- [x] Approved policy decisions D-007–D-025 and RA-01–RA-07 remain controlling; approved Sections 24–25 remain approved.
- [x] Consolidated free-only Better Auth F0–F5 implementation sequence recorded in `P1_A_FREE_ONLY_AUTHENTICATION_IMPLEMENTATION_PLAN.md`.
- [ ] Reconcile the full P1-A architecture and acceptance traceability to D-026 and F0, preserving all previously approved policies and explicit deferrals.
- [ ] Present the revised consolidated P1-A Design 1.0 for explicit product-owner approval.
- [ ] Consider implementation only after explicit design approval and separate implementation authorisation, and only when the database, migration, local Next.js guidance and isolated non-production gates are satisfied.

### Scope and freeze controls

- P0 remains FROZEN. The PostgreSQL/SQLite migration inconsistency and all production database/recovery evidence remain under existing P0 restrictions; this tracker update does not reopen P0.
- Use the GitHub repository as source of truth: application source on `main`; programme documents on `product/enterprise-platform-vision`.
- Inspect only the main ContractLens repository. Do not inspect or modify the separate Anna project.
- No application implementation, package/lockfile changes, schema/migration changes, database access or writes, secret/environment changes, provider connections, paid services, deployment retries or production operations are authorised by this status reconciliation.

### Next bounded task

Inspect the locally installed Next.js 16.3.6 documentation required by root `AGENTS.md`, read-only, and record only the compatibility guidance relevant to Better Auth integration. Do not install packages or change application files.


## F0 upstream adapter-source review — 2026-12-06

- [x] Reviewed current upstream Better Auth package manifests: `better-auth`, `@better-auth/sso`, `@better-auth/scim` and `@better-auth/prisma-adapter` are version 1.7.29 and MIT-licensed in the inspected upstream source.
- [x] Confirmed the Prisma adapter's declared optional peer range includes Prisma 7.
- [x] Confirmed SCIM explicitly requires native interactive transactions and its documented Prisma configuration sets `transaction: true`.
- [x] Inspected Prisma adapter source: when enabled, the adapter uses Prisma `$transaction(callback)` and passes a transaction-scoped adapter into the callback; default is `transaction: false`.
- [x] Recorded the source-level result and limitations in Section 10 of `P1_A_FREE_ONLY_AUTHENTICATION_IMPLEMENTATION_PLAN.md`.
- [x] Resolve the exact adapter import/dependency packaging for the pinned release without adding duplicate packages (completed in the v1.7.29 source/documentation review recorded below).
- [ ] Inspect the locally installed Next.js 16.3.6 guides required by root `AGENTS.md`.
- [ ] Verify exact ContractLens Prisma 7.10.0 + PostgreSQL driver-adapter transaction/rollback behaviour only in an independently verified isolated non-production database; currently blocked by the unverified isolation boundary and frozen P0 database/migration restrictions.

**Updated F0 disposition:** upstream source support for Prisma interactive transactions is CONFIRMED; exact ContractLens runtime acceptance remains NOT VERIFIED. F0 remains PARTIAL / BLOCKED. No package installation, test execution, source/schema/migration change, database access, provider connection, environment/secret change, deployment or production operation. P0 remains FROZEN.


## Local Next.js guidance review update — 2026-12-06

- [x] Located the locally installed Next.js documentation under `node_modules/next/dist/docs/01-app`.
- [x] Reviewed supplied local guidance for asynchronous `cookies()` and read-only asynchronous `headers()`.
- [x] Reviewed supplied Server Actions security guidance: treat actions as directly reachable untrusted POST entry points; authenticate, authorize, validate inputs and constrain return values within each action; derive ownership/tenant scope from trusted server-side identity; framework CSRF/action-ID protections do not replace application authorization.
- [ ] Complete substantive review of local Authentication, Data Security, Route Handler and Proxy guides; their paths were located but their contents have not yet been supplied/reviewed.

**F0 remains PARTIAL / BLOCKED.** Local Next.js guidance is partially reviewed. P0 database/migration restrictions remain unchanged. No application or infrastructure changes.


## Corrective execution update — D-026 reconciliation and revised Design 1.0 — 2026-12-06

The prior execution loop repeatedly requested local documentation output and updated progress notes without completing the central P1-A deliverable. This update records the corrective action and supersedes any earlier tracker wording that made D-020 managed-provider selection an active prerequisite.

- [x] Reconciled the P1-A architecture's authentication/session boundary to D-026: self-hosted Better Auth direction; no managed provider; ContractLens retains tenant/authorization authority; Proxy is not authoritative; every Route Handler and Server Action independently enforces authentication/authorization.
- [x] Reconciled the architecture's open decisions, review outcome and Design 1.0 approval boundary to D-026.
- [x] Recorded actual F0 evidence: local cookies/headers/Server Actions excerpts partially reviewed; four local guides outstanding; upstream Better Auth Prisma interactive transaction path confirmed; exact-stack acceptance and isolated DB remain unverified; P0 migration mismatch remains frozen.
- [x] Updated the free-only implementation plan to align its F0 disposition with the evidence actually supplied.
- [x] Product-owner approval of revised P1-A Design 1.0 recorded 2026-12-06; P1-A architecture/design milestone CLOSED.

**Current disposition:** P1-A Design 1.0 is consolidated for review; F0 is PARTIALLY VERIFIED / IMPLEMENTATION BLOCKED. The remaining F0 items block implementation/SCIM enablement, not review of the design. No implementation, tests, database/migration activity, package installation, provider connection, environment or deployment changes are authorised. P0 remains frozen.


## P1-A Design 1.0 approval and milestone closure — 2026-12-06

**Product-owner decision:** APPROVED. The consolidated revised free-only P1-A Identity, Tenant and Server-Side Access-Control Architecture Design 1.0 is approved.

- [x] Record explicit product-owner approval in the architecture document, front matter, review outcome and approval record (Section 31).
- [x] Close the P1-A architecture/design approval milestone.
- [x] Preserve D-026 as the controlling free-only authentication framework decision: self-hosted Better Auth; WorkOS/Auth0 managed plans deferred/not selected.
- [x] Preserve all previously approved D-007–D-026 decisions, RA-01–RA-07, account-linking policy and data-classification/customer-content lifecycle policy.
- [x] Keep implementation authorisation separate from design approval.

**Milestone result:** P1-A DESIGN 1.0 APPROVED / CLOSED. This closes the design and approval milestone only; it does not claim implementation or technical acceptance.

**Remaining implementation gates:** F0 remains PARTIALLY VERIFIED / IMPLEMENTATION BLOCKED. The four remaining local Next.js guides, exact Prisma 7.10.0/PostgreSQL transaction commit/rollback acceptance, isolated non-production database proof, adapter pin resolution and P0 migration/provider mismatch remain outstanding or blocked. SCIM remains disabled until exact transaction acceptance. These do not reopen the approved design milestone.

**Authorisation boundary:** no package installation, application source changes, schema/migration changes, database access, provider connections, secret/environment changes, tests requiring a database, deployment or production operations are authorised by this approval. Separate explicit implementation authorisation is still required. P0 remains FROZEN.

**Next programme status:** proceed to the next roadmap milestone only under its own documented scope and approval gates; do not treat P1-A design closure as implementation clearance.


## P1-A Design 1.0 milestone closure — final progress report — 2026-12-06

**Decision:** Product owner APPROVED the consolidated P1-A Identity, Tenant and Server-Side Access-Control Architecture Design 1.0.

**Completed and committed:** D-026 reconciliation; preservation of approved policies and RA-01–RA-07; architecture consolidation; explicit approval record; roadmap milestone closure. The Master Roadmap and architecture, implementation-plan and progress-tracker records have been updated on `product/enterprise-platform-vision`.

**Still open:** F0 is PARTIALLY VERIFIED / IMPLEMENTATION BLOCKED. Four local Next.js guides remain to be reviewed; exact Prisma 7.10.0 + PostgreSQL adapter transaction commit/rollback is not verified; isolated non-production DB/credentials are not established; adapter packaging/pin resolution remains outstanding; the migration/provider mismatch remains under P0 freeze. SCIM remains disabled until exact transaction acceptance.

**Authorisation:** design approval is not implementation authorisation. No package installation, source changes, schema/migration changes, database access, provider connections, environment/secret changes, database-backed tests, deployment or production operations are authorised. P0 remains FROZEN. Overall P1 Enterprise Foundations remains IN PROGRESS.

**Next bounded task:** finish the remaining read-only F0 documentation and source-evidence checks without reopening P0 or repeating the D-020 managed-provider comparison.


## F0 pinned-release Prisma adapter packaging resolution — 2026-12-06

- [x] Inspected official Better Auth v1.7.29 core package manifest, Prisma adapter package manifest, adapter re-export source and version-pinned Prisma/SCIM documentation.
- [x] Confirmed the documented installation convention is `@better-auth/prisma-adapter` pinned to the same release as `better-auth` (1.7.29), with application imports through the exported `better-auth/adapters/prisma` subpath.
- [x] Confirmed the core package exports that subpath and re-exports the standalone adapter; the standalone package's optional Prisma/Prisma Client peer range includes Prisma 7.
- [x] Resolved the prior upstream packaging question at source/documentation level. No package installation or application change was made.
- [ ] Review the substantive contents of the four outstanding locally installed Next.js 16.3.6 guides: Authentication, Data Security, Route Handler and Proxy.
- [ ] Verify exact ContractLens Prisma 7.10.0 + `@prisma/adapter-pg` PostgreSQL transaction commit/rollback only after an independently verified isolated non-production database and credentials are established and P0 controls permit it.
- [ ] Keep migration/provider reconciliation blocked under P0 freeze; do not inspect customer records or run migration/database commands.

**Updated disposition:** the pinned-release adapter import/dependency convention is RESOLVED from official v1.7.29 evidence. F0 remains PARTIAL / BLOCKED by the outstanding local Next.js guide review, exact-stack transaction acceptance/isolation boundary, and frozen migration/provider inconsistency. P0 remains FROZEN. No packages, source, lockfiles, schema, migrations, database, provider, secrets, environment, deployment or production operations were changed.

**Next bounded task:** review the four outstanding local Next.js 16.3.6 guides read-only. Do not infer their contents from filenames, and do not begin implementation.


## Local Next.js 16.3.6 Proxy guidance — supplied excerpt reviewed 2026-12-06

- [x] Reviewed the supplied Proxy excerpt on matcher behavior, including the documented `/_next/data` invocation safeguard.
- [x] Recorded `NextFetchEvent.waitUntil()` as a Proxy lifetime/background-work facility, not an authorization control.
- [x] Recorded that Proxy testing utilities under `next/experimental/testing/server` are experimental.
- [x] Recorded Next.js guidance to avoid relying on Proxy/Middleware unless other APIs cannot satisfy the requirement.
- [x] Reaffirmed that Proxy is not the authoritative authentication, tenant-isolation or resource-authorization boundary; Route Handlers and Server Actions must enforce controls independently.
- [ ] Complete review of the full local Proxy guide; the supplied excerpt begins mid-section.
- [ ] Review the local Authentication, Data Security and Route Handler guides.

**Disposition:** Proxy guidance is PARTIALLY REVIEWED from the supplied excerpt. F0 remains PARTIAL / BLOCKED. Exact-stack Prisma/PostgreSQL transaction acceptance and isolated non-production database proof remain unverified; migration/provider reconciliation remains blocked under P0 freeze. No implementation or database activity is authorised. P0 remains FROZEN.

**Next bounded task:** continue the remaining local Next.js 16.3.6 documentation review, read-only.

## Complete local Next.js 16.3.6 documentation review — 2026-12-06

**Evidence source:** owner-supplied F0-NextJS-Documentation-Evidence-20261206-171656.txt, collected 2026-12-06 17:16:56 +03:00 from the local ContractLens-Current installation. Next.js 16.3.6; 5 requested files collected, 0 missing; 3,405 lines; 124,988 bytes; SHA-256 bbde303c2cacdce3780788eb7ba2b00b2f0df60f1d5fbcfb7d5fab65e3c46df0.

- [x] Complete local Authentication guide review.
- [x] Complete local Data Security guide review.
- [x] Complete local Route Handlers guide review.
- [x] Complete local Proxy guide review.
- [x] Complete local Proxy API reference review.
- [x] Reconcile earlier cookies/headers/Server Actions excerpts.
- [x] Record source-attributed findings and ContractLens implications in docs/product-vision/evidence/F0_NEXTJS_16_3_6_LOCAL_SECURITY_GUIDANCE_REVIEW_2026-12-06.md.
- [x] Update the controlled implementation plan and roadmap status; retain earlier entries as historical audit trail.

**Key controls reaffirmed:** server-only DAL authorization and minimal DTOs; independently authenticate/authorize every Server Action and Route Handler; validate client-controlled inputs and derive tenant/resource ownership from trusted server identity; Proxy, layouts and UI gating are not authoritative authorization boundaries; framework Origin/Host and action-ID protections are defense-in-depth. Full findings are in the evidence record and implementation-plan Section 16.

**Current F0 status:** local Next.js documentation preflight COMPLETE (5/5). Better Auth adapter packaging RESOLVED. F0 overall remains PARTIALLY VERIFIED / IMPLEMENTATION BLOCKED by exact Prisma 7.10.0 + PostgreSQL adapter transaction commit/rollback acceptance, the unestablished isolated non-production DB/credentials, and the migration/provider inconsistency under P0 freeze. SCIM remains disabled pending exact-stack acceptance.

No source, dependencies, lockfile, schema, migration, database, tests, provider, environment, secrets, deployment or production resources were changed. No implementation authorisation is granted. P0 remains FROZEN; P1-A Design 1.0 remains APPROVED / CLOSED. This entry supersedes earlier tracker statements that the local guides remained outstanding or Proxy review was partial.

## F0 evidence reconciliation — authoritative status, 2026-12-06

The complete local Next.js 16.3.6 documentation collection was reviewed and its findings/provenance are committed in `docs/product-vision/evidence/F0_NEXTJS_16_3_6_LOCAL_SECURITY_GUIDANCE_REVIEW_2026-12-06.md`.

- [x] Authentication guide — complete file reviewed.
- [x] Data Security guide — complete file reviewed.
- [x] Route Handlers guide — complete file reviewed.
- [x] Proxy guide — complete file reviewed.
- [x] Proxy API reference — complete file reviewed.
- [x] Earlier asynchronous cookies(), read-only headers() and Server Actions excerpts incorporated.
- [x] Better Auth v1.7.29 Prisma adapter packaging/import convention resolved in implementation-plan Section 14.

**Supersession:** earlier tracker text describing four local Next.js guides as outstanding, Proxy as partial-only, or adapter packaging as unresolved is historical and superseded by the evidence record and implementation-plan Section 16. The historical entries are retained for auditability.

**Remaining F0 blockers:** exact ContractLens Prisma 7.10.0 + `@prisma/adapter-pg` + PostgreSQL interactive transaction commit/rollback acceptance; independently verified isolated non-production PostgreSQL database and credentials; and the PostgreSQL runtime/schema versus SQLite migration lock/initial SQL inconsistency under frozen P0 controls. No DB test is permitted until isolation and P0 permission are established. F0 remains PARTIALLY VERIFIED / IMPLEMENTATION BLOCKED. P0 remains FROZEN; P1-A Design 1.0 remains APPROVED / CLOSED; implementation remains NOT AUTHORISED.


## F0 exact-stack Prisma/PostgreSQL transaction compatibility — COMPLETE — 2026-12-06

**Owner-executed PowerShell acceptance result: PASS.** The actual generated ContractLens Prisma client and PrismaPg adapter connected to the isolated disposable PostgreSQL 17 database at `127.0.0.1:55432` (`contractlens_f0_tx_test`). The existing PostgreSQL service on port 5433 was not used or modified.

- [x] Exact locked Prisma 7.10.0, Prisma Client 7.10.0 and `@prisma/adapter-pg` 7.10.0 runtime connection and database operations.
- [x] Interactive transaction commit.
- [x] Interactive transaction rollback after deliberate callback error.
- [x] Follow-up query confirms committed row present and rolled-back row absent.
- [x] Probe table cleanup.
- [x] Process exit code 0.
- [x] Durable evidence committed: `docs/product-vision/evidence/F0_PRISMA_7_10_0_POSTGRESQL_INTERACTIVE_TRANSACTION_ACCEPTANCE_2026-12-06.md`.

**Milestone disposition:** exact-stack transaction compatibility is COMPLETE / PASS. The independent disposable PostgreSQL isolation gate is also VERIFIED. This is a driver-adapter acceptance test, not an end-to-end Better Auth/SCIM test; SCIM remains disabled and implementation remains unauthorised.

**Remaining blocker:** F0 implementation readiness remains PARTIALLY VERIFIED / IMPLEMENTATION BLOCKED solely by the PostgreSQL runtime/schema versus SQLite migration lock/initial SQL inconsistency under frozen P0 controls. Do not inspect customer records, touch the existing PostgreSQL service, reconcile/apply migrations, install packages, modify source/schema, change environments/secrets, connect providers, deploy or access production. A separate explicit authorisation is required before addressing the P0 migration issue or beginning implementation.

P1-A Design 1.0 remains APPROVED / CLOSED. Overall P1 Enterprise Foundations remains IN PROGRESS. The exact-stack transaction milestone is closed; this does not close all F0 implementation readiness.


## Formal F0 closure and next milestone — 2026-12-06

**F0 — Compatibility and Repository Preflight: COMPLETE / CLOSED.** This is the product owner's explicit milestone disposition. Its acceptance record is:

- [x] Local Next.js 16.3.6 security/request documentation review complete (5/5).
- [x] Better Auth v1.7.29 Prisma adapter packaging/import convention resolved.
- [x] ContractLens locked Prisma 7.10.0 / Prisma Client 7.10.0 / `@prisma/adapter-pg` 7.10.0 confirmed.
- [x] Disposable PostgreSQL 17 test cluster isolated on `127.0.0.1:55432`; synthetic database used.
- [x] Actual generated Prisma client connected through PrismaPg.
- [x] Interactive transaction commit and rollback both passed.
- [x] Follow-up query verified committed and rolled-back state.
- [x] Probe cleanup passed; test process exit code 0.
- [x] Durable evidence committed: `docs/product-vision/evidence/F0_PRISMA_7_10_0_POSTGRESQL_INTERACTIVE_TRANSACTION_ACCEPTANCE_2026-12-06.md`.
- [x] F0 formal closure recorded in `P1_A_FREE_ONLY_AUTHENTICATION_IMPLEMENTATION_PLAN.md`, Section 19.

**Deferred P0 risk (not an open F0 milestone):** PostgreSQL runtime/schema versus SQLite migration lock/initial SQL inconsistency. Carry this into an isolated CI/non-production validation plan. It remains unresolved and must be addressed before migration, schema rollout or production deployment. P0 remains frozen; do not inspect or alter migration history, touch existing database services or access customer/Preview/Production data.

**Next planned milestone:** F1 — Core identity and session foundation. Prepare its bounded implementation plan and a separate CI/non-production database compatibility validation plan. No package installation, source/schema/migration changes, provider connection, SCIM enablement or deployment is authorised until the required separate implementation/P0 approvals are explicit.

P1-A Design 1.0 remains APPROVED / CLOSED. Overall P1 Enterprise Foundations remains IN PROGRESS. F0 is closed; the overall programme is not complete.


## F1 CI reconciliation — 2026-12-06

- [x] Lockfile synchronized and committed on `feature/p1-f1-core-identity-session` (`1c7846f`).
- [x] CI clean dependency installation passed.
- [x] CI Prisma Client generation passed.
- [x] CI session-policy unit tests passed.
- [x] CI Next.js route/layout type generation passed.
- [x] CI TypeScript type-check passed on run #23.
- [x] Repository-wide lint findings identified: 35 errors and 5 warnings across existing API, UI and extraction files. These are treated as legacy baseline debt, not silently fixed as unrelated F1 work.
- [x] Workflow updated in `866e9e8` to run all configured ESLint rules against F1-owned auth modules/routes/pages and the F1-updated home page; unrelated legacy files remain outside this bounded F1 lint check and are explicitly tracked for later cleanup.
- [x] Run #25 F1-owned lint and production build acceptance.
- [ ] Runtime Better Auth sign-up/sign-in/session/logout and expiry/revocation acceptance.
- [ ] Record protected-route denial and no-data-disclosure regression evidence.

**Current disposition:** P1-F1 remains IN PROGRESS. No schema migration has been generated/applied, no shared/production database or secrets were touched, and protected data access remains fail-closed pending F2 authorization. F0 remains COMPLETE / CLOSED; the PostgreSQL/SQLite migration inconsistency remains a deferred open P0 risk for later isolated CI/CD validation.


## F1 build validation follow-up — 2026-12-06

Run #24 ([GitHub Actions](https://github.com/Pedurabo/ContractLens/actions/runs/47669673476)) passed dependency installation, Prisma generation, session-policy tests, Next.js type generation, TypeScript and F1-owned ESLint. The production build then failed during module collection for `/api/chat/multi` because the pre-existing `lib/gemini.ts` requires `GEMINI_API_KEY` at import time. No provider request was made. Workflow commit `22e2453` adds a non-secret, inert build-only placeholder to the CI job environment; it is not a usable credential and CI does not invoke Gemini. Run #25 ([GitHub Actions](https://github.com/Pedurabo/ContractLens/actions/runs/47669849147)) is validating that correction.

**Disposition:** F1 remains IN PROGRESS. Do not report build acceptance until run #25 succeeds. Runtime Better Auth/session and protected-route acceptance remain outstanding. The existing 35 repository-wide ESLint errors and 5 warnings remain visible as legacy quality debt; run #24's F1-owned lint check passed without relaxing ESLint rules.


## F1 CI production-build acceptance — 2026-12-06

Run [#25](https://github.com/Pedurabo/ContractLens/actions/runs/47669849147) completed successfully for commit `22e2453114c2532bcf08a7927d3289e5cefabe57`. The single job concluded `success` with one warning. Dependency installation, Prisma Client generation, session-policy tests, Next.js type generation, TypeScript, F1-owned ESLint and the Next.js production build all passed. The build used only the inert CI-only Gemini environment placeholder; no real credential or provider request was involved.

- [x] CI dependency/install, Prisma generation, unit-test, type-generation, TypeScript, scoped lint and production-build checks passed.
- [ ] Runtime Better Auth sign-up/sign-in, session resolution, logout, cookie attributes, inactivity/absolute expiry, rotation and revocation acceptance.
- [ ] Protected-route unauthenticated denial and no-data-disclosure regression evidence.
- [ ] Verify protected data remains fail-closed until F2 tenant/resource authorization is implemented.

**Current disposition:** F1 remains IN PROGRESS. Run #25 does not constitute runtime authentication/session acceptance, repository-wide lint cleanliness, migration validation, F2 authorization or production acceptance. The legacy repository-wide lint findings remain tracked separately. No migration, shared/production database, provider connection, secret or deployment was touched. Next action: execute bounded runtime auth/session and route-denial acceptance; do not start F2 until F1 is accepted.


## F1 runtime authentication and protected-route acceptance — 2026-12-06

GitHub Actions run [#30](https://github.com/Pedurabo/ContractLens/actions/runs/47671554027) passed for commit `df5eb1c109fed198f63a83d2f0004dc4e9b97de2`. The single job concluded `success`.

The workflow used a fresh disposable PostgreSQL 17 service. Prisma schema provisioning used `prisma db push` against that empty CI database; it did not run, rewrite or validate the existing migration history. The database service was destroyed after the job.

**Runtime acceptance evidence:**
- [x] All eight protected API route files reject unauthenticated requests with HTTP 401 and `Cache-Control: no-store`.
- [x] Sign-up creates a Better Auth user and an active ContractLens principal.
- [x] Production session cookie attributes verified: HttpOnly, Secure and SameSite=Lax.
- [x] Server-side session resolution succeeds after sign-up.
- [x] Sign-in succeeds and issues a session cookie.
- [x] One-hour inactivity expiry is enforced.
- [x] Twelve-hour absolute lifetime is enforced even when the rolling expiry is still in the future.
- [x] Sign-out revokes the database-backed session; reuse of the old cookie is rejected.
- [x] An authenticated request to a protected data endpoint remains fail-closed with HTTP 503 pending F2; no document data is exposed.
- [x] CI dependency install, Prisma generation, disposable schema provisioning, session-policy unit tests, Next.js type generation, TypeScript, F1-owned lint and production build passed.

**Remaining F1 work:** session identifier rotation after authentication and privilege changes; broader administrative/multi-instance revocation and D-014 timing acceptance; full method/route and existing-workflow regression; and final security/acceptance review. Repository-wide legacy lint debt remains separately tracked.

**Current disposition:** P1-F1 remains IN PROGRESS. Do not start F2 until F1 is accepted. All protected data routes remain fail-closed. The deferred PostgreSQL runtime/schema versus SQLite migration-history inconsistency remains unresolved; disposable schema provisioning is not migration-history validation. No shared/production database, customer data, provider connection, secret or deployment was touched.


## F1 session rotation and cross-instance revocation evidence — 2026-12-06

- [x] Run #33 passed ordinary sign-in session rotation: new identifier issued, previous identifier rejected, independent-device session preserved.
- [x] Run #35 passed full F1 CI validation and a two-instance runtime test against disposable PostgreSQL 17. Instance B authenticated the shared session before revocation; after sign-out on instance A, instance B denied the next protected request 8 ms after the successful sign-out response.
- [x] No cookie-session cache is enabled; the server-side session is resolved against the shared database on each protected request.
- [ ] Privilege-change session rotation/re-authentication must be integrated and tested at the F2 role/membership mutation boundary. F1 does not invent a role-management route.
- [ ] Complete the protected route/method matrix, including POST document upload and DELETE document, with unauthenticated denial and no-side-effect assertions.
- [ ] Complete existing-workflow regression within the current fail-closed boundary; do not expose data or bypass the F2 authorization gate.
- [ ] Final F1 security and acceptance review.

**D-014 scope note:** the 8 ms result proves session-level denial across two application processes sharing the disposable database. It does not prove five-second authorization-cache lifetime, five-second in-flight stream/download revalidation, multi-region/cache-node invalidation, or the complete cross-resource D-014 acceptance. Those remain F1/F2/F5 integration and release obligations.

**Disposition:** P1-F1 remains IN PROGRESS; P1-F2 remains blocked. Authenticated protected data routes continue returning fail-closed HTTP 503 until F2 authorization is implemented. The PostgreSQL runtime/schema versus SQLite migration-history inconsistency remains unresolved and deferred to its separate CI/CD validation. No migration, shared/production database, customer data, provider connection, production secret or deployment was used.

## F1 upload/delete route-method acceptance — 2026-12-06

GitHub Actions run [#36](https://github.com/Pedurabo/ContractLens/actions/runs/47673042309) passed for source commit `06b5106b56dee9431b234237ce661609e9c228a8`. The complete workflow passed, including disposable PostgreSQL 17 provisioning, session-policy tests, TypeScript, F1-owned lint, production build and two-instance runtime acceptance.

- [x] Unauthenticated document upload (`POST /api/documents`) returns 401.
- [x] Unauthenticated document deletion (`DELETE /api/documents/{id}`) returns 401.
- [x] Authenticated upload remains blocked with 503 pending F2 authorization.
- [x] Authenticated deletion remains blocked with 503 pending F2 authorization.
- [x] Synthetic fixture assertions verify blocked upload creates no document and blocked deletion leaves the fixture intact.
- [x] Upload/delete route-method acceptance is complete; no protected data path was opened.

**Still open:** privilege-change session rotation/re-authentication at the future F2 mutation boundary; existing-workflow compatibility regression within the fail-closed boundary; final F1 security and acceptance review. Full D-014 authorization-cache and in-flight stream/download revalidation remains a cross-milestone obligation.

**Disposition:** P1-F1 remains IN PROGRESS; P1-F2 remains blocked. The PostgreSQL runtime/schema versus SQLite migration-history inconsistency remains unresolved and deferred. No migration, shared/production database, customer data, provider connection, secret or deployment was touched.

## F1 authenticated protected-workflow fail-closed regression — Run #37 — 2026-12-06

GitHub Actions run [#37](https://github.com/Pedurabo/ContractLens/actions/runs/47673475509) passed for source commit `dcca92b6b7e9d1015fa1ae52bc35a92a2d1374aa`. The complete validation workflow passed, including the two-instance runtime suite.

- [x] Authenticated document detail and document chat-history requests remain fail-closed with 503.
- [x] Authenticated chat, multi-chat, stop, compare and research requests remain fail-closed with 503.
- [x] Each covered response carries `Cache-Control: no-store` and the resource-authorization-unavailable error.
- [x] Document, chat, message and citation row counts remain unchanged across the protected-workflow request matrix.
- [x] Combined with Run #36, document upload and delete methods have unauthenticated 401 and authenticated 503/no-side-effect coverage.
- [x] Bounded protected API-boundary regression is complete without weakening the F2 authorization gate.

**Scope limitation:** this is not end-to-end functional acceptance of authenticated document/chat/compare/research workflows. Those operations remain deliberately unavailable until F2 authorization is implemented. Database row-count assertions cover the named tables and do not claim to measure every possible external side effect.

**Still open:** privilege-change session rotation/re-authentication at the future F2 mutation boundary and final F1 security/acceptance review. Full D-014 authorization-cache, active stream/download and broader cache-node/region acceptance remains a cross-milestone obligation.

**Disposition:** P1-F1 remains IN PROGRESS; P1-F2 remains blocked. The PostgreSQL runtime/schema versus SQLite migration-history inconsistency remains unresolved and deferred. No migration, shared/production database, customer data, provider connection, secret or deployment was touched.


## F1 absolute-expiry session-introspection consistency — Run #39 — 2026-12-06

**CI:** [GitHub Actions run #39](https://github.com/Pedurabo/ContractLens/actions/runs/47673897555) — SUCCESS in 1m 23s; job `146159148200`; head commit `dbc45b040712d7b2fbedaa4acc0d1978bf8b5eda`.

- [x] Protected API session resolution enforces the 12-hour absolute lifetime.
- [x] `GET /api/auth/get-session` now enforces the same application absolute-lifetime policy and disables cookie-cache ambiguity for the introspection check.
- [x] Runtime test ages a session past 12 hours while rolling expiry remains in the future and verifies HTTP 200 with JSON `null` from session introspection.
- [x] Full workflow passed: dependency installation, Prisma generation, disposable PostgreSQL 17 provisioning, session-policy tests, Next.js type generation, TypeScript, F1-owned lint, production build and two-instance runtime acceptance.
- [x] Disposable PostgreSQL service and network were removed at job completion.

**Evidence boundary:** this confirms consistent expiry rejection/introspection; it does not delete the persisted expired row. The non-fatal Node.js 20 deprecation warning from GitHub Actions dependencies did not affect the successful run. Privilege-change rotation at the future F2 mutation boundary, administrative revocation workflows, full D-014 cache/stream/download/multi-region obligations and functional authenticated data workflows remain open.

**Disposition:** P1-F1 remains IN PROGRESS pending final security/acceptance review and the remaining deferred integrations. P1-F2 remains blocked. Protected data routes remain fail-closed with HTTP 503 until F2 resource authorization exists. The PostgreSQL runtime/schema versus SQLite migration-history inconsistency remains unresolved and deferred to isolated CI/CD validation. No migration, shared/production database, customer data, provider account, secret or deployment was touched.

## F1 origin-protection and account-enumeration regression — Run #46 — 2026-12-06

GitHub Actions [Run #46](https://github.com/Pedurabo/ContractLens/actions/runs/47675704546) passed for commit `395e0b20d13ecb86c574e8981fbf512db06181e2` (job `146164961413`; 1m 37s).

- [x] Untrusted-Origin sign-up rejected without account creation.
- [x] Sign-up creates an active ContractLens principal without auto-issuing a session.
- [x] Duplicate-email registration uses the non-enumerating response path.
- [x] Unknown-email and incorrect-password sign-in return the same public error.
- [x] Untrusted-Origin sign-in rejected without session creation.
- [x] Untrusted-Origin sign-out rejected while preserving the active session.
- [x] Existing session rotation, independent-device preservation, two-instance session behavior, protected-route fail-closed and no-side-effect regressions remained green.
- [x] Complete CI workflow passed: exact dependency install, Prisma generation, disposable PostgreSQL 17 schema provisioning, session-policy tests, Next.js type generation, TypeScript, F1-owned lint, production build and two-instance runtime acceptance.
- [x] Disposable PostgreSQL service and network removed at job completion.

Run #44's 429 was a test-order conflict with Better Auth's configured sign-in throttle. Run #46 waits 11 seconds in the test sequence before the untrusted-origin sign-in assertion. Production rate limits were not weakened.

**Limitations:** the test covers the listed Origin checks; it is not exhaustive CSRF coverage for every mutation endpoint. Privilege-change session rotation/re-authentication at the future F2 mutation boundary, administrative revocation workflows and full D-014 authorization-cache/stream/download/cache-node/region acceptance remain open. Authenticated protected data workflows remain fail-closed with HTTP 503 until F2 authorization is implemented.

**Disposition:** Run #46's origin-protection/account-enumeration regression set is PASS. P1-F1 remains IN PROGRESS pending final security/acceptance review and remaining deferred integrations. P1-F2 remains blocked. The PostgreSQL runtime/schema versus SQLite migration-history inconsistency remains unresolved and deferred to isolated CI/CD validation. No migration, shared/production database, customer data, provider account, real secret or deployment was touched.
 
## Final P1-F1 bounded security and acceptance review — 2026-12-06

**Reviewed source head:** `395e0b20d13ecb86c574e8981fbf512db06181e2`.  
**CI evidence:** [Run #46](https://github.com/Pedurabo/ContractLens/actions/runs/47675704546) — SUCCESS.

### Confirmed passing
- [x] Server-side Better Auth session and active ContractLens principal resolution.
- [x] One-hour inactivity and twelve-hour absolute expiry, including session-introspection consistency.
- [x] Production HttpOnly/Secure/SameSite=Lax cookie checks and disabled cookie cache.
- [x] Independent unauthenticated denial across all eight protected route families/methods.
- [x] Authenticated protected routes remain fail-closed with 503/no-store; tested synthetic DB records remain unchanged.
- [x] Tested Origin rejection for sign-up/sign-in/sign-out and account-enumeration response consistency.
- [x] Ordinary sign-in session rotation, old identifier rejection, independent-device preservation and sign-out revocation.
- [x] Two-instance session-level revocation denial.
- [x] Run #46 complete CI workflow: dependency install, Prisma generation, disposable PostgreSQL 17 schema provisioning, session-policy tests, Next.js type generation, TypeScript, F1-owned lint, production build and runtime acceptance.

### F1 exit gaps
- [ ] Privilege-change rotation/re-authentication at the F2 role/membership mutation boundary.
- [ ] Administrative and account-security all-session revocation.
- [ ] Browser refresh, multi-tab and concurrent request consistency.
- [ ] Active stream/download expiry and revocation revalidation.
- [ ] Explicit minimal DTO and sensitive-field non-disclosure regression.
- [ ] Resolve email-verification/account-bootstrap policy. Current sign-up creates an ACTIVE principal while `emailVerified=false`; no required verification workflow is accepted.
- [ ] Existing workflow compatibility: current authenticated document/chat/compare/research requests are deliberately 503 pending F2, so functional compatibility has not been proven. Keep the gate closed; obtain explicit approval before moving the functional regression gate to F2.
- [ ] Record comprehensive security finding disposition; Run #46 is not a full SAST/DAST/penetration test.
- [ ] Federated identity-link tests are deferred to F4 and must remain gated; no provider flow is enabled.

**Cross-milestone:** full D-014 authorization-cache, in-flight stream/download and cache-node/region acceptance remains F1/F2/F5. The PostgreSQL runtime/schema versus SQLite migration-history inconsistency remains unresolved and deferred; disposable schema provisioning did not validate migration history.

**Final disposition: P1-F1 NOT ACCEPTED / IN PROGRESS. P1-F2 BLOCKED.** Do not remove the protected-route 503 gate, merge PR #1, or proceed to F2 based on CI success alone. No migration, shared/production database, customer data, provider account, real secret or deployment was used or authorized.
 
### Email verification policy — 2026-12-06

- [x] Product/security policy decided: email verification is required before application authentication and active-principal status.
- [ ] Email-delivery provider and operational ownership approved.
- [ ] Verification sender, sign-up/sign-in delivery, resend controls and verification UX implemented.
- [ ] Principal activation after verified email implemented safely and idempotently.
- [ ] Verification token lifecycle, Origin, throttling, enumeration and post-verification sign-in regression passed.
- [ ] Current mismatch corrected: sign-up currently creates an ACTIVE principal while `emailVerified=false`.

**Status:** Policy decision accepted; implementation blocked pending provider approval. Do not enable required verification without a functioning delivery callback. F1 remains NOT ACCEPTED / IN PROGRESS; F2 remains BLOCKED.


### Run #51 — pending email-verification enforcement — 2026-12-06

- [x] Run #51 CI passed: https://github.com/Pedurabo/ContractLens/actions/runs/47676755086 (job 146168232255).
- [x] Unverified registrations now create `PENDING_EMAIL_VERIFICATION` principals.
- [x] Server-side principal resolution requires both `emailVerified=true` and principal `ACTIVE`.
- [x] Runtime acceptance proves unverified identity is denied protected API access (401).
- [x] Registration UI explains pending verification and that delivery is not yet enabled.
- [ ] Approve email-delivery provider and operational ownership.
- [ ] Implement/test actual verification email, safe resend, token expiry/reuse/cross-account rejection, and post-verification sign-in.
- [ ] Do not enable Better Auth required-verification sign-in until delivery works.

The runtime test uses a direct database update in disposable CI to simulate verified state; it is not end-to-end email verification acceptance. Run #51's disposable PostgreSQL 17 service/network were removed. F1 remains IN PROGRESS / NOT ACCEPTED; F2 remains BLOCKED.



## F1 acceptance reconciliation — Runs #78–#87 — 2026-12-06

Latest validated source commit: `316f1f3f02002409c6510e32d9a5cec536e6fb2a`.  
Latest complete CI: [Run #87](https://github.com/Pedurabo/ContractLens/actions/runs/47680516766) — SUCCESS; job `146180233803`; 2m 5s.

### Newly closed evidence items
- [x] Runs #78/#80: email verification through a local Resend-compatible mock; pending-to-active principal transition; post-verification sign-in; resend throttling; token expiry, replay/reuse and tampering rejection; SHA-256 token storage; raw token and complete verification URL absent from app logs. Live Resend delivery is not proven.
- [x] Run #81: eight concurrent session-introspection requests across two app instances; consistent session DTO/state; concurrent protected-route denial and null introspection after sign-out; persisted session removed.
- [x] Run #85: exact browser session DTO allowlists and sensitive-field exclusion on both app instances.
- [x] Run #87: self-service revoke-all invalidates every device across both app instances, deletes persisted session rows, denies both sessions, returns null introspection/401 protected-route responses, and clears the initiating cookie. Full install, session tests, type-check, F1 lint, production build and runtime acceptance all passed.

### D-014 review
- Better Auth cookie cache is disabled; session lookup uses `disableCookieCache: true`; current F1 has no positive application authorization-decision cache.
- Two-process shared-PostgreSQL session revocation is evidenced (Run #35 observed 8 ms; Run #81 concurrent denial; Run #87 revoke-all). This is not proof of multi-region/cache-node propagation.
- Chat/research stream handlers encounter the fail-closed F2 authorization gate before request-body processing/model work/stream creation. No separate document-download Route Handler is present in the current API tree. Active stream/download expiry and revocation therefore cannot yet be exercised; implement periodic revalidation and termination with F2/F5 when the protected workflow exists.
- Five-second active stream/download revalidation and global denial across supported cache-node/region topology remain open cross-milestone acceptance.

### Remaining blockers
- Privilege-change rotation/re-authentication at the future F2 membership/role mutation boundary.
- Administrator revocation of another user's sessions until F2 establishes the role/membership authorization boundary. Self-service revoke-all is accepted.
- Real Resend delivery requires the user's Resend account, verified sender domain, credential and environment setup; no live credentials/account were configured.
- Functional authenticated document/chat/compare/research workflows remain deferred by the HTTP 503 gate; existing tests prove fail-closed safety, not functional workflow compatibility.
- Comprehensive SAST/DAST/penetration-test disposition is not established by this CI workflow.
- PostgreSQL runtime/schema versus SQLite migration-history inconsistency remains deferred to isolated P0 CI/CD validation.

**Disposition:** P1-F1 remains IN PROGRESS / NOT ACCEPTED. P1-F2 remains BLOCKED. Keep protected data routes fail-closed with HTTP 503; do not merge/ready PR #1, configure provider secrets, migrate, touch shared/production data or deploy without separate authorization.


## F1 acceptance update — Run #88 and bounded security review — 2026-12-06

- [x] Run #88 passed complete CI in 1m 51s: dependency install, Prisma generation, disposable PostgreSQL schema provisioning, session policy tests, Next type generation, TypeScript, F1 lint, production build and two-instance runtime acceptance.
- [x] Runtime suite confirms session introspection carries `Cache-Control: no-store` on both instances and after session rotation.
- [x] Full runtime suite retained passing verification lifecycle, expiry, cross-instance revocation, self-service revoke-all and protected-route fail-closed checks.
- [x] Bounded source review confirms cookie cache disabled, explicit `disableCookieCache: true`, server-side emailVerified + ACTIVE principal check, explicit browser DTO projection, and no positive application authorization-decision cache in F1.
- [ ] Comprehensive SAST/DAST/penetration-test and security-finding disposition.
- [ ] Current npm/OSV/Dependabot advisory inventory; GitHub security-alert state remains UNKNOWN because the alert endpoints were not accessible through the current inspection interface. Do not infer zero findings.
- [ ] Live Resend delivery and verified sender-domain/account setup remain owner-operated prerequisites.
- [ ] D-014 active stream/download revalidation (≤5 seconds) and global cache-node/region denial (≤30 seconds) remain integration acceptance for F2/F5.
- [ ] Privilege-change rotation and administrator revocation await F2's authoritative membership/role authorization boundary.
- [ ] PostgreSQL runtime/schema versus SQLite migration-history inconsistency remains a separate open P0 risk.

Run #88 produced non-blocking Node action-runtime/dependency/module warnings and one unused-variable lint warning. The unused `router` variable was removed in source commit `9ad42e62316d8b0495c782eee3d0d19daca415df`; Run #89 is pending validation. Remaining warnings are recorded for later dependency/toolchain review.

**Disposition:** F1 remains IN PROGRESS / NOT ACCEPTED; F2 remains BLOCKED. Keep HTTP 503 protected-resource gate, draft PR #1 and operational boundaries unchanged.


### Run #89 follow-up — lint-warning source correction

Run #89 failed type-check because an attempted cleanup removed `router` from `app/page.tsx`, where it is still used by three navigation paths. The failure was a test-detected regression; the runtime stage did not run. The router import/declaration was restored in commit `8be4bad45e2e337714b3e79e0baaeff3097e6f78`.

Inspection of the Run #88 lint output identified the actual unused variable at `app/sign-up/page.tsx`, not `app/page.tsx`. The unused sign-up router import/declaration was removed in commit `6ea1c7f6047f7a637716621c0f07e6b497a9ba35`. Run #90 was cancelled by the subsequent push; Run #91 is the active validation for the corrected source. Do not mark the lint warning resolved until Run #91 passes the F1-owned lint stage.


## F1 acceptance update — corrected-source Run #91 — 2026-12-06

- [x] [Run #91](https://github.com/Pedurabo/ContractLens/actions/runs/47681589944) passed in 1m 56s for source head `6ea1c7f6047f7a637716621c0f07e6b497a9ba35`; all 31 job steps completed successfully.
- [x] Dependency installation, Prisma generation, disposable PostgreSQL 17 schema provisioning, 13 session-policy tests (0 failures), Next.js type generation, TypeScript, F1-owned lint, production build and two-instance runtime acceptance passed.
- [x] The sign-up unused-router lint warning is absent. The required home-page router remains intact; the Run #89 type-check regression is corrected.
- [x] Runtime acceptance again passed verification, session expiry, cross-instance revocation, self-service revoke-all, no-store and protected-route fail-closed/no-side-effect cases.
- [ ] Dependency advisory inventory and GitHub Dependabot/code-scanning/secret-scanning alert inventory remain outstanding; GitHub alert state is UNKNOWN, not zero.
- [ ] Comprehensive SAST/DAST/penetration-test and security-finding disposition remain outstanding.
- [ ] Live Resend delivery/account setup remains an owner-operated prerequisite.
- [ ] D-014 active stream/download revalidation (≤5 seconds) and global cache-node/region denial (≤30 seconds) remain F2/F5 integration acceptance.
- [ ] Privilege-change rotation and administrator revocation await F2's authoritative membership/role authorization boundary.
- [ ] PostgreSQL runtime/schema versus SQLite migration-history inconsistency remains a separate open P0 risk.

Non-blocking Node/dependency/module deprecation warnings and the GitHub Actions Node 20 runtime deprecation warning remain tracked. No broad upgrade was made. Run #91 validates source commit `6ea1c7f6047f7a637716621c0f07e6b497a9ba35`; Run #89's failed cleanup is not counted as a pass.

**Disposition:** F1 remains IN PROGRESS / NOT ACCEPTED; F2 remains BLOCKED. Keep the HTTP 503 protected-resource gate and draft PR #1 unchanged.


## Latest session checkpoint — 2026-12-07 — P1-F2 planning baseline

### Completed: draft scope and acceptance baseline prepared

- Created `P1_F2_TENANT_RESOURCE_AUTHORIZATION_IMPLEMENTATION_PLAN.md` on `product/enterprise-platform-vision`.
- Translated approved P1-A Sections 17.23–17.24 into an implementation boundary, including RA-01–RA-07 role, workspace, document-visibility, ShareGrant and delegation rules.
- Recorded the F1/F2 source boundary: `resourceAuthorizationGate()` returns no-store HTTP 503; protected handlers call it before protected processing.
- Recorded the minimum API route matrix, tenant-scoped data-access requirements, parent/child lineage checks, cross-tenant IDOR tests, D-014 cache/stream/revocation acceptance, and F2 exit criteria.
- Recorded open decisions for tenant bootstrap, default-workspace persistence, isolation/RLS, resource-grant semantics, ShareGrant lifecycle staging, A2/A3 integration, audit integration, privilege-change session handling, legacy records and supported stream topology.
- Appended the final F1 bounded acceptance disposition to `P1_F1_CORE_IDENTITY_SESSION_IMPLEMENTATION_PLAN.md`, explicitly superseding earlier historical "not accepted" snapshots with CI run #103 and 13/13 local test evidence.

### Current disposition

**P1-F2: DRAFT FOR REVIEW — NOT APPROVED. Implementation NOT STARTED / NOT AUTHORISED.** Keep the no-store HTTP 503 gate in place. The P0 PostgreSQL/SQLite migration-history inconsistency remains unresolved and must not be bypassed. PR #1 remains open/draft/not merged. No application source, schema, dependencies, migrations, database, environment, provider, deployment or production configuration was changed.

### Next gate

Obtain explicit approval of the P1-F2 bounded scope and resolve the implementation decisions in Section 10 of the F2 plan. Only then prepare/execute the separately authorised implementation work.


## Latest implementation checkpoint — 2026-12-07 — P1-F2 authorization evidence

### Verified implementation progress

- P1-F2 implementation is active on `feature/p1-f2-tenant-resource-authorization`; latest source-level route-guard commit validated by [CI run #140](https://github.com/Pedurabo/ContractLens/actions/runs/47785902610), with [chat-history audit/database validation #135](https://github.com/Pedurabo/ContractLens/actions/runs/47785126119).
- Database-backed internal document read and collection-list paths enforce trusted persisted principal/session, active tenant/default workspace, exact resource grant/reviewer assignment, and transactional privacy-safe authorization audit.
- External collaborators are resolved through exact recipient-bound ShareGrant document-read access; external chat history and other derived-resource access remain denied.
- Document registration and processing primitives enforce trusted provenance and quarantine transitions; upload route remains closed because production A1 assurance and a compatible transfer path are not accepted.
- Single-document chat history validates parent access and source/citation lineage; a distinct `chat:history:read` allow/deny audit event now fails closed if audit persistence fails.
- D-014 regressions cover revocation across independent Prisma clients and separately started Node.js processes sharing disposable PostgreSQL, including a timestamped 30-second assertion.
- Static protected-route boundary tests cover all eight protected application route files and preserve the 503 gate on unsupported operations.
- Evidence-based assessment is recorded in `docs/security/P1_F2_ACCEPTANCE_ASSESSMENT.md` on the application branch; D-014 limitations are recorded in `docs/security/P1_F2_D014_REVOCATION_EVIDENCE.md`.

### Outstanding acceptance work

- P1-F2 remains IMPLEMENTATION IN PROGRESS / NOT ACCEPTED. The F1 HTTP 503 resource gate must remain.
- HTTP/handler-level integration tests for all protected routes remain outstanding; static source guards are not a substitute.
- D-014 separately deployed hosts/regions and production cache topology remain untested. Active stream/download revalidation and termination are not implemented; those operations remain closed.
- Full end-to-end authorized workflow regression and isolated production-build evidence remain outstanding.
- Product-owner acceptance and final reconciliation of all 14 F2 exit criteria remain outstanding.
- No migration/shared/production database, deployment, Blob provisioning, Vercel setting or infrastructure change was performed.

**Disposition:** P1-F2 = ACTIVE / IN PROGRESS / NOT ACCEPTED. P0 = ADMINISTRATIVELY COMPLETE / INDEFINITELY FROZEN. PR #1 remains open, draft and unmerged. Do not remove the 503 gate or claim production readiness.


## Latest session checkpoint — 2026-12-07 — P1-F2 accepted; P1-F3 next

### P1-F2 — COMPLETE / ACCEPTED

P1-F2 was explicitly accepted by the product owner on 2026-12-07. The accepted implementation is on `feature/p1-f2-tenant-resource-authorization` at `a125bb91df3069558cd01aee691b685e1e44d26e`, following `09e4d4b94b2af5db7b06d7f056cac6fdcca2f209`. GitHub Actions [run #145](https://github.com/Pedurabo/ContractLens/actions/runs/47891480697) passed the complete P1-F2 authorization workflow: 118 pure tests, 54 database-backed tests and 2 runtime regressions. HTTP acceptance covered two application instances, three users, tenant/document/chunk/grant/chat lineage, authorized recipient access, indistinguishable 404 denials for unrelated principals, ALLOW/DENY audit events, invalid lineage denial, cross-instance grant revocation, and DELETE remaining HTTP 503 with the document unchanged. The final result was `P1-F2 HTTP ACCEPTANCE TEST PASSED`.

### P1-F3 — ACTIVE: Workflow Integration (baseline stage only)

P1-F3 is the next active milestone: **Workflow Integration**. A read-only architecture assessment was completed against the accepted F2 source head `a125bb91df3069558cd01aee691b685e1e44d26e`. The assessment found that the F2 identity, trusted-principal, tenant/workspace and resource-authorization foundation is in place, while upload, chat execution, multi-document chat, comparison, research, chat stopping and deletion remain gated. F3 is currently at the baseline and architecture-assessment stage: its detailed implementation baseline, ordered scope and acceptance criteria still require formalization. No F3 application implementation has started. The local branch `feature/p1-f3-workflow-integration` exists at the accepted F2 head; it has not yet been pushed and currently tracks the F2 remote branch, so its upstream must be corrected before any push.

Architecture-assessment candidates for the F3 baseline are secure document ingestion/processing, single-document chat, multi-document chat, document comparison, document research, chat stopping and deletion only after its authorization/audit/lifecycle requirements are specified. This list is not an approved implementation sequence. The detailed baseline must define authorization before source access/provider execution, server-derived authority, complete source lineage, audit and failure semantics, and positive/negative/cross-tenant regression evidence for each workflow.

### Branch and repository hand-off

- Local branch: `feature/p1-f3-workflow-integration`, currently at accepted F2 commit `a125bb91df3069558cd01aee691b685e1e44d26e`.
- Current local branch upstream still points to `origin/feature/p1-f2-tenant-resource-authorization`; correct the upstream before any push. The F3 branch has not yet been pushed.
- Tracked working tree was clean at the latest user-reported check. Untracked `.vercel/` remains untouched and must not be staged or deleted.
- Documentation remains on `product/enterprise-platform-vision`; these records are updated there, not copied into the F3 application branch.

**Continuing controls:** P0 remains ADMINISTRATIVELY COMPLETE / INDEFINITELY FROZEN. PR #1 remains open, draft and unmerged. Do not merge/ready PR #1, deploy, change infrastructure, alter migration history, or modify shared/production databases without separate explicit approval. Unsupported operations retain their no-store HTTP 503 fail-closed gates until each operation independently passes acceptance and the product owner authorizes enabling it. The `.vercel/` directory remains outside source staging and must be preserved.
NaN

## 2026-12-12 programme reconciliation — W1 accepted

**Controlling update:** This entry supersedes earlier historical checkpoints in this tracker that describe P1-F3 as not started or W1 as pending. Historical entries are retained for audit history and must not be treated as current status.

### W1 — Document ingestion: ACCEPTED / COMPLETE

The product owner confirms that all W1 implementation and verification work is complete, including:
- Clerk authentication and integration acceptance evidence (60/60).
- Authorization acceptance evidence (56/56).
- PostgreSQL document acceptance (9/9).
- Upload concurrency (4/4) and MFA concurrency (6/6).
- Processing (5/5) and processing trust-boundary (8/8).
- Upload regression (15/15).
- Private-storage adapter tests (4/4) and live private-storage provider verification.
- Prisma schema validation and ESLint.
- PostgreSQL migration work, confirmed complete by the product owner.

The W1 acceptance record was updated locally on 2026-12-12 and the PowerShell output confirmed “W1 ACCEPTANCE RECORDED” and “W1 ACCEPTANCE: COMPLETE”. The tracker backup was created locally. No further W1 implementation or regression testing is required. Do not reopen W1.

### P1-F3 remaining work

| Work package | Status |
|---|---|
| W1 Document ingestion | **ACCEPTED / COMPLETE** |
| W2 Single-document chat | NOT YET ACCEPTED |
| W3 Multi-document chat | NOT YET ACCEPTED |
| W4 Document comparison | NOT YET ACCEPTED |
| W5 Document research | NOT YET ACCEPTED |
| W6 Chat stopping | NOT YET ACCEPTED |
| W7 Document deletion | DEFERRED pending separate lifecycle/retention/recovery definition |

W2–W6 remain sequenced by the approved P1-F3 detailed baseline. Each requires its own implementation evidence, acceptance and separate enablement decision.

### Programme state after W1
- P0: ADMINISTRATIVELY COMPLETE / INDEFINITELY FROZEN.
- P1-A Design 1.0: APPROVED / CLOSED.
- F0: COMPLETE / CLOSED.
- P1-F1: COMPLETE within accepted scope.
- P1-F2: COMPLETE / ACCEPTED.
- P1-F3: ACTIVE; W1 accepted; W2–W6 remain; W7 deferred.
- P1-F4: PLANNED — Security and Operational Hardening.
- P1-F5: PLANNED — Release and Deployment Readiness.
- P2–P7: FUTURE ROADMAP PHASES, not represented as delivered by W1.

### Release boundary and next authorised planning step

W1 acceptance does not authorize production deployment, production configuration changes, removal of HTTP 503 gates, or opening the public upload route. Each operation requires its own acceptance and separate explicit enablement approval. P0 remains frozen.

**Next roadmap work package:** W2 Single-document chat, under the approved P1-F3 baseline. Before implementation, reconcile W2 scope and acceptance evidence against the current authoritative application source and preserve all existing product behavior. Do not repeat W1 checks.


## 2026-12-12 acceptance checkpoint — P1-F3 W2

**W2 Single-document chat: ACCEPTED / COMPLETE (2026-12-12).** The product owner explicitly accepted W2 after reviewing the implementation and verification results. The formal record is `docs/product-vision/W2_ACCEPTANCE_RECORD.md`.

Application source head at acceptance: `876339f894acd974caca6f5989e8e9a414cff195` on `feature/p1-f3-workflow-integration`.

Evidence: focused chat-service tests 5/5 passed; TypeScript check passed; ESLint reported 0 errors and 3 non-blocking unused-variable warnings; the full test suite previously reported 122/122 passed; production build passed at preceding source commit `cbc7dd4`. See the W2 acceptance record for evidence boundaries.

**Release controls remain unchanged:** `POST /api/chat` continues to return the intentional HTTP 503 gate. W2 acceptance does not authorize gate removal, public/production chat traffic, deployment, production configuration, database/migration or infrastructure changes. A separate explicit enablement decision is required.

**Next work package:** W3 Multi-document chat. W2 is closed; do not repeat W2 checks or reopen it absent a specific defect/new scope decision.


## 2026-12-12 W3 implementation checkpoint

**W3 Multi-document chat: IMPLEMENTED; LOCAL VERIFICATION PASSED; FORMAL ACCEPTANCE PENDING.**

Application source head: `8521fa471a980497392a00a2ba984f2b5344a28a` on `feature/p1-f3-workflow-integration`.

Product-owner-supplied local evidence at that head:
- `npx tsc --noEmit`: PASS.
- `npm run test:chat-multi`: 3/3 passed.
- `npm test`: 123/123 passed.
- `npm run build`: PASS (Prisma generation, Next.js compile, TypeScript, page-data collection and static generation).
- Last reported ESLint result: 0 errors, 3 non-blocking warnings; not rerun after final TypeScript-only fixes.

The focused tests prove metadata authorization precedes content retrieval/provider invocation, unauthorized source sets do not proceed, authorized source lineage/citations persist in the service test, and mixed-workspace source sets are rejected before retrieval. The full regression suite retains the route-boundary test confirming HTTP 503.

Detailed evidence and limitations: `docs/product-vision/W3_IMPLEMENTATION_EVIDENCE.md`.

**Not accepted:** approved-baseline database-backed/HTTP integration, multi-instance/revocation consistency, and complete HTTP failure/audit/persistence behavior remain unproven by the supplied local test output. The service is not wired to the public route. `POST /api/chat/multi` remains HTTP 503.

No deployment, production configuration, shared/production database, migration, infrastructure or gate-removal action is authorized. Formal W3 acceptance and route enablement are separate product-owner decisions.


### W3 PostgreSQL acceptance harness authored — execution pending

Application branch now includes a dedicated local-only PostgreSQL test command, `npm run test:chat-multi-db`, guarded to the exact database `contractlens_w3_acceptance_20261212` on `127.0.0.1:5433`. It covers persisted ordered lineage/citations/completion audit, atomic denial/no provider/no persistence, revocation observed through a second Prisma client, and transaction rollback/failure audit. It performs no migrations or schema changes. See `W3_IMPLEMENTATION_EVIDENCE.md`.

**Next action:** pull the latest application branch, run TypeScript, provision/use only the isolated W3 acceptance database with the existing schema, then execute `npm run test:chat-multi-db`. These tests are authored but not yet run; W3 remains unaccepted. The public multi-chat route remains HTTP 503.


## Latest session checkpoint — 2026-12-12 — W3 expanded PostgreSQL suite

- Product owner pulled application commit `ac4e87bb310ee3533c3a41d1d0f7cc91478e8631` and reran `npm run test:chat-multi-db` with the guarded process-scoped local PostgreSQL connection variable.
- **Result: 6 passed, 0 failed, 0 skipped.** The six passing scenarios cover complete ordered lineage/citations/completion audit; atomic mixed-authority denial before provider/persistence; committed grant revocation observed by two separately constructed service instances using independent Prisma clients; citation-persistence rollback; provider failure with no chat and a FAILURE audit; and audit-persistence failure failing closed with no workflow persistence.
- Non-fatal Node experimental loader/type-stripping and module-typeless warnings were emitted. A preceding run without the required environment variable failed before tests loaded and is not counted as a test result.
- This is expanded database-backed service evidence. It is not separate-process or deployed two-instance HTTP acceptance.
- Remaining W3 acceptance gap: isolated HTTP request lifecycle tests and runtime verification that `POST /api/chat/multi` still returns the intended no-store HTTP 503 while the service remains unwired. W3 remains **FORMAL ACCEPTANCE PENDING**.
- No route wiring/gate change, production deployment/configuration, shared/production DB operation, migration, infrastructure change or Anna/CovenantEvidenceDesk change occurred.

**Next authorised activity:** close only the remaining isolated HTTP lifecycle and live 503-gate evidence gaps; preserve the route gate and all release boundaries.


## Latest session checkpoint — 2026-12-12 — W3 isolated HTTP harness

- Added a dependency-injected HTTP handler factory and made the actual `POST /api/chat/multi` route delegate to it without changing the route's authentication-first, 503-gated behavior.
- Extracted the existing fail-closed 503/no-store response into `lib/auth/resource-authorization-gate.ts`; `lib/auth/session.ts` re-exports the same helper, preserving other route consumers.
- Added `npm run test:chat-multi-http` with tests for unauthenticated 401/no-store and no gate invocation; authenticated response using the actual shared 503/no-store gate; and no request-body reads while gated. Updated the static route-boundary regression to verify the route delegates to the handler factory.
- Application implementation/test commits are on `feature/p1-f3-workflow-integration`, latest known commit `abbe05d2c374b04e66ff8222e4917b29f0800bd6`.
- **Execution pending:** product owner must pull the branch and run `npm run test:chat-multi-http`, `npm test`, `npx tsc --noEmit`, and `npm run build`. The HTTP harness uses standard Request/Response objects and the real gate helper, but it is not a live Next.js server/deployment smoke test.
- W3 remains **FORMAL ACCEPTANCE PENDING** until the new tests pass and remaining acceptance limitations are reviewed. Public route remains HTTP 503; no service wiring, production release, database/infrastructure change or route enablement is authorized.

## Latest session checkpoint — 2026-12-12 — W3 local verification complete

The product owner supplied the complete local verification results on application branch `feature/p1-f3-workflow-integration`, source head `abbe05d2c374b04e66ff8222e4917b29f0800bd6`:

- `npm run test:chat-multi-db`: **6/6 passed** against the dedicated local PostgreSQL acceptance database. Coverage includes ordered source lineage/citations/completion audit, atomic mixed-grant denial, committed grant revocation observed by two separately constructed service instances using independent Prisma clients, citation rollback, provider failure and audit-persistence failure.
- `npm run test:chat-multi-http`: **3/3 passed**. Unauthenticated request returns 401/no-store without reaching the resource gate; authenticated request returns the actual shared 503/no-store gate response; closed handler does not inspect request body.
- `npm test`: **123/123 passed**.
- `npx tsc --noEmit`: passed.
- `npm run build`: passed; Prisma Client 7.10.1 generated, Next.js 16.5.0 compiled, TypeScript completed and 16/16 static pages generated.
- `npm run lint`: **0 errors, 3 warnings**, all unused-variable warnings in `lib/auth/session.ts`, `tests/auth/clerk-session.test.mjs`, and `tests/authz/prisma-document-creation.test.ts`.

The Node experimental loader/type-stripping/module-typeless notices were non-fatal. The HTTP tests use standard Request/Response objects against the same handler factory and resource-gate helper used by the Next route; they are not a live Next.js server or deployed HTTP smoke test. The two W3 service instances use independent Prisma clients within one test process, not separate operating-system processes or deployed application instances.

**Disposition: W3 IMPLEMENTATION AND LOCAL VERIFICATION COMPLETE; FORMAL ACCEPTANCE PENDING.** Remaining baseline review items are live Next.js HTTP/runtime verification and separate-process/deployed-instance revocation consistency. The public `POST /api/chat/multi` route remains closed at no-store HTTP 503 and the service remains unwired. No production deployment/configuration, shared/production database operation, migration, infrastructure change or route enablement is authorized.


## Latest W3 acceptance slice — runtime and process-isolation tests authored

Application branch `feature/p1-f3-workflow-integration` now contains:

- `npm run test:chat-multi-runtime`: starts the built Next.js production server on loopback and performs a real unauthenticated HTTP POST to `/api/chat/multi`, asserting HTTP 401, `no-store`, and the authentication response. This is a live route/runtime smoke test for the unauthenticated boundary; it does not prove the authenticated live 503 response.
- An expanded `npm run test:chat-multi-db` scenario that commits grant revocation in the parent test process, launches a separate Node OS process with an independent Prisma client, and asserts denial before provider access. The child has its own strict database-target guard.

Latest application test-source commit: `8b5bbb1c57b2eba79bbc669f6197b80e710eb011`. **Execution pending** for both the new runtime command and expanded PostgreSQL suite. Existing W3 results remain 6/6 PostgreSQL, 3/3 isolated HTTP, 123/123 regression, TypeScript/build passed, and lint 0 errors/3 warnings on the prior source head `abbe05d`; those results do not cover these newly authored tests.

W3 remains **FORMAL ACCEPTANCE PENDING**. The public route remains closed; no service wiring, production deployment/configuration, shared/production database operation, migration, infrastructure change or route enablement is authorized.
