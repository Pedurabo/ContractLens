# ContractLens — Free-Only Authentication and Tenant Identity Implementation Plan

**Status:** P1-A Design 1.0 APPROVED / CLOSED on 2026-12-06. F0 compatibility preflight is COMPLETE / CLOSED by explicit product-owner direction on 2026-12-06, with the PostgreSQL/SQLite migration inconsistency recorded as a deferred P0 risk for later isolated CI/non-production validation. This plan remains an implementation-sequencing document; application implementation is NOT YET AUTHORISED. No packages installed and no application implementation performed.  
**Source of truth:** `Pedurabo/ContractLens`; application source remains on `main`; this plan is maintained on `product/enterprise-platform-vision`.

## 1. Product-owner direction

The product owner directed that only free packages/services may be considered. Do not purchase, activate, trial, upgrade to or depend on a paid identity-provider plan or paid infrastructure add-on. If a capability is unavailable without payment, defer that capability and continue development without it.

This replaces the previous WorkOS/Auth0 paid-plan comparison as the active procurement path. No WorkOS or Auth0 paid plan, connection, quote, contract, account or vendor outreach is to be pursued.

## 2. Free-only package path

Use a self-hosted, open-source authentication framework rather than a managed identity-provider subscription:

| Package | Intended use | Licence / cost boundary |
|---|---|---|
| `better-auth` | Core application authentication, sessions, account records and framework integration | MIT; package is free to use |
| `@better-auth/sso` | Self-managed OIDC and SAML 2.0 enterprise SSO connections | MIT; self-hosted plugin |
| `@better-auth/scim` | Inbound SCIM 2.0 user/group provisioning | MIT; self-hosted plugin |
| Better Auth Organization plugin (included in core plugin set) | Organisation and membership primitives, subject to mapping against the approved ContractLens tenant model | Open-source package functionality; no Better Auth Infrastructure subscription |

Official package/documentation evidence:
- Better Auth core repository/package is MIT: https://github.com/better-auth/better-auth and https://github.com/better-auth/better-auth/blob/main/packages/better-auth/package.json
- SSO package is MIT: https://www.npmjs.com/package/@better-auth/sso
- SCIM package is MIT: https://www.npmjs.com/package/@better-auth/scim
- Better Auth Prisma 7/PostgreSQL adapter guide: https://better-auth.com/docs/adapters/prisma
- SSO plugin guide: https://better-auth.com/docs/plugins/sso
- SCIM plugin guide: https://better-auth.com/docs/plugins/scim

**Explicit exclusion:** Better Auth Infrastructure is a paid managed service. Do not use its dashboard, Sentinel/abuse-protection service, hosted transactional messaging, managed/self-service SSO onboarding, managed directory-sync or other paid features. The open-source plugins support administrator-managed configuration; customer self-service SSO onboarding is deferred because the official documentation places it under Better Auth Infrastructure.

No paid email/SMS delivery, audit/log-drain service, managed identity service or infrastructure upgrade is authorised. Email delivery, support and operational requirements must use an already available no-cost capability only if its suitability is separately verified; otherwise defer the dependent convenience workflow without weakening account security.

## 3. Why WorkOS and Auth0 managed plans are not selected

- WorkOS AuthKit user management is free within its published MAU allowance, and its staging connections are free. Production SSO and Directory Sync connections are charged per connection, so it does not meet the free-only production requirement for the approved three-SSO/two-SCIM-connection base case.
- Auth0 Free currently publishes limits of 25,000 MAU, five organisations and one Enterprise Connection, with SCIM listed. The approved planning cohort has seven organisations and three SSO connections; the free plan therefore does not cover the full forecast scope.
- Neither managed provider is selected. Their earlier public-price illustrations remain historical research only and are not a budget, provider recommendation or authority to spend.

## 4. Functional boundary of the free self-hosted path

The open-source SSO plugin documents OIDC and SAML 2.0 connections, provider registration and organisation association. The SCIM plugin documents multiple isolated provisioning connections and user/group lifecycle operations. These are application-hosted protocol capabilities, not a managed identity-provider service.

Important limitations:
- Customer SSO connections must be configured and governed by authorised ContractLens operators. Self-service onboarding is deferred.
- SCIM provisioning must remain separate from sign-in and application authorisation. A SCIM-created user or group does not automatically gain ContractLens access or privileges.
- SCIM plugin requests require native interactive database transactions. Confirm that the exact Prisma 7/PostgreSQL adapter configuration used by ContractLens satisfies this requirement before enabling SCIM.
- The open-source packages do not provide a managed dashboard, managed messaging, contractual SLA, vendor-operated backup/restore or provider-side compliance commitments.
- No claim is made that the current Vercel/Prisma free deployment is sufficient for production scale, availability, backups or recovery. No plan upgrade is permitted under this direction.

## 5. ContractLens security requirements remain unchanged

The free-only decision does not relax the approved architecture:

