# P1-F1 — Core Identity and Session Foundation: File-Level Implementation Plan and Test Matrix

**Document status:** PLANNING BASELINE — 2026-12-06  
**Milestone:** P1-F1 — Core identity and session foundation  
**Planning branch:** `product/enterprise-platform-vision`  
**Application source branch:** `feature/p1-f1-core-identity-session`  
**Read-only source baseline:** `9d1e4a5ff300920fcd28cf28b838cab795c88c8f`  
**Governing design:** Approved P1-A Identity, Tenant and Server-Side Access-Control Architecture Design 1.0  
**Implementation status:** IN PROGRESS / NOT ACCEPTED — implementation was explicitly authorised on 2026-12-06; latest consolidated CI run #46 passed, but the final bounded acceptance review records open exit criteria in Section 19.

---

## 1. Purpose and status

This document records the approved file-level plan and test matrix for F1. Implementation authorisation was subsequently granted on 2026-12-06; see the execution and CI addenda below. This document does not authorise database migration, shared/production database access, provider connections, environment/secret changes, deployment or production operations.

The first F1 checklist item, confirming scope against P1-A Design 1.0, is complete. This document addresses the second item: a proposed file-level implementation plan and test matrix.

## 2. F1 objective and boundaries

F1 establishes the free, self-hosted Better Auth core identity and ContractLens application-session foundation. It must provide a verified server-side principal/session boundary, safe session lifecycle controls, and reusable server-only authentication helpers. It must prepare every protected Route Handler and any future Server Action to enforce authentication independently.

ContractLens—not Better Auth—remains authoritative for:
- Stable internal user identity and verified external identity links.
- Organisation and workspace membership and active context.
- Roles, permissions, resource ownership and object-level authorization.
- External ShareGrants and derived-resource lineage.
- Assurance, audit, recovery and revocation policy.

### 2.1 In-scope F1 capabilities

1. Core Better Auth server configuration using the approved free, self-hosted framework direction.
2. Application account identity resolution and mapping to a stable internal ContractLens principal.
3. Server-managed application sessions and trusted server-side session lookup.
4. Secure cookie configuration and trusted-origin/CSRF configuration consistent with the pinned framework and Next.js 16.3.6.
5. Session expiry, rotation and revocation foundations.
6. A shared server-only authentication boundary usable by Route Handlers and future Server Actions.
7. Server-only data-access conventions and minimal DTOs for any identity/session data returned to the UI.
8. Authentication checks at every protected Route Handler and Server Action; no reliance on Proxy, layouts or client-side UI as the security boundary.
9. Regression coverage proving that existing workflows remain technically compatible with authenticated request handling.
10. A test and CI acceptance path, subject to confirming the repository's actual DevOps workflow before changing it.

### 2.2 Normative session and identity controls

- Use the approved 12-hour absolute authenticated-session lifetime and one-hour inactivity timeout.
- Rotate session identifiers after authentication and privilege changes.
- Use Secure, HttpOnly and SameSite cookie settings appropriate to local development and deployed HTTPS environments.
- Never expose session tokens, provider secrets or server-only authentication configuration to browser code.
- Resolve the internal principal from the validated server-side Better Auth session and verified identity-link record.
- Federated identity links, when introduced later, must use verified issuer + subject. Never auto-link by email, domain or display name.
- Never trust client-supplied user ID, tenant ID, workspace ID, role or permission as authenticated authority.
- Fail closed for missing, malformed, expired, revoked or ambiguous sessions.
- Implement ContractLens-local session denial/revocation. Provider logout or provider-side token revocation is supplemental, not authoritative.
- Preserve D-014: authorisation-decision caches must not exceed five seconds; active streams/downloads must revalidate at least every five seconds; global denial must occur within 30 seconds after a successful revocation commit. The full cross-resource and multi-instance acceptance spans F1, F2 and F5; F1 must provide the session-level primitives and evidence needed by those later tests.

### 2.3 Explicit exclusions and sequencing

| Area | Owning milestone | F1 treatment |
|---|---|---|
| Organisation/workspace membership resolution, active workspace selection, resource ownership and object-level authorization | F2 | Define integration seam only; do not claim F2 controls are implemented |
| External invitations, ShareGrants, recipient binding and resource-scoped external access | F2 | Out of F1 implementation |
| MFA A1/A2/A3, factor enrollment/reset and protected-operation assurance | F3 | Preserve policy boundaries; do not claim assurance implementation |
| Authoritative security audit ledger, administrative history and audit export | F3 | Do not substitute ordinary application logs |
| Full account/factor recovery and D-018 sole-Owner organisational ownership recovery | F3 | F1 covers session expiry, logout, revocation and safe re-authentication only |
| Operator-managed OIDC/SAML | F4 | Disabled/deferred until F4 approval |
| SCIM provisioning | F4 | Remains disabled; no provisioning plugin activation |
| Programme-wide security, tenant-isolation and release acceptance | F5 | F1 supplies evidence; does not close F5 |
| PostgreSQL runtime/schema versus SQLite migration inconsistency | Separate P0/CI workstream | Open risk; no migration or database operation under this plan |

**Critical sequencing rule:** authentication alone does not authorise access to a document, chat, message, citation or derived artifact. No F1 intermediate state may expose protected content merely because a session is valid. Protected routes must remain deny-by-default until the required F2 resource and tenant authorization checks are present. F1 is not a production-release milestone by itself.

## 3. Source baseline reviewed

The authoritative `main` tree is commit `9d1e4a5ff300920fcd28cf28b838cab795c88c8f` (52 tracked tree entries; GitHub tree response was not truncated). Read-only inspection reconfirmed:

- Next.js `16.3.6`; React and React DOM `19.2.8`.
- Prisma, Prisma Client and `@prisma/adapter-pg` dependency ranges are `^7.10.0`; generated Prisma client is under `src/generated/prisma`.
- Existing Prisma client singleton and PostgreSQL adapter are in `lib/prisma.ts`.
- `prisma/schema.prisma` currently contains only Document, DocumentChunk, Chat, Message and Citation; no identity/session/tenant models.
- No Better Auth package is declared in the current `package.json`.
- `AGENTS.md` requires version-matched local Next.js documentation to be reviewed before source changes. The five-file Next.js 16.3.6 security/request documentation review is recorded as complete in F0 evidence.
- The current tree contains no `.github/workflows`, test directory or visible test configuration. `package.json` exposes `dev`, `build`, `start` and `lint` scripts only. This is a source-tree observation, not a claim about external CI.
- No root `proxy.ts` or `middleware.ts` appears in the inspected tree.
- No Server Action module was identified in the inspected application tree; all current protected entry points listed below are Route Handlers.

The source review is not a live-production penetration test. Hosting-side controls remain unknown.

## 4. Proposed file-level change map

The following are proposed implementation targets, not files already created or approved for editing. Final names and exact APIs must be checked against the pinned Better Auth and Next.js documentation during the compatibility task.

### 4.1 New authentication modules and route

| Proposed path | Responsibility | F1 controls |
|---|---|---|
| `lib/auth/server.ts` | Server-only Better Auth configuration and Prisma adapter wiring | Keep secrets server-side; configure approved cookie/session/origin policy; expose no provider secrets to clients |
| `lib/auth/client.ts` | Minimal browser client for sign-in/sign-up UI interactions, only if required by the selected Better Auth flow | No database access, secrets or privileged session operations |
| `lib/auth/session.ts` | Server-only validated session lookup, internal-principal resolution and typed session result | Fail closed; no client claims; no unscoped database access |
| `lib/auth/require-session.ts` | Shared Route Handler / Server Action authentication guard | Return a consistent unauthenticated response; never rely on Proxy or layout checks |
| `app/api/auth/[...all]/route.ts` | Better Auth request handler endpoint | Export only supported HTTP methods; enforce trusted origin and framework security configuration |
| `app/(auth)/sign-in/page.tsx` | Sign-in experience | No secret/token exposure; generic failure messages; accessible form behaviour |
| `app/(auth)/sign-up/page.tsx` | Account creation experience, if the approved credential and verification flow supports it | No automatic tenant membership or role assignment |
| `app/(auth)/layout.tsx` | Optional shared unauthenticated-page shell | Presentation only; not an authorization boundary |

The exact sign-in method, email-verification behaviour and secure account-bootstrap path are not assumed by P1-A. They must be explicitly resolved before implementation. No paid email/SMS service may be introduced. If a secure free delivery path is unavailable for a required workflow, defer that workflow rather than weakening verification.

### 4.2 Existing files expected to change

