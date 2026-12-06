# F0 evidence record — local Next.js 16.3.6 security and request guidance

**Review date:** 2026-12-06  
**Source collection time:** 2026-12-06 17:16:56 +03:00  
**Repository:** Pedurabo/ContractLens  
**Programme branch:** product/enterprise-platform-vision  
**Local application:** D:\\2026 projects\\ContractLens-Current  
**Installed framework:** Next.js 16.3.6  
**Source evidence file:** F0-NextJS-Documentation-Evidence-20261206-171656.txt  
**SHA-256:** bbde303c2cacdce3780788eb7ba2b00b2f0df60f1d5fbcfb7d5fab65e3c46df0  
**Size:** 124,988 bytes; 3,405 lines  
**Collection result:** 5 of 5 requested documents found; zero missing.

This record preserves the relevant findings and provenance from the supplied local documentation collection. It does not reproduce Next.js documentation verbatim. The complete source collection is identified by filename, timestamp, size and SHA-256 above.

## 1. Source documents reviewed

All paths are relative to node_modules/next/dist/docs/01-app/ in the local ContractLens application directory.

| Document | Local path | Result |
|---|---|---|
| Authentication | 02-guides/authentication.md | Complete file reviewed |
| Data Security | 02-guides/data-security.md | Complete file reviewed |
| Route Handlers | 01-getting-started/15-route-handlers.md | Complete file reviewed |
| Proxy guide | 01-getting-started/16-proxy.md | Complete file reviewed |
| Proxy API reference | 03-api-reference/03-file-conventions/proxy.md | Complete file reviewed |

Previously reviewed local excerpts also remain part of the evidence: asynchronous cookies(), asynchronous read-only headers(), and Server Actions as directly invocable POST entry points requiring independent authentication, authorization, input validation and constrained return values.

## 2. Authentication guide

- Separates authentication (identity verification), session management (maintaining authenticated state), and authorization (deciding access to routes/data).
- Recommends using an authentication library rather than treating bespoke authentication/session logic as trivial.
- Describes stateless cookie-backed and database-backed sessions. Session payloads should contain only minimum unique data; avoid PII and sensitive credentials.
- Cookie guidance includes HttpOnly, Secure, SameSite, expiry/max-age and path controls. Cookie operations are server-managed; the local API is asynchronous.
- Distinguishes optimistic checks from secure checks. Cookie/session-derived optimistic checks can support redirects/UI; sensitive operations require secure verification, including database session validation where appropriate.
- Recommends a server-only Data Access Layer (DAL) for session verification and authorization, plus minimal Data Transfer Objects (DTOs).
- Proxy is optional for optimistic checks and redirects, not the only line of defense. Most security checks belong close to the data source.
- Layout checks are insufficient as the sole protection: layouts may not rerender on every navigation and do not prevent nested routes, parallel slots or Server Actions from executing.
- Every Server Action and Route Handler must independently verify authentication and authorization. UI hiding does not secure these entry points.
- The guide's auth-library list is framework guidance, not a change to the approved D-026 Better Auth selection.

## 3. Data Security guide

- Presents external HTTP APIs, a dedicated DAL, and component-level data access. Recommends choosing one consistent approach; for new projects it recommends a dedicated DAL.
- A DAL should run only on the server, perform authorization checks, and return safe minimal DTOs. Secrets/environment variables should be accessed only through the DAL.
- Server Components can access server-side secrets, databases and internal APIs. Client Components must be treated with browser-equivalent security assumptions; broad database objects passed to clients can expose private fields.
- server-only prevents server-only modules being imported into client code. React taint APIs are additional protection, not a substitute for filtering/sanitizing DAL output.
- Server Actions are reachable through direct POST requests. Secure action IDs, dead-code elimination, encryption and Origin-vs-Host/X-Forwarded-Host checks do not replace application authentication, authorization or validation.
- Validate all client-controlled inputs, including form data, URL parameters, headers and search parameters. Never trust client-provided role/admin flags.
- Re-check authorization inside every Server Action; page-level checks do not carry over. Check resource-specific permission and ownership to prevent IDOR.
- Keep actions thin and move authentication, authorization and database access into server-only DAL functions where appropriate.
- Server Action return values are serialized to the client. Return only what the UI needs, not raw database records.
- Consider rate limiting expensive operations. Do not rely on encryption of closed-over variables alone to protect sensitive values.
- Mutations must not be side effects during rendering; use Server Actions rather than changing cookies, databases or caches while rendering.
- Audit focus includes DAL boundaries, Client Component props, Server Action validation/authorization/ownership/return values, user-controlled route parameters, Proxy and Route Handler boundaries.

## 4. Route Handlers guide

- App Router Route Handlers are route.ts/js files under app, using Web Request/Response APIs. They are the App Router equivalent of Pages Router API Routes; both are not needed for the same API.
- Supported methods are GET, POST, PUT, PATCH, DELETE, HEAD and OPTIONS. Unsupported methods return 405.
- Route Handlers are not cached by default. GET caching is opt-in; other methods are not cached. With Cache Components, GET prerendering depends on whether the handler accesses runtime/request-specific or nondeterministic data.
- Request properties, cookies, headers, network calls, database queries, async filesystem operations and nondeterministic operations can make a GET handler request-time rather than prerendered.
- A route and page cannot occupy the same route-segment path; each takes over HTTP verbs for that route.
- The Authentication guide says Route Handlers must be treated like public-facing API endpoints and independently verify caller access.