- ContractLens owns authoritative user, organisation, membership, workspace, role and permission decisions.
- Provider identities are bound by stable issuer plus subject; email/domain alone must never merge accounts or grant membership.
- All API routes and data-access paths must enforce authenticated principal, active tenant/workspace membership, resource relationships and operation-level permission before reading or mutating customer content.
- SSO/SCIM claims and groups are untrusted inputs until validated and explicitly mapped to ContractLens policy.
- D-014 local session revocation, cache/stream revalidation and global-denial bounds remain mandatory.
- D-018 recovery, D-021 A1/A2/A3 assurance, D-022 audit integrity/retention, D-023 derived-artifact lineage, D-024 legacy ownership reconciliation and D-025 role/action rules remain controlling.
- SCIM deactivation must invalidate application sessions/assurance and trigger the defined membership/authorization lifecycle; it must not silently transfer ownership or grant roles.
- SSO provider registration, domain verification, secret rotation and connection changes must be operator-authorised, audited and tenant-bound.
- No auth plugin's default role or organization behaviour may override the approved ContractLens authorization matrix.

## 6. Implementation sequence and gates

### F0 — Compatibility and repository preflight (read-only)
1. Confirm exact Better Auth core/SSO/SCIM versions and MIT package licences; pin compatible versions rather than using floating `latest`.
2. Inspect the locally installed Next.js 16.3.6 documentation required by root `AGENTS.md` before writing source.
3. Confirm the Better Auth Prisma adapter works with the repository's Prisma 7.10, PostgreSQL driver adapter and generated-client layout.
4. Prove native interactive transaction support for the selected adapter before enabling SCIM.
5. Reconcile generated Better Auth tables with the approved ContractLens schema and existing migration history. Do not overwrite or regenerate existing migrations blindly.
6. Verify database isolation and resource budgets. Do not use a Preview environment whose database variables are shared with Production for auth tests.
7. Confirm no paid Better Auth Infrastructure, email/SMS service, provider account, plan upgrade or new billable dependency is needed.

### F1 — Core identity and session foundation
1. Add the minimum Better Auth core schema through a reviewed, additive migration.
2. Implement sign-up/sign-in/session lifecycle and secure cookie/origin/rate-limit configuration.
3. Establish the ContractLens principal and issuer/subject identity mapping.
4. Integrate session resolution into the server authorization boundary; do not rely on UI route hiding.
5. Implement account recovery/verification only where a verified no-cost delivery path exists; otherwise use a secure administrator-controlled bootstrap/recovery workflow approved by the architecture, not an insecure bypass.

### F2 — Tenant and resource authorization
1. Implement the approved organisation, membership and single-default-workspace mapping.
2. Enforce tenant/resource scoping across every route listed in the architecture's enforcement map.
3. Preserve document/chat/message/citation parent-child relationships and D-023 lineage.
4. Add positive and negative cross-tenant, cross-workspace, stale-membership, suspended-user and identifier-substitution tests.
5. Implement D-014 revocation checks for requests, caches, streams and downloads.

### F3 — Assurance, audit and recovery
1. Bind A2/A3 evidence to the exact user, session, tenant, action and freshness window.
2. Implement D-018 recovery and assurance invalidation.
3. Implement D-022 audit events without copying contract contents, credentials or tokens into the audit ledger.
4. Verify identity-link uniqueness and prohibit email/domain auto-merge.

### F4 — Optional free self-managed enterprise protocols
1. Add `@better-auth/sso` only after F1–F3 security gates are implemented and tested; allow only authorised operator-managed OIDC/SAML provider registration.
2. Add `@better-auth/scim` only after F1–F3, native transaction support, connection isolation, secret rotation and deprovisioning/session-invalidation tests are proven.
3. Defer self-service SSO onboarding and all Better Auth Infrastructure features.
4. If a customer's IdP or directory requires a paid third-party plan, that integration is deferred; ContractLens does not pay or activate it.

### F5 — Release acceptance
1. Run focused unit, integration and route-level security tests in a dedicated non-production database/environment.
2. Preserve the existing upload, extraction, Q&A, comparison, research and verified-citation regressions.
3. Verify migration forward/rollback strategy and backup/restore before any production data migration.
4. Obtain separate approval for deployment/production use after evidence review.

## 7. Current application facts and blockers

The inspected `main` source currently has no authentication/session package or user/organisation/membership/permission models. Its existing Prisma schema contains Document, DocumentChunk, Chat, Message and Citation only. API routes lack evidenced principal and tenant ownership checks. This is a critical implementation dependency, not a reason to expose the existing shared data model to multiple customers.

The repository root `AGENTS.md` requires reading the locally installed, version-matched Next.js guide before code changes. The existing P0 freeze and database/migration inconsistency remain controlling; this plan does not reopen P0 or authorise an unsafe schema/migration operation. No source, dependency, lockfile, schema, migration, environment, secret, database, deployment or production changes have been made by this plan.

## 8. Decision boundary

**Selected direction:** free, self-hosted Better Auth open-source packages for the application authentication foundation, subject to F0 compatibility/security preflight and explicit completion of the revised P1-A design review.