| Existing path | Planned F1 change | Boundary |
|---|---|---|
| `lib/prisma.ts` | Reuse the existing Prisma singleton/adapter; change only if the pinned adapter integration proves it necessary | No database connection to shared/production resources |
| `prisma/schema.prisma` | Add only the Better Auth-required identity/session models and approved internal identity-link structure, after schema review | Schema edits and migration generation remain gated by separate P0/CI approval |
| `app/api/documents/route.ts` | Add independent authentication guard to GET and POST | F2 must add tenant/resource authorization before any protected content is released |
| `app/api/documents/[id]/route.ts` | Add independent authentication guard to GET and DELETE | F2 owns tenant-scoped lookup, ownership and delete permission |
| `app/api/documents/[id]/chats/route.ts` | Add independent authentication guard to GET | F2 owns document/chat/message/citation scope |
| `app/api/chat/route.ts` | Add independent authentication guard to POST before protected reads, writes or model calls | F2 owns document/chat relationship and source authorization |
| `app/api/chat/multi/route.ts` | Add independent authentication guard to POST before loading any selected source or calling the model | F2 owns authorization of every selected document and common scope |
| `app/api/chat/stop/route.ts` | Add independent authentication guard to POST | F2 owns message → chat → document ownership and stop permission |
| `app/api/compare/route.ts` | Add independent authentication guard to POST before loading either document | F2 owns authorization of both documents and common scope |
| `app/api/research/route.ts` | Add independent authentication guard to POST before retrieval, tool execution or stream creation | F2 owns source authorization and resource-scope revalidation |
| `app/page.tsx` | Add only the required signed-in/signed-out navigation and session UX | Client state is informational only |
| `app/documents/[id]/page.tsx` | Handle unauthenticated/session-expired responses without losing the user's safe navigation context | No client-side authorization decisions |
| `app/chat/multi/page.tsx` | Handle authentication state and denial responses | No client-side tenant claims |
| `app/compare/page.tsx` | Handle authentication state and denial responses | No client-side tenant claims |
| `app/research/page.tsx` | Handle authentication state and denial responses | No client-side tenant claims |
| `app/layout.tsx` | Only if a minimal session-aware UI provider is proven necessary | Root layout is not a security boundary |
| `package.json` / `package-lock.json` | Add only approved, exactly pinned free packages after compatibility approval | No install or lockfile edit during planning |

### 4.3 Proxy decision

Do not introduce `proxy.ts` merely to make authentication appear complete. P1-A permits Proxy only for coarse navigation redirects or other justified optimistic handling. Every Route Handler and Server Action must independently enforce its own server-side checks. If a Proxy is later justified, its matcher and bypass behaviour require dedicated tests and it must not become the sole control.

## 5. Test strategy and matrix

No test framework or CI workflow is currently evidenced in the inspected `main` tree. The test-runner choice and any dependency addition remain part of the version/compatibility review. Tests must run against isolated synthetic data and a disposable non-production database only. Do not use the existing PostgreSQL service, Preview/Production databases or customer data.

### 5.1 Authentication and entry-point tests

| ID | Scenario | Expected result | Scope |
|---|---|---|---|
| F1-AUTH-01 | No session calls every protected Route Handler method | Consistent unauthenticated denial; no protected record read/write | F1 |
| F1-AUTH-02 | Malformed, expired, revoked or unknown session cookie | Fail closed; no fallback to anonymous/global access | F1 |
| F1-AUTH-03 | Direct HTTP request bypasses page navigation or any Proxy | Route Handler independently denies unauthenticated request | F1 |
| F1-AUTH-04 | Direct POST to any Server Action introduced later | Action independently authenticates, authorizes, validates input and constrains output | F1 / ongoing |
| F1-AUTH-05 | Authentication check occurs before protected database reads, writes, model calls or stream creation | No protected side effect before authentication succeeds | F1 |
| F1-AUTH-06 | Client submits userId, tenantId, workspaceId, role or permission fields | Server ignores them as authority; principal comes from validated session | F1/F2 |
| F1-AUTH-07 | Better Auth or session store is unavailable | Fail closed; no unverified cached identity | F1 |
| F1-AUTH-08 | Authentication route receives untrusted origin/CSRF attempt | Rejected according to pinned framework's trusted-origin/CSRF controls | F1 |
| F1-AUTH-09 | Sign-in error for unknown account versus incorrect credential | No account enumeration through distinguishable responses | F1 |
| F1-AUTH-10 | Server-only auth module is imported from a client component | Build/type boundary rejects the import; no secret enters client bundle | F1 |

### 5.2 Session lifecycle tests

| ID | Scenario | Expected result | Scope |
|---|---|---|---|
| F1-SESSION-01 | Successful authentication | Server issues a new opaque/session credential with approved cookie attributes | F1 |
| F1-SESSION-02 | Absolute session lifetime reaches 12 hours | Session is rejected and re-authentication required | F1 |
| F1-SESSION-03 | Inactivity reaches one hour | Session is rejected and re-authentication required | F1 |
| F1-SESSION-04 | Authentication or privilege change | Session identifier is rotated; old identifier no longer authenticates | F1 |
| F1-SESSION-05 | User signs out | Current application session is invalidated server-side | F1 |
| F1-SESSION-06 | Administrative/user-triggered session revocation | Revoked session is denied on the next protected request | F1 |
| F1-SESSION-07 | All-session revocation after account-security event | All affected ContractLens sessions are denied; stale provider tokens do not restore access | F1/F3 |
| F1-SESSION-08 | Browser refresh, multiple tabs and concurrent requests | Session state remains consistent; no accidental privilege expansion | F1 |
| F1-SESSION-09 | Session expiry during a long-running stream | Stream checks session/authorization state and terminates within the approved bound | F1/F2/F5 |
| F1-SESSION-10 | Multi-instance session revocation | Global denial occurs within 30 seconds of committed revocation | F1/F2/F5 |

### 5.3 Identity-linking tests

| ID | Scenario | Expected result | Scope |
|---|---|---|---|
| F1-LINK-01 | Same verified issuer + subject is seen again | Resolves to the same stable internal user | F1 |
| F1-LINK-02 | Same email appears under a different issuer/subject | No automatic account merge | F1 |
| F1-LINK-03 | Unverified email, display name or domain matches an existing user | No automatic account link | F1 |
| F1-LINK-04 | Duplicate issuer + subject identity link | Uniqueness constraint rejects duplicate mapping | F1 |
| F1-LINK-05 | Provider subject changes or issuer is untrusted | Fail closed; no silent identity reassignment | F1 |

### 5.4 Data-access and DTO tests

| ID | Scenario | Expected result | Scope |
|---|---|---|---|
| F1-DAL-01 | Route Handler calls a protected data-access function without a verified principal | Denied by server-only boundary | F1 |
| F1-DAL-02 | DTO returned to a client component | Contains only explicitly permitted profile/session display fields | F1 |
| F1-DAL-03 | Session token, cookie, password hash or provider secret appears in serialized output | Test fails; sensitive field is never serialized | F1 |
| F1-DAL-04 | Auth configuration or database module enters browser bundle | Build/import boundary rejects it | F1 |
| F1-DAL-05 | Protected endpoint is invoked with a valid session but no F2 resource authorization | Protected content remains denied; no authentication-only data disclosure | F1/F2 boundary |

### 5.5 Existing workflow regression matrix

Run with synthetic fixtures and an authenticated test principal. Until F2 resource authorization is complete, the test harness must not turn authentication alone into production data access.

| ID | Existing workflow | Regression expectation |
|---|---|---|
| F1-REG-01 | Document list and upload | Existing request/response contract and upload/extraction behaviour remain compatible |
| F1-REG-02 | Document detail and deletion | Existing response and lifecycle behaviour remain compatible; access is denied until F2 scope is enforced |
| F1-REG-03 | Document chat history and citations | History/citation response shape remains compatible; no access bypass |
| F1-REG-04 | Single-document Q&A and streaming | Message generation, citation persistence and stream lifecycle remain compatible |
| F1-REG-05 | Multi-document Q&A | Every source remains represented; no mixed-scope access before F2 |
| F1-REG-06 | Stop generation | Only an authorised generation can be stopped; no client-controlled final content becomes trusted |
| F1-REG-07 | Two-document comparison | Comparison response shape and evidence remain compatible; both resources require F2 authorization |
| F1-REG-08 | Research workflow | Tool execution, streaming and citations remain compatible within authorised source scope |
| F1-REG-09 | Session expiry while using a workflow | UI handles re-authentication without treating stale client state as authority |
| F1-REG-10 | Existing navigation and error states | No regressions in routing, loading, error or empty states |

### 5.6 F1 exit evidence and cross-milestone tests

F1 cannot close until:
- Every protected Route Handler independently authenticates and no protected data is exposed without the F2 authorization boundary.
- Session lifetime, inactivity, rotation, logout and revocation tests pass.
- Server-only modules and minimal DTO controls are verified.
- The regression suite proves existing workflows remain compatible.
- The exact free-only dependency/framework compatibility record is complete.
- CI execution evidence is recorded if CI is part of the approved delivery path.
- No unresolved high-severity F1 security finding remains without explicit risk acceptance.

D-014's five-second cache/stream and 30-second global revocation criteria must be tested across the complete F1/F2/F5 implementation before release acceptance. F1 unit tests alone cannot be reported as proof of the full multi-instance revocation requirement.

## 6. Dependency, schema and environment gates

### 6.1 Free package/version and framework compatibility review — COMPLETE (2026-12-06)

The read-only package-lock inspection and tag-pinned Better Auth v1.7.29 manifest review confirm the following compatible baseline:

| Component | Exact current / proposed version | Licence / compatibility result |
|---|---:|---|
| `better-auth` | **1.7.29** proposed F1 pin | MIT; declares Next.js `^14 || ^15 || ^16`, React/React DOM `^18 || ^19`, Prisma and Prisma Client `^5 || ^6 || ^7`, and `pg ^8` peer compatibility |
| `@better-auth/prisma-adapter` | **1.7.29** proposed F1 pin | MIT; declares Prisma and Prisma Client `^5 || ^6 || ^7` peer compatibility |
| Next.js | **16.3.6** locked | Satisfies Better Auth's `^16` peer range; local Next.js 16.3.6 security/request documentation review is complete (5/5) |
| React / React DOM | **19.2.8** locked | Satisfies Better Auth's React `^19` peer ranges and the locked Next.js peer contract |
| Prisma CLI / Prisma Client / `@prisma/adapter-pg` | **7.10.0** locked | Satisfies Better Auth and its Prisma adapter's Prisma 7 peer ranges; exact PrismaPg interactive commit/rollback passed in F0 against disposable PostgreSQL 17 |
| `pg` | **8.23.0** locked | Satisfies Better Auth's `pg ^8` peer range |
| Node.js | **22.17.0** in owner-run F0 test | Satisfies Prisma 7.10.0's Node 22.12+ requirement and Next.js's Node 20.9+ minimum |

**Supported installation/import convention:** install the version-aligned `@better-auth/prisma-adapter@1.7.29` package and import `prismaAdapter` from `better-auth/adapters/prisma`. Do not create a competing direct import from the standalone adapter package. The Better Auth v1.7.29 package manifest exports this subpath. The Next.js App Router integration uses `toNextJsHandler(auth)` from `better-auth/next-js` in `app/api/auth/[...all]/route.ts`.

**F1 dependency scope:** only `better-auth@1.7.29` and `@better-auth/prisma-adapter@1.7.29` are proposed for the F1 core. Do not install `@better-auth/sso` or `@better-auth/scim` in F1; those remain F4-only and SCIM stays disabled. All selected F1 packages are free/MIT; no managed identity provider, Better Auth Infrastructure, paid email/SMS or paid add-on is included.

**Compatibility disposition:** documented package and framework compatibility is **CONFIRMED** by pinned-release package metadata, official Next.js integration guidance and the F0 exact Prisma/PrismaPg transaction test. This is not an end-to-end Better Auth runtime test. The first implementation smoke test must still verify auth initialization, Prisma adapter startup, session creation/read/logout and cookie behaviour on the exact ContractLens runtime. No package has been installed and no lockfile has changed.

