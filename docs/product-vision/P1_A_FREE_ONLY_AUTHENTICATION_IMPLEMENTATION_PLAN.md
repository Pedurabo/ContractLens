# ContractLens — Free-Only Authentication and Tenant Identity Implementation Plan

**Status:** Product-owner direction recorded 2026-12-06; self-hosted open-source implementation path selected for detailed design/preflight. No packages installed and no application implementation performed.  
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
| Locally installed Next.js 16.3.6 integration/security guides required by root `AGENTS.md` | **NOT VERIFIED** — GitHub source review cannot substitute for the required local installed documentation |
| Isolated non-production database and independent credentials | **NOT VERIFIED** |
| Package installation/schema migration/source change | **NOT PERFORMED** |

**F0 disposition:** PARTIAL / BLOCKED. The existing PostgreSQL runtime does match Better Auth's documented Prisma 7/PostgreSQL integration pattern, but that is not proof of this exact adapter's SCIM transaction behaviour or safe migration readiness. Do not install packages or generate/apply migrations until the SQLite/PostgreSQL migration inconsistency, local Next.js guide requirement and isolated non-production database boundary are resolved. P0 remains frozen.