**Not selected:** WorkOS managed production SSO/Directory Sync, Auth0 managed plans, Better Auth Infrastructure, or any paid provider/add-on.

**Deferred:** paid/self-service enterprise onboarding, paid email/SMS delivery, paid provider plans and any feature that cannot be delivered safely within the free-only boundary.

**No cost claim:** MIT package licences remove package licence fees; they do not make hosting, database capacity, email delivery, operations, support, backup/recovery or third-party customer identity-provider licensing cost-free.

**Status:** design/preflight plan only. No package installation, source/schema change, migration, test execution, provider connection, paid service, deployment or production operation is authorised or claimed complete.


## 9. F0 read-only preflight results — 2026-12-06

### Confirmed from authoritative `main`

- Application manifest pins Next.js **16.3.6**.
- Lockfile resolves `prisma`, `@prisma/client` and `@prisma/adapter-pg` to **7.10.0**.
- Prisma schema generates the client under `src/generated/prisma`.
- `lib/prisma.ts` constructs `PrismaPg` from `DATABASE_URL` and passes it to the generated Prisma client.
- `prisma7.config.ts` points migrations at `prisma/migrations` and reads the datasource URL from `DATABASE_URL`.
- `prisma/migrations/migration_lock.toml` currently declares **SQLite**, while the runtime/schema datasource is **PostgreSQL**. This is a material migration-history inconsistency and blocks safe schema generation/application until separately reconciled under the existing P0 controls.
- The inspected main `package.json` does not currently contain Better Auth core, SSO or SCIM packages. No package was installed or added.

### F0 status

| Check | Result |
|---|---|
| Better Auth core/SSO/SCIM public package licences | MIT confirmed from official package/repository sources |
| Next.js major/minor version | 16.3.6 confirmed from manifest |
| Prisma/Client/PostgreSQL adapter versions | 7.10.0 confirmed from lockfile |
| Existing Prisma adapter shape | PostgreSQL driver adapter confirmed in source |
| Prisma migration provider alignment | **BLOCKED** — migration lock says SQLite |
| SCIM native interactive transaction support on this exact runtime | **NOT VERIFIED** — no test run |
| Locally installed Next.js 16.3.6 integration/security guides required by root `AGENTS.md` | **PARTIALLY REVIEWED** — supplied cookies, headers and Server Actions excerpts reviewed; Authentication, Data Security, Route Handler and Proxy guides remain outstanding |
| Isolated non-production database and independent credentials | **NOT VERIFIED** |
| Package installation/schema migration/source change | **NOT PERFORMED** |

**F0 disposition:** PARTIAL / BLOCKED. Better Auth upstream source confirms a Prisma interactive-transaction code path, but exact Prisma 7.10.0 + `@prisma/adapter-pg` + PostgreSQL commit/rollback remains unverified. The supplied local Next.js cookies/headers/Server Actions excerpts are partially reviewed; Authentication, Data Security, Route Handler and Proxy guides remain outstanding. The SQLite/PostgreSQL migration inconsistency and isolated non-production database boundary remain blocked under P0. These are implementation gates, not reasons to reopen the managed WorkOS/Auth0 decision.


## 10. F0 public-source compatibility evidence update — 2026-12-06

This section records a read-only review of the current Better Auth upstream package metadata and implementation source. It does not change the selected free-only direction or authorise package installation.

### 10.1 Package and licence evidence

The current upstream Better Auth repository package manifests report version **1.7.29** and **MIT** licence for each of:

- `better-auth` (core framework).
- `@better-auth/sso` (operator-managed OIDC/SAML plugin).
- `@better-auth/scim` (inbound SCIM plugin).
- `@better-auth/prisma-adapter` (standalone Prisma adapter package).

The Prisma adapter package declares optional peer dependencies `prisma` and `@prisma/client` supporting Prisma 5, 6 and 7. This includes the repository's Prisma 7.10.0 version range. The Better Auth core package also exports the `better-auth/adapters/prisma` subpath, and the current official Prisma guide demonstrates that import while also describing the Prisma adapter package. Resolve the exact supported import/dependency packaging for the pinned 1.7.29 release before implementation; do not install both adapter forms speculatively.

Upstream source reviewed: `packages/better-auth/package.json`, `packages/prisma-adapter/package.json`, `packages/prisma-adapter/src/prisma-adapter.ts`, `packages/scim/package.json`, and `docs/content/docs/plugins/scim/index.mdx` in `better-auth/better-auth` on 2026-12-06. Package manifests and source were inspected read-only; no package was installed.

### 10.2 SCIM transaction compatibility — source-level result

- Better Auth SCIM documentation explicitly requires native interactive transaction support and shows Prisma configured with `provider: "postgresql"` and `transaction: true`.
- The inspected Prisma adapter source implements this option by calling Prisma's `$transaction(async tx => ...)` callback and creating the transaction-scoped adapter from `tx`.
- The Prisma adapter's default is `transaction: false`; SCIM must not be assumed transaction-enabled by default.
- The SCIM identity reconciliation callback runs inside the SCIM transaction and must use the supplied transaction-scoped database handle; a thrown error rolls back the SCIM operation.