**Evidence references:** [Better Auth 1.7.29 package](https://www.npmjs.com/package/better-auth); [Prisma adapter 1.7.29](https://www.npmjs.com/package/@better-auth/prisma-adapter); [Better Auth Next.js integration](https://better-auth.com/docs/integrations/next); [F0 Prisma/PostgreSQL transaction acceptance](evidence/F0_PRISMA_7_10_0_POSTGRESQL_INTERACTIVE_TRANSACTION_ACCEPTANCE_2026-12-06.md); [F0 Next.js 16.3.6 security guidance review](evidence/F0_NEXTJS_16_3_6_LOCAL_SECURITY_GUIDANCE_REVIEW_2026-12-06.md).

1. Keep the exact F1 pins at Better Auth core 1.7.29 and Prisma adapter 1.7.29. No install is authorised by this planning record.
2. ContractLens currently uses Prisma/Client/`@prisma/adapter-pg` 7.10.0 and a generated client in `src/generated/prisma`. F0's disposable PostgreSQL 17 test proved interactive transaction commit/rollback on the exact Prisma adapter stack; it did not test Better Auth schema migration or end-to-end auth.
3. The PostgreSQL runtime/schema versus SQLite migration lock/initial SQL inconsistency remains an open P0 technical risk. No migration, schema rollout, shared database or production action is permitted until the separately approved isolated CI/non-production validation resolves the intended provider and migration sequence.
4. No provider account/connection, paid plan, Better Auth Infrastructure, paid email/SMS, secrets or deployment configuration may be introduced by this plan.
5. SCIM remains disabled. Do not activate `@better-auth/scim` in F1.
6. Better Auth Organization plugin is not the authority for ContractLens membership or permissions. Do not enable it unless a later approved implementation design proves exact semantic compatibility.

## 7. Open decisions to close before implementation approval

- Confirm the primary sign-in method and account-bootstrap model; P1-A selects the framework but does not silently decide every credential UX detail.
- Confirm whether account email verification is required at initial launch and identify a secure free delivery method. If none is available, defer email-dependent workflows rather than weakening verification.
- Confirm whether F1 will create the Better Auth-required schema in the same release as the session code or keep the migration as a separately gated change after P0/CI validation.
- Confirm the minimal sign-in/sign-up UI and signed-in navigation changes.
- Confirm test runner and CI integration approach against the actual DevOps configuration; the inspected `main` tree contains no workflow file.
- Define the session-revocation operation ownership and administrative entry point without prematurely implementing F3's full audit/admin controls.

No decision above may be silently resolved through a package default or plugin default.

## 8. Implementation authorisation and execution record

**Approval received — 2026-12-06:** The product owner explicitly authorised F1 application implementation on a dedicated branch, including the two exact free package pins, source changes and tests. The product owner directed that the deferred database-provider validation not block F1 coding and be carried as a later CI/CD validation item. F0 remains COMPLETE / CLOSED. The provider/migration inconsistency is not claimed to be technically resolved; no shared or production database operation is included in this F1 work.

**Implementation branch:** `feature/p1-f1-core-identity-session`, created from `main` at `9d1e4a5ff300920fcd28cf28b838cab795c88c8f`.

**Initial implementation changes committed:** exact Better Auth dependency pins in `package.json`; Better Auth server/client configuration; Prisma identity/session/principal models; server-side session and absolute-lifetime policy helpers; auth API route; sign-in/sign-up pages; session-aware home-page controls; authentication guards added to all eight existing protected API route files; protected data endpoints fail closed until F2 tenant/resource authorization is implemented; Node built-in session-policy tests and environment-variable template added.

**Initial outstanding verification (superseded by the later CI addenda):** the lockfile, generated Prisma Client, CI checks and runtime acceptance have since been completed as described in Sections 9–13. No migration has been generated or applied. F1 remains open for the session-rotation, broader revocation and existing-workflow acceptance listed in Section 13; F2 resource authorization remains a separate subsequent milestone.

**Current disposition:** F1 implementation IN PROGRESS / AUTHORIZED. Scope, file-level plan/test matrix, documented package compatibility, CI build and bounded runtime acceptance are complete. Remaining F1 session-rotation, broader revocation and workflow/release acceptance remain open.


## 9. Initial CI evidence and corrective work — 2026-12-06

GitHub Actions validation run [#3](https://github.com/Pedurabo/ContractLens/actions/runs/47668406011) executed on the initial implementation revision.

**Passed steps:**
- [x] Lockfile resolution completed successfully in the CI workspace for Better Auth 1.7.29 and @better-auth/prisma-adapter 1.7.29.
- [x] Clean `npm ci` installation succeeded.
- [x] Prisma Client generation from the expanded schema succeeded.
- [x] Session-policy unit tests passed.
- [x] Generated lockfile artifact was preserved (artifact ID `15996165300`, name `p1-f1-generated-package-lock`).

**Type-check result:** FAILED on the initial revision. The failure exposed:
- An overly broad explicit Better Auth return type that erased the concrete inferred options type.
- An unconditional early return in the temporary F2 fail-closed gate that caused TypeScript to treat the existing route bodies as unreachable and lose normal null narrowing.
- The workflow invoked TypeScript before generating Next.js 16 route/layout global types.

**Corrective commits on the feature branch:**
- `bed7a1d`: model the F2 fail-closed authorization gate with an explicitly boolean decision result.
- `86e34e9` through `9e08bdc`: update all eight protected API route handlers to use the typed gate.
- `4dac176`: preserve the concrete inferred Better Auth instance type through a factory return type.
- `4905d4b`: generate Next.js types before running TypeScript.

These corrections are committed, but a successful rerun against the corrected branch head has not yet been observed. Do not mark type-check, lint or build complete based on the initial run. The initial run skipped lint/build after the type-check failure.

**Lockfile state:** CI generated a valid lockfile v3 with both exact root pins and package integrity metadata. The artifact has not yet been committed to the repository branch. The branch's tracked `package-lock.json` therefore remains stale until the generated lockfile is committed.

**Current verification disposition:** dependency resolution PASS; clean install PASS; Prisma generation PASS; session policy tests PASS; type-check FAILED on initial revision with corrective code committed but rerun pending; lint/build NOT RUN.


## 10. Implementation and CI status reconciliation — 2026-12-06

**Implementation status:** F1 implementation is authorised and active on `feature/p1-f1-core-identity-session`. The package manifest and lockfile contain the exact Better Auth 1.7.29 and Prisma adapter 1.7.29 pins; the lockfile synchronization is committed as `1c7846f`. Core server/client auth modules, session policy, auth endpoint, sign-in/sign-up pages, home-page session controls, Prisma auth/principal models, eight protected API route guards, tests and environment template are committed. Protected data routes deliberately return a fail-closed 503 until F2 tenant/resource authorization exists.

**Observed CI run #23:** dependency lock resolution PASS; clean `npm ci` PASS; Prisma Client generation PASS; session-policy tests PASS; Next.js type generation PASS; TypeScript type-check PASS. Repository-wide ESLint failed with 35 errors and 5 warnings in existing chat, compare, document, research, extraction and API handler code. The changed API route files received only the F1 guard additions; reported explicit-any findings are existing handler code, and the UI/extraction findings are outside F1's implementation delta. These findings are retained as legacy lint debt rather than broad unrelated refactoring.

**Bounded lint response:** workflow commit `866e9e8` keeps the repository's configured ESLint rules intact and scopes the F1 acceptance lint command to `lib/auth`, `app/api/auth`, `app/sign-in`, `app/sign-up` and the F1-updated `app/page.tsx`. This is not a claim that repository-wide lint is clean. The legacy lint baseline must remain visible and be remediated in a separately scoped quality task. CI run #24 validates this F1-owned lint scope and proceeds to production build if it passes.

**Still outstanding:** run #24 final result; production build; Better Auth runtime smoke tests for auth initialization, Prisma adapter startup, sign-up/sign-in, session read, logout, cookie attributes, absolute/inactivity expiry and revocation; route-level denial/no-data-disclosure tests; and F2 resource authorization before any protected data route is enabled. No migration was generated or applied; no shared/production database, provider account, environment secret or deployment was touched.

**Disposition:** F1 remains IN PROGRESS. TypeScript and session-policy unit tests are verified PASS in run #23. Do not close F1 or proceed to F2 until the remaining F1 runtime/session and route acceptance evidence is recorded. F0 remains COMPLETE / CLOSED. The PostgreSQL runtime/schema versus SQLite migration inconsistency remains deferred and unresolved; it does not block F1 coding but must be validated through separately approved isolated CI/non-production work before migration or production rollout.


## 11. CI build environment correction — 2026-12-06

Run #24 ([GitHub Actions](https://github.com/Pedurabo/ContractLens/actions/runs/47669673476)) passed dependency installation, Prisma generation, session-policy tests, Next.js type generation, TypeScript and the F1-owned ESLint command. The Next.js production build failed while collecting `/api/chat/multi` because the pre-existing `lib/gemini.ts` throws at module import when `GEMINI_API_KEY` is absent. This is a build-environment requirement; the failure did not indicate an authentication implementation error and no Gemini API request was made.

Commit `22e2453` adds `GEMINI_API_KEY: contractlens-ci-build-placeholder` only to the GitHub Actions job environment, with an explicit comment that it is a build-time placeholder and CI never calls the Gemini API. It is not a real provider credential, is not stored as a secret, and must never be used outside the isolated CI build. Run #25 is executing against this correction.

**Current disposition:** F1 remains IN PROGRESS. F1-owned lint passed in run #24. Production build is pending run #25. Better Auth runtime/session lifecycle acceptance and protected-route no-data-disclosure regression evidence remain outstanding. Repository-wide legacy lint debt remains separately tracked; no ESLint rules were disabled. No migration, shared/production database, provider connection, secret or deployment was touched.


## 12. CI run #25 production-build result — 2026-12-06

Run [#25](https://github.com/Pedurabo/ContractLens/actions/runs/47669849147) for commit `22e2453114c2532bcf08a7927d3289e5cefabe57` completed with job conclusion `success` (one warning). The following CI checks passed:

- [x] Locked dependency installation.
- [x] Prisma Client generation.
- [x] Session-policy unit tests.
- [x] Next.js type generation.
- [x] TypeScript type-check.
- [x] F1-owned ESLint validation; configured rules were not disabled.
- [x] Next.js production build, with the inert CI-only Gemini build placeholder; no real provider credential or API call.

This closes the CI build-validation task only. Repository-wide ESLint remains non-clean due to the separately recorded legacy baseline findings; the scoped F1 lint result must not be represented as a repository-wide lint pass.

**F1 remains IN PROGRESS.** Runtime acceptance is still required for auth initialization and Prisma adapter startup; sign-up/sign-in; server-side session resolution; logout; secure cookie attributes; one-hour inactivity and 12-hour absolute expiry; session rotation and revocation; and protected-route unauthenticated denial/no-data-disclosure. Protected data routes must remain fail-closed until F2 tenant/resource authorization is implemented. No migration was generated/applied, no shared/production database or customer data was accessed, and no provider connection, secret or deployment was changed.


## 13. Runtime authentication and protected-route acceptance — 2026-12-06

GitHub Actions run [#30](https://github.com/Pedurabo/ContractLens/actions/runs/47671554027) passed for commit `df5eb1c109fed198f63a83d2f0004dc4e9b97de2`. The complete job covered clean dependency installation, Prisma Client generation, disposable PostgreSQL schema provisioning, session-policy unit tests, Next.js type generation, TypeScript, F1-owned ESLint, production build and runtime acceptance.

**Test environment:** fresh GitHub Actions PostgreSQL 17 service; schema synchronized using `prisma db push` with the repository's Prisma 7 config. This was a disposable schema-only operation and did not execute migration files or touch a shared/production database. The service was removed at job completion.

**Runtime assertions passed:**
- [x] Unauthenticated GET/POST requests to all eight protected API route files returned 401 with `Cache-Control: no-store`.
- [x] Sign-up created the Better Auth user and active ContractLens principal.
- [x] Production session cookie included HttpOnly, Secure and SameSite=Lax.
- [x] Server-side session lookup succeeded.
- [x] Sign-in succeeded and issued a new session cookie.
- [x] Inactivity expiry rejected the expired database session.
- [x] Absolute lifetime rejected a session created 13 hours earlier even with a future rolling expiry.
- [x] Sign-out revoked/deleted the persisted session; reuse of the prior cookie was rejected.
- [x] Authenticated access to the protected document endpoint returned the expected fail-closed 503 while F2 is pending, with no protected content.

**F1 work not yet accepted:** session identifier rotation after authentication and privilege changes; administrative/multi-instance revocation and D-014 global-denial timing; complete route/method and existing-workflow regression; final security review. The runtime test is bounded and does not imply full production readiness or F1 closure.

**Disposition:** F1 remains IN PROGRESS. Do not proceed to F2 until remaining F1 acceptance is completed. Keep protected data routes fail-closed. The PostgreSQL runtime/schema versus SQLite migration-history inconsistency remains a deferred open P0 risk; this disposable schema push is not migration-history validation. No shared/production database, customer data, provider connection, secret or deployment was touched.


---

## 14. Session rotation and cross-instance revocation evidence — 2026-12-06

**Source implementation:** `feature/p1-f1-core-identity-session`  
**Validated source commit:** `6bec4a6d4dd939224a132b46a2400d2da9cf84ed`  
**CI run:** [#35 — two-instance session revocation acceptance](https://github.com/Pedurabo/ContractLens/actions/runs/47672792286) — SUCCESS.

### 14.1 Authentication session-identifier rotation

CI run [#33](https://github.com/Pedurabo/ContractLens/actions/runs/47672425598) passed the runtime assertions that:
- A successful sign-in while presenting an existing browser session issues a different session identifier.
- The previously presented identifier no longer authenticates after the sign-in completes.
- A sign-in from a separate client does not revoke the first client's active session.

This closes the ordinary sign-in rotation acceptance case. It does not yet prove rotation after a privilege change; the F2 membership/role mutation path does not exist in F1 and must integrate an approved session-rotation/re-authentication operation when implemented.

### 14.2 Session-level multi-instance revocation

Run #35 passed a bounded two-instance test against the same disposable PostgreSQL 17 database:
- Two separately started Next.js production application processes used the same CI-only auth configuration and disposable database.
- Instance B authenticated a session created through instance A.
- Instance A completed sign-out for that session.
- The next protected request to instance B returned HTTP 401.
- The measured denial occurred **8 ms after the successful sign-out response**, well within the 30-second D-014 session-level target.

The test demonstrates shared-database session revocation across two application processes with cookie caching disabled. It is a session-level primitive test only. It does not prove multi-region/cache-node invalidation, the maximum five-second authorization-cache lifetime, active stream/download revalidation, administrative revocation workflows, or the complete D-014 cross-resource acceptance. Those remain F1/F2/F5 integration and release-acceptance obligations as applicable.

### 14.3 Run #35 full CI result

The complete workflow passed dependency/lockfile resolution, clean install, Prisma Client generation, disposable PostgreSQL schema provisioning, session-policy tests, Next.js type generation, TypeScript, F1-owned ESLint, production build, and the two-instance runtime acceptance. The disposable database service was removed after the job.

### 14.4 Updated F1 disposition

**Completed evidence:** ordinary sign-in session rotation and same-browser old-identifier rejection; independent-device session preservation; session-level cross-instance revocation with 8 ms observed denial after commit; prior sign-up/sign-in, cookie, expiry, sign-out and protected-route denial evidence.

**Still open before F1 closure:**
1. Integrate and test session rotation/re-authentication after privilege changes when the F2 privilege mutation boundary is introduced. Do not invent a role-management endpoint in F1.
2. Complete the protected-route HTTP method matrix, including document upload (POST) and document deletion (DELETE), and verify each method independently authenticates before any protected side effect.
3. Complete existing-workflow compatibility regression to the extent possible while all protected data remains deliberately blocked pending F2; do not weaken the fail-closed gate to make tests pass.
4. Complete the final F1 security and acceptance review.

**Cross-milestone D-014 remains open:** the two-instance test is not a substitute for five-second authorization-cache and active stream/download revalidation or complete cross-resource/cache-node/region acceptance under F1/F2/F5.

**Disposition:** F1 remains IN PROGRESS. F2 remains blocked until F1 exit criteria are satisfied. Protected data routes continue returning the deliberate fail-closed 503 for authenticated callers until F2 resource authorization is implemented. No migration was generated or applied; no shared/production database, customer data, provider connection, deployment, or real secret was used. The PostgreSQL runtime/schema versus SQLite migration-history inconsistency remains unresolved and deferred to its separate CI/CD validation workstream.

## 15. Protected-route method and no-side-effect acceptance — 2026-12-06

**Source implementation:** `feature/p1-f1-core-identity-session`  
**Validated source commit:** `06b5106b56dee9431b234237ce661609e9c228a8`  
**CI run:** [#36 — upload and delete route-method acceptance](https://github.com/Pedurabo/ContractLens/actions/runs/47673042309) — SUCCESS.

Run #36 passed the complete F1 workflow: exact dependency installation, Prisma Client generation, disposable PostgreSQL 17 schema provisioning, session-policy tests, Next.js type generation, TypeScript, F1-owned ESLint, production build, and runtime acceptance across two independent application processes.

### 15.1 Added method-level checks

- [x] Unauthenticated `POST /api/documents` returns HTTP 401.
- [x] Unauthenticated `DELETE /api/documents/{id}` returns HTTP 401.
- [x] Authenticated `POST /api/documents` remains deliberately fail-closed with HTTP 503 while F2 resource authorization is absent.
- [x] Authenticated `DELETE /api/documents/{id}` remains deliberately fail-closed with HTTP 503 while F2 resource authorization is absent.
- [x] A synthetic document fixture confirms the blocked upload creates no document row and the blocked delete does not delete the fixture.
- [x] The fixture is removed by test cleanup; all data is synthetic and confined to the disposable CI database.

These assertions extend the existing unauthenticated route-file coverage and preserve the F1/F2 boundary. They do not claim that authenticated document workflows are operational: data access intentionally remains blocked pending F2.

### 15.2 Updated disposition

The upload and delete HTTP-method/no-side-effect acceptance item is complete. Remaining F1 work is privilege-change rotation/re-authentication integration at the future F2 privilege-mutation boundary, existing-workflow compatibility regression within the fail-closed boundary, and final F1 security/acceptance review. Full D-014 stream/download, authorization-cache and cross-region acceptance remains a cross-milestone obligation.

**Disposition:** F1 remains IN PROGRESS; F2 remains blocked. The PostgreSQL runtime/schema versus SQLite migration-history inconsistency remains unresolved and deferred. No migration was generated or applied; no shared/production database, customer data, provider connection, secret or deployment was touched.

## 16. Authenticated protected-workflow fail-closed regression — 2026-12-06

**Source implementation:** `feature/p1-f1-core-identity-session`  
**Validated source commit:** `dcca92b6b7e9d1015fa1ae52bc35a92a2d1374aa`  
**CI run:** [#37 — authenticated protected-workflow fail-closed regression](https://github.com/Pedurabo/ContractLens/actions/runs/47673475509) — SUCCESS.

The complete F1 validation workflow passed, including dependency installation, Prisma Client generation, disposable PostgreSQL 17 schema provisioning, session-policy tests, Next.js type generation, TypeScript, F1-owned ESLint, production build, and runtime acceptance across two independent application processes.

### 16.1 Authenticated protected workflow matrix

With a valid authenticated session, the runtime suite exercised:
- [x] `GET /api/documents/{id}`
- [x] `GET /api/documents/{id}/chats`
- [x] `POST /api/chat`
- [x] `POST /api/chat/multi`
- [x] `POST /api/chat/stop`
- [x] `POST /api/compare`
- [x] `POST /api/research`

Each request returned HTTP 503 with `Cache-Control: no-store` and the resource-authorization-unavailable response. Before and after the matrix, the test compared row counts for `Document`, `Chat`, `Message` and `Citation`; no protected database records were created or mutated. Combined with Run #36, the upload and delete methods also have unauthenticated 401 and authenticated fail-closed/no-side-effect coverage.

This is a bounded API-boundary regression under the intentionally closed F1/F2 authorization boundary. It is not an end-to-end functional regression of authenticated document/chat/compare/research workflows: those workflows cannot execute until F2 authorization is implemented. It also does not establish absence of every possible external side effect beyond the tested database tables.

### 16.2 Updated F1 disposition

**Completed:** unauthenticated method-level denial for document upload and deletion; authenticated fail-closed checks for document list/detail, document chats, upload, delete, chat, multi-chat, stop, compare and research; synthetic database no-side-effect checks for the covered requests; previous sign-up/sign-in/session expiry/rotation/sign-out and two-instance session revocation tests.

**Still open:** privilege-change session rotation/re-authentication integration at the future F2 privilege-mutation boundary; final F1 security and acceptance review; cross-milestone D-014 authorization-cache, in-flight stream/download and broader cache-node/region acceptance. Full authenticated workflow functionality remains deferred until F2 rather than being treated as passed.

**Disposition:** F1 remains IN PROGRESS; F2 remains blocked. The PostgreSQL runtime/schema versus SQLite migration-history inconsistency remains unresolved and deferred. No migration was generated or applied; no shared/production database, customer data, provider connection, secret or deployment was touched.


## 17. Session-introspection absolute-expiry consistency — Run #39 — 2026-12-06

**Source implementation commits:**
- `d226c43ebd8796ffe87e4951a161aab8989a8ccd` — enforce the application absolute-lifetime policy in `GET /api/auth/get-session`.
- `dbc45b040712d7b2fbedaa4acc0d1978bf8b5eda` — add runtime regression coverage.

**CI evidence:** [Run #39 — session-introspection absolute-expiry acceptance](https://github.com/Pedurabo/ContractLens/actions/runs/47673897555) — SUCCESS; job `146159148200`; complete workflow finished in 1m 23s.

The runtime smoke test advances a session beyond the approved 12-hour absolute lifetime while its rolling expiry remains in the future. The protected API already rejects this session; the test now additionally calls `GET /api/auth/get-session` and verifies HTTP 200 with JSON `null`. The handler bypasses cookie-cache ambiguity for this introspection check and returns a no-store null session when the application policy rejects the session. This closes the inconsistency where browser-facing `useSession()` introspection could otherwise report a session as active after protected APIs had begun rejecting it.

- [x] Absolute expiry is consistently enforced by protected API session resolution and Better Auth session introspection.
- [x] Runtime regression verifies the expired session is represented as `null` to the browser session client.
- [x] Complete CI workflow passed: dependency installation, Prisma generation, disposable PostgreSQL 17 provisioning, session-policy tests, Next.js type generation, TypeScript, F1-owned lint, production build and two-instance runtime acceptance.
- [x] Disposable PostgreSQL service and CI network were stopped/removed at job completion.

**Scope limits:** this check does not delete the expired persisted session row; it establishes rejection/consistent introspection. It does not close privilege-change rotation at the future F2 mutation boundary, administrative revocation workflows, full D-014 cache/stream/download/multi-region obligations, or authenticated functional document workflows. The CI runner emitted a Node.js 20 deprecation warning for GitHub actions; the job still succeeded and the warning did not fail validation.

**Updated disposition:** the session-introspection absolute-expiry regression is COMPLETE / PASS. P1-F1 remains IN PROGRESS pending final security/acceptance review and the specifically deferred integration items; P1-F2 remains blocked. Protected data routes remain fail-closed with HTTP 503 for authenticated callers until F2 resource authorization exists. No migration was generated/applied; no shared/production database, customer data, provider account, secret or deployment was touched. The PostgreSQL runtime/schema versus SQLite migration-history inconsistency remains unresolved and deferred to isolated CI/CD validation before migration or production rollout.

## 18. Origin protection, registration/sign-in enumeration and consolidated F1 CI acceptance — Run #46 — 2026-12-06

**Validated source commit:** `395e0b20d13ecb86c574e8981fbf512db06181e2` (includes test correction `7ee1a1ff40ff8f8fbd1f51f52afef69ad7b9c50c)).  
**CI evidence:** [Run #46 — F1 authentication security acceptance](https://github.com/Pedurabo/ContractLens/actions/runs/47675704546) — SUCCESS; job `146164961413`; completed in 1m 37s.

The complete workflow passed dependency installation, Prisma Client generation, disposable PostgreSQL 17 schema provisioning (no migrations), session-policy tests, Next.js route/layout type generation, TypeScript, F1-owned ESLint, production build, and isolated Better Auth runtime/protected-route acceptance across two application instances.

### 18.1 Newly verified security regressions

- [x] Untrusted-Origin sign-up is rejected without creating an account.
- [x] Sign-up creates an active ContractLens principal without automatically issuing a session.
- [x] Duplicate-email sign-up follows the non-enumerating public response path.
- [x] Unknown-email and incorrect-password sign-in return the same public error.
- [x] Untrusted-Origin sign-in is rejected without creating a session.
- [x] Untrusted-Origin sign-out is rejected while preserving the active session.
- [x] Existing browser session rotation, previous-session rejection, and independent-device session preservation continue to pass.
- [x] Existing two-instance shared-session resolution and revocation checks continue to pass.
- [x] Previously accepted unauthenticated denial, authenticated fail-closed protected-route matrix, and no-side-effect assertions continue to pass.

The earlier Run #44 attempt reached the untrusted-origin sign-in assertion after consuming Better Auth's configured sign-in rate-limit allowance in preceding credential-enumeration checks. Run #46 includes an 11-second wait in the test sequence so the configured test window expires before the origin assertion. This is a test-order/timing correction only: production rate limits and authentication configuration were not weakened.

### 18.2 Evidence boundaries and disposition

This run establishes the specific Origin rejection and account-enumeration behaviors listed above. It is not a claim that every mutation endpoint or every CSRF scenario has been exhaustively tested. It also does not close privilege-change session rotation/re-authentication at the future F2 role/membership mutation boundary, administrative revocation workflows, D-014 authorization-cache lifetime/invalidation, in-flight stream/download revalidation, or broader cache-node/region acceptance.

The authenticated protected data routes continue to return deliberate fail-closed HTTP 503 until F2 resource authorization is implemented. Runtime acceptance is not functional authenticated document/chat/compare/research workflow acceptance.

The CI PostgreSQL 17 service was disposable and removed at job completion. Schema provisioning used `prisma db push` against that isolated database; no repository migration was generated or applied and migration-history consistency was not validated by this run. The PostgreSQL runtime/schema versus SQLite migration-history inconsistency remains unresolved and deferred to isolated CI/CD validation before migrations or production rollout. No shared/production database, customer data, provider account, real secret or deployment was used.

**Disposition:** the Run #46 origin-protection/account-enumeration regression set is COMPLETE / PASS. P1-F1 remains IN PROGRESS pending final security/acceptance review and the remaining explicitly deferred integrations. P1-F2 remains blocked.
 
## 19. Final bounded F1 security and acceptance review — 2026-12-06

**Reviewed source head:** `395e0b20d13ecb86c574e8981fbf512db06181e2` on `feature/p1-f1-core-identity-session`.  
**CI evidence:** [Run #46](https://github.com/Pedurabo/ContractLens/actions/runs/47675704546) — SUCCESS; job `146164961413`; 1m 37s.  
**Review type:** bounded source/configuration, test-matrix and CI-evidence reconciliation. This is not an independent penetration test, formal security certification, or production acceptance.

### 19.1 Criteria with sufficient evidence

- [x] Server-only Better Auth configuration uses the Prisma adapter and server-only module boundary.
- [x] Internal ContractLens principal is created and resolved from the validated Better Auth user/session; inactive or missing principal fails closed.
- [x] One-hour inactivity expiry and separate 12-hour absolute lifetime are enforced by protected-route resolution and session introspection.
- [x] Production cookie attributes (HttpOnly, Secure, SameSite=Lax) are checked in runtime acceptance; cookie session cache is disabled.
- [x] Unauthenticated requests to all eight existing protected route families/methods tested return 401/no-store.
- [x] Each protected handler independently calls the server-side principal resolver and fail-closed resource gate before parsing request bodies or performing protected data/model work.
- [x] Authenticated protected-route matrix returns no-store 503 while F2 is absent; synthetic DB assertions show no mutation in the tested tables and upload/delete fixture checks show no side effects.
- [x] Sign-up does not auto-issue a session; duplicate registration and unknown-account versus wrong-password public responses follow the tested non-enumerating paths.
- [x] Untrusted-Origin sign-up, sign-in and sign-out cases pass; rejected operations do not create accounts/sessions or revoke the active session in the tested scenarios.
- [x] Ordinary same-browser sign-in rotates the session identifier and rejects the old identifier; separate-device sign-in preserves the other device's session.
- [x] Sign-out revokes the persisted session; a second application instance rejects the revoked session on its next protected request. The observed denial in Run #35 was 8 ms; Run #46 continued to pass the two-instance suite.
- [x] Exact pinned dependencies, Prisma generation, disposable PostgreSQL 17 schema provisioning, session-policy tests, Next.js type generation, TypeScript, F1-owned lint and production build pass in CI.

### 19.2 Open or only partially evidenced F1 criteria

| Criterion | Review result | Required disposition |
|---|---|---|
| Session rotation after privilege changes (F1-SESSION-04) | **OPEN** — no F2 membership/role mutation boundary exists yet; only ordinary sign-in rotation is tested. | Implement and test rotation/re-authentication atomically at the future F2 privilege mutation boundary before that boundary can change privileges. |
| Administrative/user-triggered and all-session security-event revocation (F1-SESSION-06/07) | **PARTIAL / OPEN** — current runtime evidence covers user sign-out and cross-instance denial, not admin revocation or account-security all-session revocation. | Define authorized revocation operation and test single/all-session revocation; preserve F3 audit ownership. |
| Browser refresh, multiple tabs and concurrent session requests (F1-SESSION-08) | **NOT EVIDENCED**. | Add bounded concurrency and browser-session consistency tests. |
| Expiry/revocation during active streams or downloads (F1-SESSION-09) | **NOT EVIDENCED**. | Implement and test periodic revalidation/termination with the F2/F5 resource authorization boundary. |
| Minimal session/profile DTO and sensitive-field non-disclosure (F1-DAL-02/03) | **PARTIAL** — server-only module and successful build provide boundary evidence, but no explicit DTO/token/password-hash/provider-secret serialization regression is recorded. | Add explicit response-shape and sensitive-field exclusion tests before claiming DTO acceptance. |
| Protected data-access boundary without a principal (F1-DAL-01) | **PARTIAL** — route-level denial is evidenced; there is no separately tested reusable protected DAL API in the reviewed implementation. | Confirm whether F1 requires a shared DAL abstraction; if so, implement and test it, otherwise record an approved scope clarification. |
| Existing workflow compatibility (F1-REG-01–10) | **NOT ACCEPTED / DEFERRED BY GATE** — authenticated document/chat/compare/research workflows deliberately return 503 until F2. The current tests prove fail-closed safety, not functional compatibility. | Keep the gate closed. Obtain explicit milestone-owner approval to move functional workflow regression to the first F2 integration gate, then test with authorized synthetic fixtures. |
| Email verification/account bootstrap decision | **OPEN DESIGN DECISION** — the plan required an explicit verification decision; current implementation permits sign-up and creates an ACTIVE principal while the schema default leaves `emailVerified=false`. No verification delivery/required-verification flow is implemented or accepted in this evidence set. | Resolve and document the product/security policy before enabling real user onboarding; do not infer verification policy from framework defaults. |
| Federated identity-linking cases (F1-LINK-01–05) | **NOT APPLICABLE TO CURRENT PASSWORD-ONLY FLOW / FUTURE F4** — no federated provider flow is enabled; verified issuer+subject linking remains a future requirement and email-based auto-linking must remain prohibited. | Preserve the explicit F4 gate and add link tests when federation is separately approved. |
| High-severity security finding disposition | **NOT ESTABLISHED** — the F1 workflow is not a comprehensive dependency/SAST/DAST/penetration-testing programme. | Do not claim that no high-severity finding exists solely from this CI workflow; complete the approved security review/scanning scope and record findings/risk acceptance. |

### 19.3 Cross-milestone obligations and evidence boundaries

- The two-instance sign-out test demonstrates session-level denial on the next protected request within the 30-second bound. It does not prove authorization-cache lifetime/invalidation, in-flight stream/download revalidation every five seconds, administrative revocation, or all cache-node/region behaviour.
- D-014's full five-second authorization-cache and stream/download requirements and broader global-denial acceptance remain F1/F2/F5 integration and release obligations.
- The current F2 resource-authorization gate must remain fail-closed. No F1 acceptance decision permits removing or bypassing it.
- Run #46's 11-second delay is test sequencing only; production rate limits were not weakened.
- CI used only disposable PostgreSQL 17 and schema synchronization via `prisma db push`; it did not validate migration history. The PostgreSQL runtime/schema versus SQLite migration-history inconsistency remains unresolved/deferred.
- PR #1 remains a draft with no submitted reviews recorded at the time of this review. Do not merge or mark ready on the strength of CI alone.

### 19.4 Final F1 disposition

**P1-F1 is NOT ACCEPTED / remains IN PROGRESS.** The core authentication/session foundation and the tested fail-closed security boundary have strong passing evidence, but the open criteria in Section 19.2 prevent a defensible F1 exit decision. In particular, privilege-change rotation, administrative/all-session revocation, session concurrency/active-stream handling, DTO disclosure tests, the email-verification policy, and an approved disposition for functional workflow regression remain unresolved or unevidenced.

**P1-F2 remains BLOCKED.** Do not begin tenant/resource authorization implementation until the F1 exit criteria are closed or the product owner explicitly approves a documented scope/dependency change. Keep all authenticated protected data routes at the deliberate no-store HTTP 503 gate. No migration, shared/production database, customer data, provider account, real secret or deployment was used or authorized by this review.
 
## 20. Email verification policy decision — 2026-12-06

**Decision adopted:** ContractLens requires verification of an email address before the account can authenticate into application functionality or become an active application principal. An unverified registration must not receive a usable authenticated application session and must not pass the protected-resource boundary.

**Current state:** This policy is approved as the intended product/security rule, but is NOT YET IMPLEMENTED. Current sign-up creates a ContractLens principal with status `ACTIVE` while Better Auth's `emailVerified` is false. This is a known mismatch to be corrected before real user onboarding is enabled.

**Implementation dependency:** The repository currently has no established email-delivery integration. Better Auth's `emailAndPassword.requireEmailVerification` requires a functioning `emailVerification.sendVerificationEmail` callback; sign-up/sign-in delivery behaviour must be explicitly configured and tested. Do not enable the sign-in requirement without a functioning delivery path, because that would block legitimate users without giving them a verification route. Provider selection, credentials, sender/domain configuration, delivery environment and operational ownership require separate explicit approval. Do not introduce provider accounts, secrets or deployment configuration as part of this documentation decision.

**Required implementation acceptance:**
- [ ] Choose and approve an email-delivery provider and operational ownership.
- [ ] Implement verification email delivery using the Better Auth-generated URL/token; never log or expose raw tokens.
- [ ] Enable required email verification for password sign-in and send on sign-up; define safe resend behaviour and rate limits.
- [ ] Keep registration non-enumerating and avoid auto-sign-in before verification.
- [ ] Ensure unverified users cannot receive an authenticated session, resolve an active ContractLens principal, or access protected routes.
- [ ] Decide whether principal status is `PENDING_VERIFICATION` until successful verification; if so, activate it only after Better Auth has committed `emailVerified=true`, with idempotent and failure-safe handling.
- [ ] Verify the successful email-verification callback transitions the principal safely and does not create a session unless the approved policy explicitly allows it.
- [ ] Test valid, expired, reused, malformed and cross-account verification tokens; rejected Origin; resend throttling; duplicate registration; and post-verification sign-in.
- [ ] Add user-facing pending-verification and resend states without disclosing whether an address belongs to an existing account.
- [ ] Keep the protected data routes fail-closed with HTTP 503 pending F2, independently of email verification.

**Gate:** This decision resolves the product policy only. It does not close F1 implementation acceptance, authorize a provider, authorize secrets/deployment changes, or unblock F2. P1-F1 remains NOT ACCEPTED / IN PROGRESS.


### Run #51 — pending email-verification enforcement — 2026-12-06

- Workflow: https://github.com/Pedurabo/ContractLens/actions/runs/47676755086
- Job ID: 146168232255; run #51 completed successfully in approximately 1m 30s.
- Passed dependency install, Prisma Client generation, disposable PostgreSQL 17 schema provisioning, session-policy tests, Next.js type generation, TypeScript, F1-owned ESLint, production build, and isolated Better Auth runtime/protected-route acceptance across two app instances.
- New implementation creates unverified principals as `PENDING_EMAIL_VERIFICATION`; the principal resolver independently requires Better Auth `emailVerified=true` and principal `ACTIVE`.
- Runtime test confirms an unverified identity is denied protected application API access (401) before the isolated test fixture simulates successful verification for subsequent session tests.
- Registration UI explicitly tells users the account is pending and verification delivery is not yet enabled.
- This run validates the pending-principal and application-access gate. The test fixture directly updates the disposable CI database to simulate verified state; it does **not** validate a real verification email, token delivery, token lifecycle, or Better Auth's required-verification sign-in enforcement.
- Disposable PostgreSQL service and network were stopped and removed. No migrations were generated/applied; no shared/production DB was used.

**Disposition:** Email-verification policy implementation has advanced and the previously documented ACTIVE-on-unverified mismatch is corrected in the tested branch. Actual email delivery, resend controls, verification-token lifecycle and end-to-end post-verification flow remain open. Do not enable required-verification sign-in until delivery is functional. F1 remains IN PROGRESS / NOT ACCEPTED; F2 remains BLOCKED.



## 21. F1 acceptance reconciliation after Runs #78–#87 — 2026-12-06

**Application source branch:** `feature/p1-f1-core-identity-session`  
**Latest validated source commit:** `316f1f3f02002409c6510e32d9a5cec536e6fb2a`  
**Latest CI:** [Run #87](https://github.com/Pedurabo/ContractLens/actions/runs/47680516766) — SUCCESS; job `146180233803`; 2m 5s.

### 21.1 Previously open criteria now supported by passing evidence

- [x] **Email verification and principal activation:** Runs #78 and #80 validate the Better Auth verification callback through a local Resend-compatible mock, pending-to-active principal transition, post-verification sign-in, resend throttling, expiry, replay/reuse and tampering rejection, token hashing/storage, and absence of raw tokens/full verification URLs from application logs. This is mock-boundary acceptance only; no real Resend account, sender-domain verification, API credential or live delivery was configured.
- [x] **Concurrent multi-tab/session consistency:** Run #81 validates eight concurrent session-introspection requests across two application instances, then concurrent protected-route denial and null session introspection after sign-out; the persisted session is removed.
- [x] **Minimal browser session DTO:** Run #85 validates exact top-level/session/user key allowlists on both instances and excludes bearer tokens and device/network metadata. This closes the prior DTO-disclosure evidence gap for the tested session endpoint.
- [x] **Self-service all-session revocation:** Run #87 validates two sign-ins for one user, revoke-all, deletion of all that user's persisted sessions, rejection on both app instances, null session introspection, protected-route 401 responses, and clearing of the initiating browser cookie. Runtime output explicitly reports: `PASS self-service revoke-all invalidates every device across both app instances and clears the initiating cookie`.

### 21.2 D-014 cache and in-flight operation review

- The Better Auth cookie cache is explicitly disabled. Server-side principal resolution calls Better Auth session lookup with `disableCookieCache: true` and then reads the ContractLens principal from PostgreSQL. No application-level positive authorization-decision cache is implemented in the current F1 source. Therefore F1 currently has no positive authorization cache lifetime to exceed the five-second D-014 ceiling; this is a source/configuration finding, not proof of future F2 cache invalidation.
- Session-level revocation has passing two-process evidence: Run #35 observed denial 8 ms after sign-out; Run #81 validated concurrent multi-tab denial after sign-out; Run #87 validates self-service revoke-all across both instances. These results use two application processes sharing one disposable PostgreSQL database. They do not prove all cache-node, regional, or distributed deployment topologies.
- Protected chat, multi-chat and research handlers authenticate and encounter the F2 resource-authorization gate before request-body processing, model calls or stream creation. Authenticated requests remain no-store HTTP 503. The current API tree contains no separate document-download Route Handler; document detail remains behind the same gate.
- Consequently, no protected stream or download can currently be initiated through the covered API routes, and there is no legitimate active stream/download on which to test mid-flight expiry or revocation. The existing tests establish the closed boundary, not five-second revalidation of an active stream/download.
- **Still open / integration dependency:** implement periodic session and resource-authorization revalidation and termination for any future streaming/download response, then test expiry and revocation at intervals no greater than five seconds. This must be integrated with the F2 resource/tenant authorization boundary and F5 release topology. Preserve the current 503 gate until that boundary exists.
- **Still open / integration dependency:** verify global denial within 30 seconds across the actual supported cache-node/region topology. The two-instance shared-database test is necessary evidence but is not multi-region acceptance.

### 21.3 Remaining F1 exit items and explicit boundaries

1. **Privilege-change session rotation/re-authentication:** deferred to the F2 membership/role mutation boundary. No role-mutation endpoint is to be invented in F1; F2 must rotate/re-authenticate atomically before privilege changes take effect.
2. **Administrator revocation of another user's sessions:** deferred until F2 defines authoritative roles, membership and the administrator authorization boundary. F1 self-service revoke-all is accepted; do not expose cross-user revocation without that boundary.
3. **Live Resend delivery:** code integration is tested against a local mock. Real delivery remains an operational prerequisite requiring the product owner's Resend account, verified ContractLens sender domain, API credential and environment setup. No credential, account or deployment setting was created by this work.
4. **Functional authenticated workflow compatibility:** document/chat/compare/research operations remain deliberately blocked by HTTP 503. Current evidence is fail-closed/no-side-effect boundary regression, not functional authenticated workflow acceptance. Keep this gate closed; functional regression belongs at the approved F2 integration gate.
5. **Security assurance:** the F1 CI workflow is not a comprehensive SAST, DAST or penetration test. A security finding inventory and disposition is still required before a broad security/release claim.
6. **Database compatibility:** PostgreSQL runtime/schema versus SQLite migration-history inconsistency remains a separate deferred P0/CI-CD risk. No migration was generated or applied.

**Updated disposition:** Core F1 authentication/session, verification-token mock lifecycle, concurrent multi-tab consistency, minimal session DTO, self-service revoke-all and protected-route fail-closed checks have passing evidence. P1-F1 remains **IN PROGRESS / NOT ACCEPTED** pending the integration/security items above. P1-F2 remains **BLOCKED**. Do not remove the 503 gate, merge or mark PR #1 ready, configure real Resend credentials, run migrations, use shared/production data, or deploy without separate authorization.


## 22. Run #88 cache-header acceptance and bounded security review — 2026-12-06

**Latest completed validation:** [Run #88](https://github.com/Pedurabo/ContractLens/actions/runs/47681081011) — SUCCESS; job `146182020861`; 1m 51s; source commit `4f15c2e6bd5bc969a92219e008205d79c2a87fcf`.

### 22.1 No-store response acceptance

- [x] Runtime test asserts `Cache-Control: no-store` on primary-instance session introspection after sign-in.
- [x] Runtime test asserts `Cache-Control: no-store` on secondary-instance session introspection.
- [x] Runtime test asserts `Cache-Control: no-store` on session introspection after session rotation.
- [x] Complete two-instance runtime authentication/session suite passed; output ends `F1 runtime authentication/session acceptance: PASS`.
- [x] Existing expiry, verification, cross-instance revocation, revoke-all and fail-closed protected-route regressions also passed in the same run.

This verifies the tested session-introspection response headers. It does not prove CDN, browser, proxy, or every future response path is correctly configured in a deployed topology; F5 must validate the actual deployment/cache topology.

### 22.2 Bounded source and CI security review

- Current F1 workflow declares only `contents: read` permission, uses a disposable PostgreSQL 17 service, synthetic CI-only auth/Resend/Gemini values, no migrations, and runs the runtime test against two local application instances.
- Current auth source disables Better Auth cookie cache; session resolution explicitly sets `disableCookieCache: true`, checks the 12-hour/one-hour session policy, checks persisted email verification and ACTIVE principal status, and does not introduce a positive application authorization-decision cache.
- The browser session projection explicitly allowlists session and user fields. Runtime tests assert the DTO allowlist and no-store headers.
- The sign-in handler rotates the presented browser session by deleting its prior persisted session after successful sign-in; other device sessions remain independent. Self-service revoke-all has separate two-instance acceptance.
- Protected data handlers retain the F2 fail-closed gate. No stream/download is created before resource authorization; do not weaken this gate to manufacture an F1 stream test.
- No comprehensive SAST, DAST, penetration test, dependency-advisory inventory or deployed multi-region/cache-node test is established by Runs #85–#88. GitHub security-alert endpoints were not available through the current inspection interface; their state is **UNKNOWN**, not zero.
- Run #88 surfaced non-blocking warnings: Node.js 20 action-runtime deprecation notice for the pinned v4 GitHub actions (runner forced Node 24); Node dependency deprecations (`punycode`, legacy `url.parse()`); Node module-type warning for `lib/auth/session-policy.js`; and one unused `router` variable in the F1-owned home page.
- The unused `router` import/declaration was removed in source commit `9ad42e62316d8b0495c782eee3d0d19daca415df`. Run #89 was triggered to validate this minimal cleanup and remains the current pending run at the time of this update. The remaining runtime/dependency/action warnings are tracked, not silently suppressed.

### 22.3 Security assurance disposition

1. **Accepted with CI evidence:** authentication/session boundary, email-verification mock lifecycle, session DTO allowlist, no-store session introspection, session expiry, session rotation, sign-out, multi-tab/cross-instance revocation, self-service revoke-all, and fail-closed protected routes.
2. **Not established:** full SAST/DAST/penetration-test coverage; current dependency advisory inventory; GitHub Dependabot/code-scanning/secret-scanning alert inventory; live Resend delivery; multi-region/cache-node revocation propagation; active stream/download revalidation; functional authenticated F2 workflows.
3. **Must remain open:** privilege-change rotation and administrator revocation until F2 supplies authoritative membership/role and administrative authorization boundaries; active stream/download tests until protected operations exist; PostgreSQL/SQLite migration-history reconciliation before any migration/release path.
4. **No negative inference:** lack of alert visibility through the available GitHub inspection interface is not evidence that no alerts exist.

**Disposition:** P1-F1 remains IN PROGRESS / NOT ACCEPTED; P1-F2 remains BLOCKED. No production deployment, live provider setup, migrations, shared/production database use, PR merge or PR-ready transition is authorized by this review.


### Run #89 follow-up — lint-warning source correction

Run #89 failed type-check because an attempted cleanup removed `router` from `app/page.tsx`, where it is still used by three navigation paths. The failure was a test-detected regression; the runtime stage did not run. The router import/declaration was restored in commit `8be4bad45e2e337714b3e79e0baaeff3097e6f78`.

Inspection of the Run #88 lint output identified the actual unused variable at `app/sign-up/page.tsx`, not `app/page.tsx`. The unused sign-up router import/declaration was removed in commit `6ea1c7f6047f7a637716621c0f07e6b497a9ba35`. Run #90 was cancelled by the subsequent push; Run #91 is the active validation for the corrected source. Do not mark the lint warning resolved until Run #91 passes the F1-owned lint stage.


## 23. P1-F1 Run #91 corrected-source validation — 2026-12-06

[Run #91](https://github.com/Pedurabo/ContractLens/actions/runs/47681589944) — SUCCESS; job `146183666265`; 1m 56s; validated source head `6ea1c7f6047f7a637716621c0f07e6b497a9ba35`.

- [x] Exact locked dependency installation and Prisma Client generation.
- [x] Disposable PostgreSQL 17 schema provisioning; no migrations; service/network removed after the job.
- [x] Session policy tests: 13 passed, 0 failed.
- [x] Next.js type generation and TypeScript type-check.
- [x] F1-owned lint passed; the unused `router` warning from `app/sign-up/page.tsx` is no longer present in the run log.
- [x] Production build.
- [x] Two-instance Better Auth runtime and protected-route acceptance, including verification lifecycle, expiry, cross-instance/session revocation, revoke-all, no-store and fail-closed/no-side-effect cases.

The earlier Run #89 type-check regression is corrected: `app/page.tsx` retains its required router; only the genuinely unused sign-up router was removed. Run #91 is the validation evidence for both source corrections. The remaining Node/dependency/module deprecation warnings and GitHub Actions Node 20 runtime deprecation warning are non-blocking and remain tracked; no broad dependency or action upgrade is included in this change.

**Disposition unchanged:** P1-F1 remains IN PROGRESS / NOT ACCEPTED; P1-F2 remains BLOCKED. This run closes the corrected-source CI validation only. Dependency advisory and GitHub security-alert inventories, comprehensive SAST/DAST/security-finding disposition, live Resend delivery, deferred F2 authorization-boundary integrations, D-014 stream/download and topology acceptance, and the separate PostgreSQL/SQLite migration-history risk remain open. Keep the 503 gate and draft PR #1 unchanged; no merge, provider setup, migration, shared/production data use or deployment is authorized.


## 24. Final P1-F1 disposition — CI run #103 — 2026-12-07

**Status: COMPLETE within the defined P1-F1 scope.** This dated disposition supersedes the earlier historical "IN PROGRESS / NOT ACCEPTED" dispositions in Sections 19, 21 and 23. Those records remain unchanged as an audit trail of intermediate reviews and are not the current milestone status.

**Validated application source:** `a7373b0fdec7c0238875ecfe4e3221987b020a2f` on `feature/p1-f1-core-identity-session`.

**Evidence:**
- GitHub Actions [run #103](https://github.com/Pedurabo/ContractLens/actions/runs/47699620857) completed successfully.
- The workflow passed exact dependency installation/lockfile reconciliation, Prisma Client generation, disposable CI PostgreSQL schema provisioning, authentication tests, Next.js type generation, TypeScript, F1-scoped ESLint, production build, and isolated Better Auth runtime/protected-route acceptance across two application instances.
- The local authentication suite passed **13/13** tests.
- PR #1 remains OPEN and DRAFT, not merged and not approved for deployment.

**Accepted F1 scope:** verified-email gating; Better Auth/Prisma identity integration; verification-token lifecycle and delivery integration; session expiry and rotation; sign-out and self-service revoke-all; cross-instance session revocation; minimal browser-facing session data; and authentication at protected API entry points.

**Explicit F1/F2 boundary:** F1 authenticates the principal but does not establish tenant/workspace membership, role/permission evaluation, resource ownership, object-level authorization, or external ShareGrant access. The shared `resourceAuthorizationGate()` in `lib/auth/session.ts` deliberately returns HTTP 503 with `Cache-Control: no-store`; protected application data routes remain closed for authenticated callers until F2 is implemented, regression-tested and accepted. This gate must not be weakened or removed as a standalone change.

**Deferred integration obligations:** administrator-driven revocation of another user's sessions; D-014 active stream/download revalidation and supported-topology denial evidence; live production email-provider validation; comprehensive security-assurance inventory; and the PostgreSQL runtime/schema versus SQLite migration-history inconsistency. These remain visible follow-up/release boundaries and are not silently included in F1 completion.

**Operational boundary:** no migration was generated or applied; no shared/production database, customer data, real provider credential, deployment setting or production environment was used. PR #1 remains a draft. F1 completion does not imply overall P1 completion or production readiness.