## 5. Proxy guide and API reference

- In Next.js 16, Middleware is renamed Proxy. It is a request-interception/network boundary that may run outside the application's main runtime. Next.js recommends using it as a last resort.
- Appropriate uses include request-based redirects, rewrites, header modification and routing. Prefer static redirect configuration for simple redirects.
- Proxy is not intended for slow data fetching and must not be used as a full session-management or authorization solution. Fetch cache/revalidation options have no effect there.
- One root-level Proxy entry point is supported; logic can be factored into imported modules. Proxy receives the request and optional NextFetchEvent.
- Proxy defaults to Node.js runtime; a runtime config option is not supported. Do not rely on shared render-module globals or in-memory state.
- Matchers must be statically analyzable constants. Matcher selection affects coverage and Proxy participates before filesystem routes.
- A matcher exclusion also skips Server Function calls associated with the excluded route. Matcher changes or moving Server Functions can silently change coverage; each Server Function must independently authenticate and authorize.
- Proxy still runs for /_next/data routes even when a negative matcher appears to exclude them, preventing protection of a page while missing its data route.
- NextFetchEvent.waitUntil(promise) extends Proxy lifetime for background work; it is not an authentication or authorization control.
- next/experimental/testing/server matcher and Proxy utilities are explicitly experimental.
- Platform support listed: Node.js server and Docker supported; static export unsupported; adapters platform-specific.
- Migration guidance recommends avoiding Middleware/Proxy unless no other option exists.

## 6. ContractLens implications

These apply the reviewed framework guidance to the already-approved P1-A Design 1.0 and D-026; they do not reopen those decisions.

1. Keep self-hosted Better Auth as the selected free authentication framework. Do not revive managed WorkOS/Auth0 selection or add paid Better Auth Infrastructure.
2. ContractLens remains authoritative for tenant, membership, workspace, role, permission, audit, recovery and resource-level authorization.
3. Every Server Action and Route Handler touching protected data independently authenticates and authorizes. Proxy, layouts, client-side controls and matcher coverage are not the security boundary.
4. Derive tenant/resource ownership from trusted server-side identity and enforce it at data access/mutation boundaries. Treat IDs, form values, URL parameters, headers and all client input as untrusted.
5. Centralize sensitive data access and authorization in server-only DAL functions; return narrow DTOs, never raw database records or secrets.
6. Proxy may be used only for justified coarse routing/redirect behavior; it is not a substitute for session verification, tenant isolation, permission enforcement or ownership checks.
7. Apply Next.js 16.3.6 asynchronous cookies()/headers() contracts. Cookie writes belong in Server Actions/Functions or Route Handlers; headers() is read-only.
8. Route Handler cache behavior must be deliberate; protected or tenant-specific request data must not become shared static output.
9. Origin/Host protections, action IDs and closure encryption are defense-in-depth, not replacements for per-action authorization, validation and output minimization.

## 7. F0 checklist reconciliation

| F0 item | Result |
|---|---|
| Local Authentication guide | REVIEWED |
| Local Data Security guide | REVIEWED |
| Local Route Handlers guide | REVIEWED |
| Local Proxy guide | REVIEWED — COMPLETE FILE |
| Local Proxy API reference | REVIEWED — COMPLETE FILE |
| Earlier cookies/headers/Server Actions excerpts | REVIEWED; findings incorporated |
| Better Auth v1.7.29 Prisma adapter packaging/import convention | RESOLVED at upstream source/documentation level in implementation-plan Section 14 |
| Exact Prisma 7.10.0 + @prisma/adapter-pg + PostgreSQL transaction commit/rollback | NOT VERIFIED |
| Independently verified isolated non-production database and credentials | NOT ESTABLISHED |
| PostgreSQL runtime/schema versus SQLite migration lock/initial SQL inconsistency | BLOCKED under frozen P0 controls |
| SCIM enablement | NOT ENABLED; gated on exact-stack transaction acceptance |
| Application implementation authorisation | NOT GRANTED |

**Current F0 disposition:** local Next.js documentation preflight is COMPLETE (5/5). Overall F0 remains PARTIALLY VERIFIED / IMPLEMENTATION BLOCKED because exact-stack Prisma/PostgreSQL transaction acceptance and an independently verified isolated non-production database are still unproven, while migration/provider reconciliation remains under the P0 freeze. Adapter packaging is resolved and is no longer an outstanding F0 item.

## 8. Scope and safety boundary

This was a read-only review of supplied local documentation and previously recorded excerpts. No application source, package manifest, lockfile, generated client, schema, migration, database, provider connection, environment variable, secret, deployment setting or production resource was changed. No tests or database operations were run. The separate Anna integration was not inspected or changed. P0 remains FROZEN. P1-A Design 1.0 remains APPROVED / CLOSED. This documentation review does not grant implementation authorisation.

## 9. Supersession

This record supersedes earlier F0 statements in the implementation plan, progress tracker and roadmap that describe the four local Next.js guides as outstanding or Proxy as only partially reviewed. Historical entries remain as an audit trail; this 2026-12-06 review is the latest controlling documentation-review status.