**Disposition:** upstream implementation provides a concrete native interactive-transaction code path for Prisma, and the package peer range includes Prisma 7. This upgrades the prior source-only unknown to **UPSTREAM SUPPORT CONFIRMED / CONTRACTLENS EXACT-RUNTIME ACCEPTANCE NOT VERIFIED**. It does not prove that the installed Prisma 7.10.0 + `@prisma/adapter-pg` + deployed PostgreSQL environment can execute and roll back the required callback. That exact-stack check remains blocked until a genuinely isolated non-production database and credentials are independently established and the P0 database/migration restrictions permit a test. Do not test against Preview or Production or infer isolation from the existence of separate Vercel environments.

### 10.3 F0 status after this review

| Check | Current result |
|---|---|
| Better Auth core/SSO/SCIM/Prisma adapter upstream version and MIT metadata | 1.7.29 / MIT confirmed in current upstream manifests |
| Prisma adapter peer compatibility with Prisma 7 | Declared peer range includes Prisma 7 |
| SCIM native transaction requirement | Explicitly documented |
| Prisma adapter transaction implementation | Source-level `$transaction(callback)` path confirmed; option must be enabled |
| Exact ContractLens Prisma 7.10.0 + PostgreSQL driver-adapter runtime transaction/rollback | NOT VERIFIED; isolated database gate blocks testing |
| Correct adapter import/dependency packaging for pinned release | **RESOLVED** from v1.7.29 official source/docs; install convention and `better-auth/adapters/prisma` import recorded in Section 14 |
| Locally installed Next.js 16.3.6 guides required by root `AGENTS.md` | PARTIALLY REVIEWED — cookies/headers/Server Actions excerpts reviewed; Authentication, Data Security, Route Handler and Proxy guides outstanding |
| Migration/provider alignment | BLOCKED: PostgreSQL runtime/schema versus SQLite migration lock/initial SQL |
| Isolated non-production database and independent credentials | NOT VERIFIED |

**F0 remains PARTIAL / BLOCKED.** Public upstream code evidence and the supplied local Next.js excerpts have been recorded. Four local guides remain unreviewed; exact-stack transaction acceptance and isolated database evidence are blocked; migration reconciliation remains under P0 freeze. This does not reopen D-026's managed-provider deferral. P0 remains frozen. No package installation, test execution, source/schema/migration change, database access, provider connection, environment/secret change, deployment or production operation has occurred or is authorised.


## 11. Local Next.js 16.3.6 security and request API guidance — 2026-12-06

Reviewed the locally installed documentation supplied from `D:\\2026 projects\\ContractLens-Current\\node_modules\\next\\dist\\docs\\01-app`. The repository package inventory identifies Next.js 16.3.6. This is local-version guidance, not an implementation change.

### 11.1 Cookies and request headers

- `cookies()` is asynchronous and must be awaited. Cookie mutation (set/delete/expiry) belongs in a Server Function/Action or Route Handler; the supplied cookie documentation examples use `await cookies()`.
- `headers()` is asynchronous and read-only. It exposes incoming request headers; it is not an API for changing outgoing response headers. Reading request headers is request-time/dynamic and has rendering implications.
- Any future session-cookie implementation must follow the async API and set appropriate cookie attributes based on the approved security design. This review does not select cookie names, lifetimes, domains, or deployment settings.

### 11.2 Server Actions are public mutation entry points

The local Server Actions guide states that an action can be invoked by a direct POST and must be treated as an untrusted entry point. Framework protections include Origin-versus-Host/X-Forwarded-Host checks, a default 1 MB request body limit, encrypted action references and closure-variable encryption. These do not replace application controls.

Every action that reads or mutates protected data must independently authenticate and authorize the caller, validate untrusted input, and constrain serialized return values. Ownership and tenant scope must be derived from trusted server-side identity and enforced in the data lookup/mutation; a client-provided object or ID is not proof of ownership. Destructive operations may require stronger session checks or re-authentication. Client-side Promise.all must not be relied upon to parallelize Server Actions because the client dispatcher serializes them.

### 11.3 F0 implications and remaining local review

These findings support the P1-A design requirement for server-side session verification and centralized authorization at every protected data-access/mutation boundary. Proxy/middleware-style request interception may provide early routing convenience, but it cannot be the authoritative authorization boundary; Route Handlers and Server Actions must enforce access independently.

The supplied output also identifies the local Route Handler, Proxy, Authentication and Data Security guides, but their substantive contents have not yet been reviewed in the evidence supplied for this update. Those remain open F0 preflight items. Do not infer their detailed contracts from filenames.

**Status:** local Next.js guidance is PARTIALLY REVIEWED. F0 remains PARTIAL / BLOCKED. No application source, dependencies, database, schema, migrations, environment, provider configuration or deployment were changed. P0 restrictions remain in force.


## 12. Revised F0 disposition and D-026 reconciliation — 2026-12-06

D-026 is the controlling provider direction: self-hosted Better Auth is selected as the free application authentication framework; WorkOS/Auth0 managed plans are deferred/not selected, not failed or passed through the historical D-020 gate matrix. Better Auth Infrastructure and paid services remain excluded.

The supplied local Next.js 16.3.6 excerpts establish asynchronous `cookies()`, asynchronous read-only `headers()`, cookie mutation context, and the requirement to treat Server Actions as directly reachable untrusted POST entry points with independent authentication, authorization, validation and constrained return values. The local Authentication, Data Security, Route Handler and Proxy guides remain outstanding. F0 is PARTIAL / BLOCKED.

Upstream Better Auth source confirms Prisma interactive-transaction support when explicitly enabled. Exact ContractLens Prisma 7.10.0 + `@prisma/adapter-pg` + PostgreSQL commit/rollback remains unverified because an isolated non-production database and independent credentials are not established. The PostgreSQL runtime/schema versus SQLite migration lock/initial SQL mismatch remains under frozen P0 controls. Do not test against Preview or Production, inspect customer records, or modify migrations/database.

This F0 status does not block presenting the revised architecture for design review, but it blocks implementation and SCIM enablement. No packages, source, schema, migrations, database, environment, provider connections or deployments were changed.


## 13. Design approval and implementation authorisation boundary — 2026-12-06

The product owner approved the consolidated P1-A Design 1.0 on 2026-12-06. The architecture/design milestone is CLOSED. This plan remains the controlled record of F0–F5 implementation sequencing and does not itself authorise execution.

F0 remains PARTIAL / BLOCKED: four local Next.js guides remain unreviewed; exact Prisma 7.10.0 + `@prisma/adapter-pg` + PostgreSQL transaction commit/rollback is not verified; isolated non-production database credentials/boundary are not established; adapter packaging/pin remains to be resolved; and the migration/provider mismatch remains under frozen P0 restrictions. SCIM is not enabled.

No package installation, lockfile or source change, schema/migration change, database access, database-backed test, identity-provider connection, environment/secret change, deployment or production operation is authorised. A separate explicit implementation authorisation and satisfied F0/P0 gates are required before any such activity. Design approval does not waive those gates.


## 14. Better Auth 1.7.29 Prisma adapter packaging resolution — 2026-12-06

A tag-pinned, read-only review of the official Better Auth **v1.7.29** source and documentation resolves the adapter import path and installation convention:

- The official Prisma adapter guide for v1.7.29 instructs projects to install `@better-auth/prisma-adapter` and demonstrates importing `prismaAdapter` from `better-auth/adapters/prisma`.
- The `better-auth@1.7.29` package explicitly exports the `./adapters/prisma` subpath. Its source re-exports the Prisma adapter from `@better-auth/prisma-adapter`.
- The `better-auth@1.7.29` package manifest also declares `@better-auth/prisma-adapter` as a package dependency. The standalone adapter package is version `1.7.29`, MIT-licensed, and declares optional Prisma and Prisma Client peer ranges including Prisma 7.
- Therefore, the release-aligned documented integration is: pin Better Auth core and the directly documented Prisma adapter package to **1.7.29**, then import through **`better-auth/adapters/prisma`**. Do not import the standalone adapter directly in application code or maintain two competing adapter import paths. Keep `transaction: true` explicit wherever SCIM is eventually enabled.
- The v1.7.29 SCIM guide independently confirms the Prisma transaction configuration and requirement for native interactive transaction support.

**F0 result:** the pinned-release adapter import/dependency packaging question is **RESOLVED AT UPSTREAM SOURCE/DOCUMENTATION LEVEL**. This is not a package-installation approval and does not verify the ContractLens runtime. No package, lockfile, source, schema, migration or environment was changed.

### Remaining F0 gates

- Review the substantive contents of the four outstanding locally installed Next.js 16.3.6 guides: Authentication, Data Security, Route Handler, and Proxy. The root `AGENTS.md` requires version-matched local documentation before code changes; their contents have not yet been supplied/reviewed.
- Exact Prisma 7.10.0 + `@prisma/adapter-pg` + PostgreSQL interactive transaction commit/rollback remains NOT VERIFIED. Testing requires independently verified isolated non-production database credentials and permission under P0 controls.
- PostgreSQL runtime/schema versus SQLite migration lock/initial SQL remains BLOCKED under frozen P0 restrictions. No migration or database action is permitted.

**Disposition:** F0 remains PARTIAL / BLOCKED; authentication implementation and SCIM remain unauthorised/disabled. P0 remains FROZEN. Design approval does not grant implementation permission.


## 15. Local Next.js 16.3.6 Proxy guidance — supplied excerpt reviewed 2026-12-06

The product owner supplied a local documentation excerpt covering Proxy matcher behavior, `NextFetchEvent.waitUntil()`, experimental Proxy testing utilities, platform support and the migration guidance from Middleware to Proxy.

### Findings recorded

- Proxy is a request interception/routing boundary that may run outside the application's main runtime. Next.js describes it as a feature to use as a last resort and recommends avoiding reliance on it when other APIs can meet the requirement.
- Matcher patterns are not a safe basis for assuming that corresponding data requests are unprotected: the documentation explicitly notes that Proxy still runs for `/_next/data` routes even when a negative matcher pattern appears to exclude them, to avoid protecting a page while missing its data route.
- `NextFetchEvent.waitUntil()` extends the Proxy lifetime until a background promise settles. It is a lifecycle facility, not an authorization mechanism.
- `next/experimental/testing/server` exposes experimental utilities for matcher and Proxy behavior tests. Their experimental status must be respected; do not make them a production security dependency.
- The excerpt lists Node.js server and Docker as supported deployment options, static export as unsupported, and adapters as platform-specific.

### ContractLens security implications

Proxy may be used for coarse routing, redirects or early request handling where justified, but it must not be the sole or authoritative control for tenant isolation, authentication, permission checks or protected-resource ownership. Each Route Handler and Server Action must enforce its own server-side authentication and authorization, consistent with the approved P1-A design and the already reviewed Server Actions guidance. Matcher exclusions must not be treated as a security perimeter.

**Review completeness:** this records the supplied Proxy excerpt only. Because the supplied text begins mid-section, the complete local Proxy guide is not claimed as fully reviewed. The local Authentication, Data Security and Route Handler guides also remain substantively outstanding. F0 remains PARTIAL / BLOCKED. No application files, dependencies, tests, database, schema, migrations, environment or deployment configuration were changed. P0 remains FROZEN.

## 16. Complete local Next.js 16.3.6 security-guidance review — 2026-12-06

The owner supplied the complete local documentation collection. It confirms Next.js 16.3.6, all five requested documents present (5/5), zero missing, collection time 2026-12-06 17:16:56 +03:00, 3,405 lines and 124,988 bytes. SHA-256: bbde303c2cacdce3780788eb7ba2b00b2f0df60f1d5fbcfb7d5fab65e3c46df0. Detailed findings and provenance are committed at docs/product-vision/evidence/F0_NEXTJS_16_3_6_LOCAL_SECURITY_GUIDANCE_REVIEW_2026-12-06.md.

### 16.1 Review completion

- Authentication guide: complete file reviewed. Confirms authentication/session/authorization separation; auth-library recommendation; secure cookie attributes and server-side cookie management; optimistic versus secure checks; server-only DAL and minimal DTO recommendations; Proxy as optional optimistic routing only; layouts/UI are not sufficient authorization boundaries; each Server Action and Route Handler must independently verify access.
- Data Security guide: complete file reviewed. Recommends a consistent data-access approach and server-only DAL; secrets restricted to DAL; minimal DTOs and server/client data minimisation; server-only and optional taint defense-in-depth; direct-POST Server Action threat model; input validation; per-action authentication, resource authorization and ownership/IDOR checks; thin actions; minimal serialized return values; rate limiting; no render-time mutation; framework Origin/Host, action-ID and closure encryption are not substitutes for application controls.
- Route Handlers guide: complete file reviewed. App Router handlers use Web Request/Response; supported methods and 405 behavior; no caching by default, GET caching is opt-in; request/runtime data affects prerendering; route/page same-segment conflict; handlers are security-sensitive public API entry points and require independent authentication/authorization.
- Proxy guide and API reference: both complete files reviewed. Next.js 16 renames Middleware to Proxy; intended for request interception/routing and last-resort use, not slow fetching or full session/authorization; one root Proxy entry point; Node.js runtime; no reliance on shared render globals; matcher constants/coverage and Server Function implications; special /_next/data behavior; waitUntil() is background lifecycle only; experimental test utilities; Node/Docker support, no static export and adapter-specific support.
- Previously reviewed asynchronous cookies(), read-only headers() and Server Actions excerpts remain incorporated.

### 16.2 ContractLens application

Apply these findings consistently with approved P1-A Design 1.0 and D-026: Better Auth remains the free self-hosted authentication framework; ContractLens retains tenant and authorization authority; every Server Action and Route Handler independently authenticates/authorizes; tenant/resource ownership is derived from trusted server-side identity; sensitive access is centralized in server-only DAL functions returning minimal DTOs; Proxy/layout/client UI are not authoritative security boundaries; Next.js 16.3.6 async request API contracts apply. No provider or design decision is reopened.

### 16.3 Updated F0 disposition

The local Next.js documentation preflight is COMPLETE (5/5 documents). Better Auth v1.7.29 adapter packaging/import convention is RESOLVED in Section 14. F0 overall remains PARTIALLY VERIFIED / IMPLEMENTATION BLOCKED solely by the outstanding exact ContractLens Prisma 7.10.0 + @prisma/adapter-pg + PostgreSQL interactive transaction commit/rollback acceptance, the unestablished independent isolated non-production database/credentials, and the PostgreSQL runtime/schema versus SQLite migration lock/initial SQL inconsistency under frozen P0 controls. SCIM remains disabled pending exact-stack transaction acceptance.

This section supersedes earlier outstanding-document statements in Sections 10, 12, 13, 14 and 15; those entries remain historical snapshots. No package installation, code, lockfile, schema, migration, database, tests, provider, environment, secret, deployment or production resource was changed. P0 remains FROZEN. P1-A Design 1.0 remains APPROVED / CLOSED. Documentation completion is not implementation authorisation.

## 17. F0 record reconciliation and controlling status — 2026-12-06

Section 16 and the committed evidence record `docs/product-vision/evidence/F0_NEXTJS_16_3_6_LOCAL_SECURITY_GUIDANCE_REVIEW_2026-12-06.md` are the controlling record for the local Next.js documentation preflight. The complete Authentication, Data Security, Route Handlers, Proxy guide and Proxy API reference collection has been reviewed (5/5). Better Auth v1.7.29 Prisma adapter packaging/import convention is resolved as recorded in Section 14.

Earlier statements in Sections 10, 12–15 that the four guides remain outstanding, Proxy is only partially reviewed, or adapter packaging remains unresolved are retained as historical snapshots and are superseded by Sections 16–17.

The only remaining technical F0 gates are exact ContractLens Prisma 7.10.0 + `@prisma/adapter-pg` + PostgreSQL interactive transaction commit/rollback acceptance, establishment of an independently verified isolated non-production database and credentials, and safe resolution of the PostgreSQL runtime/schema versus SQLite migration lock/initial SQL inconsistency under the P0 freeze. No database test, migration, implementation, package installation or production change is authorised by this reconciliation.


## 18. Exact Prisma 7.10.0 / PostgreSQL interactive-transaction acceptance — 2026-12-06

**Result: PASS / COMPLETE.** The exact ContractLens-installed Prisma 7.10.0 + `@prisma/adapter-pg` 7.10.0 stack was executed against an independently isolated disposable PostgreSQL 17 database. The owner ran the test from PowerShell in `D:\\2026 projects\\ContractLens-Current` using the actual generated Prisma client and `PrismaPg` adapter.

Acceptance evidence is preserved in `docs/product-vision/evidence/F0_PRISMA_7_10_0_POSTGRESQL_INTERACTIVE_TRANSACTION_ACCEPTANCE_2026-12-06.md`.

### 18.1 Verified results

- [x] Disposable PostgreSQL 17 cluster was independently established with a loopback-only listener at `127.0.0.1:55432`; synthetic database `contractlens_f0_tx_test`.
- [x] The exact locked Prisma 7.10.0 / Prisma Client 7.10.0 / PostgreSQL adapter 7.10.0 stack connected and completed database-backed operations.
- [x] Prisma interactive transaction commit succeeded.
- [x] A second Prisma interactive transaction deliberately threw and rolled back.
- [x] A subsequent query returned exactly the committed row and confirmed the rolled-back row was absent.
- [x] Disposable probe table cleanup succeeded.
- [x] Test process exited with code 0.
- [x] Existing PostgreSQL Windows service on port 5433 was not used or modified; no customer, Preview or Production database was accessed.

**Controlling conclusion:** the exact-stack native interactive-transaction compatibility gate is COMPLETE / PASS. This verifies the Prisma driver-adapter transaction capability required by the Better Auth Prisma adapter/SCIM path. It is not an end-to-end Better Auth or SCIM test and does not enable SCIM.

### 18.2 F0 status after transaction acceptance

The local Next.js 16.3.6 documentation preflight remains COMPLETE (5/5), and Better Auth v1.7.29 Prisma adapter packaging/import convention remains RESOLVED. The isolated disposable PostgreSQL boundary and exact Prisma interactive transaction commit/rollback are now VERIFIED.

**F0 is COMPLETE / CLOSED as the bounded compatibility-preflight milestone by explicit product-owner direction (2026-12-06).** All F0 acceptance items are complete: local Next.js documentation review (5/5), Better Auth adapter packaging/import resolution, independently isolated disposable PostgreSQL setup, and exact Prisma 7.10.0 + PostgreSQL adapter interactive transaction commit/rollback acceptance. The PostgreSQL runtime/schema versus SQLite migration lock/initial SQL inconsistency is retained as a **deferred P0 technical risk**, not an open F0 acceptance item. It must be validated and resolved through a separately scoped, isolated CI/non-production migration workstream before any migration, deployment or production change.

SCIM remains disabled. Authentication implementation still requires the separate explicit implementation go-ahead defined by the programme controls. The PostgreSQL/SQLite migration inconsistency is a deferred P0 risk and must be validated in isolated CI/non-production before any migration or production-facing rollout. Do not access customer records or the existing PostgreSQL service, inspect or modify migration history, run migrations, install packages, change source/schema, alter environments/secrets, connect providers, deploy or touch production resources as part of this acceptance.

P1-A Design 1.0 remains APPROVED / CLOSED. Overall P1 Enterprise Foundations remains IN PROGRESS. Section 19 is the controlling record for formal closure of the complete F0 Compatibility and Repository Preflight milestone; this Section 18 records the exact-stack transaction evidence.


## 19. Formal F0 milestone closure — product-owner direction — 2026-12-06

**F0 — Compatibility and repository preflight: COMPLETE / CLOSED.**

The product owner explicitly authorised formal closure of the entire F0 milestone on 2026-12-06 after reviewing the successful owner-executed exact-stack transaction acceptance. The closure includes:

- [x] ContractLens locked Prisma 7.10.0, Prisma Client 7.10.0 and `@prisma/adapter-pg` 7.10.0 identified and verified.
- [x] Better Auth v1.7.29 Prisma adapter packaging and import convention resolved.
- [x] Local Next.js 16.3.6 security/request documentation reviewed completely (5/5), with durable evidence.
- [x] Separate disposable PostgreSQL 17 cluster established, loopback-only at `127.0.0.1:55432`, with independent synthetic database and credentials.
- [x] Actual generated Prisma client and PrismaPg adapter connected to the disposable database.
- [x] Interactive transaction commit passed.
- [x] Interactive transaction rollback passed.
- [x] Follow-up database query verified the committed row remained and rolled-back row was absent.
- [x] Probe table cleanup passed and process exited with code 0.
- [x] Detailed acceptance evidence committed at `docs/product-vision/evidence/F0_PRISMA_7_10_0_POSTGRESQL_INTERACTIVE_TRANSACTION_ACCEPTANCE_2026-12-06.md`.

### 19.1 Deferred P0 risk — not an F0 closure condition

The known PostgreSQL runtime/schema versus SQLite migration lock/initial SQL inconsistency remains a real technical risk. The product owner has directed that this be carried forward for later CI/non-production validation. It is not represented as fixed or tested by the F0 transaction test.

Before any migration, schema rollout or deployment depending on this database path:
- establish a dedicated isolated CI/non-production database and disposable test data;
- verify the intended provider, schema and complete migration sequence from a clean database;
- exercise migration, rollback/recovery and application compatibility in CI;
- record the approved database-provider/migration strategy and evidence;
- obtain the required separate approval before changing P0-controlled migration history or any shared/production database.

The existing PostgreSQL service, customer data, Preview/Production databases and migration history remain outside the F0 test scope. P0 remains frozen until separately authorised.

### 19.2 Closure boundary and next sequence

F0 is formally COMPLETE / CLOSED. This closure does not claim the deferred migration inconsistency is resolved, does not enable SCIM, and does not itself authorise package installation or application-source changes.

P1-A Design 1.0 remains APPROVED / CLOSED. The product owner subsequently gave explicit implementation authorisation for **F1 — Core identity and session foundation** on 2026-12-06. F1 implementation has started on `feature/p1-f1-core-identity-session`. The deferred P0/CI database compatibility work is not a blocker to F1 code development; it remains a later validation requirement before migration or production-facing rollout.


## 20. P1-F1 implementation authorisation and start — 2026-12-06

**Decision:** IMPLEMENTATION AUTHORISED.

The product owner explicitly authorised implementation of P1-F1 after the planning baseline and documented package/framework compatibility review. The authorisation covers the free Better Auth core and Prisma adapter pins, application source changes, Prisma schema changes, tests and supporting documentation on a dedicated feature branch. The owner directed that F1 coding proceed without treating the deferred P0 database-provider validation as a coding blocker; CI/CD validation may be used later where required.

**Branch:** `feature/p1-f1-core-identity-session`, created from `main` at `9d1e4a5ff300920fcd28cf28b838cab795c88c8f`.

**Initial code work committed:** Better Auth server/client setup; Next.js auth endpoint; identity/session/account/verification and internal-principal Prisma models; session principal resolution and 12-hour absolute-session policy; sign-in/sign-up UI; session-aware home-page controls; authentication checks added to all eight existing protected API route files; fail-closed resource-access gate pending F2; Node built-in session-policy tests; and a non-secret environment template.

**Draft review:** [P1-F1 implementation pull request #1](https://github.com/Pedurabo/ContractLens/pull/1).

**Outstanding validation — not passed yet:**
- Regenerate `package-lock.json` for the two new exact dependencies and perform a clean install.
- Regenerate Prisma Client from the updated schema.
- Execute session-policy tests, TypeScript type-check, ESLint and Next.js build.
- Exercise Better Auth sign-up/sign-in/sign-out, one-hour inactivity expiry, 12-hour absolute expiry and session revocation against an isolated test database.
- Complete F2 tenant/resource authorization before enabling protected document/chat/analysis access.

No database migration has been generated or applied, and no shared or production database, provider, secret, deployment or customer data has been touched. The known PostgreSQL runtime/schema versus SQLite migration-history inconsistency remains deferred for CI/CD validation; it is not represented as fixed and does not reopen F0.

**Current state:** F0 COMPLETE / CLOSED; P1-A APPROVED / CLOSED; P1-F1 IMPLEMENTATION IN PROGRESS / AUTHORISED.
