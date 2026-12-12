# P1-F3 W3 Multi-document Chat — Implementation Evidence

**Recorded:** 2026-12-12  
**Disposition:** IMPLEMENTED; LOCAL UNIT/REGRESSION AND POSTGRESQL SERVICE ACCEPTANCE PASSED; FORMAL ACCEPTANCE PENDING  
**Application branch:** `feature/p1-f3-workflow-integration`  
**Application source head reviewed:** `33806285779a0a297e5b2243016c89596b26e3e8`

## Scope delivered

The W3 service implementation independently authorizes the complete requested source set using metadata-only access before retrieving any document content. It rejects the request atomically if any source is inaccessible, unready, quarantined, or outside the same authorized organization/workspace. Existing chat reuse requires exact ordered source-set lineage. Content is reauthorized before retrieval; provider input is limited to authorized source chunks. Verified citations are tied to their originating chat source. Chat/source/message/citation/completion-audit persistence is performed transactionally. Denial and failure outcomes are audited.

The multi-document service is implemented but is not wired into the public route. `POST /api/chat/multi` remains behind its existing HTTP 503 gate.

## Product-owner-supplied local verification

All results below were supplied from the user's local checkout after pulling application source head `8521fa471a980497392a00a2ba984f2b5344a28a`.

| Check | Result |
|---|---:|
| `npx tsc --noEmit` | PASS |
| `npm run test:chat-multi` | 3 passed, 0 failed |
| `npm test` | 123 passed, 0 failed |
| `npm run build` | PASS — Prisma Client generation, Next.js compilation, TypeScript, page-data collection and static generation completed |
| ESLint | Last reported: 0 errors, 3 non-blocking unused-variable warnings; not rerun after the final TypeScript-only fixes |

The targeted service tests demonstrated:
- All requested sources are metadata-authorized before any content retrieval or provider invocation; an unauthorized source prevents content access/provider execution/persistence.
- An authorized source set persists complete lineage and source-specific verified citations.
- Mixed-workspace sources are rejected before content retrieval.

The full regression suite included the multi-document lineage policy and protected-route boundary regression; the latter confirms the HTTP 503 gate remains in place.

The build output reported Prisma Client 7.10.1 and Next.js 16.5.0 in the user's local environment. These are recorded as observed build output, not as a dependency-upgrade decision.

## PostgreSQL acceptance results — 2026-12-12

The product owner executed `npm run test:chat-multi-db` successfully against the dedicated local PostgreSQL database `contractlens_w3_acceptance_20261212` on loopback `127.0.0.1:5433`. The schema was initialized from the repository's four PostgreSQL-specific migrations before test execution; the test command itself does not run migrations or change schema.

| Database-backed test | Result |
|---|---:|
| Persist ordered source lineage, verified source-specific citations and COMPLETED audit in PostgreSQL | PASS |
| Atomically reject a mixed authorized/unauthorized source set before provider access or persistence | PASS |
| Observe grant revocation through a second independent Prisma client before provider access | PASS |
| Roll back chat, messages and citations when citation persistence fails; record FAILURE rather than COMPLETED | PASS |

**Result: 4 passed, 0 failed.** Node emitted non-fatal experimental loader/type-stripping and module-typeless warnings. The user also supplied successful TypeScript, focused service (3/3), full regression (123/123), and production-build results from the preceding application head. The PostgreSQL results apply to the test suite at `33806285779a0a297e5b2243016c89596b26e3e8`.

This proves database-backed service behavior for the four tested scenarios. The independent Prisma client is evidence of cross-client revocation visibility; it is **not** a full two-application-instance HTTP acceptance test.

## Acceptance still outstanding

W3 remains **implemented with substantial service-level acceptance evidence, but not formally accepted** against the complete approved baseline. Remaining evidence gaps are:

- HTTP-level positive and negative request lifecycle coverage for the W3 service, including proof that every denial/failure path stops before protected reads/provider calls and creates no unauthorized persistence. The service remains intentionally unwired to the public route, so these tests must use a safe isolated HTTP/test harness without removing the production route gate.
- Actual two-application-instance authorization/revocation consistency and explicit evidence for the approved revocation consistency point. The current test uses two independent Prisma clients, not two running application instances.
- Additional failure-path evidence for provider failure and audit-persistence failure, including defined behavior when required audit persistence itself fails.
- Runtime verification that the public `POST /api/chat/multi` endpoint still returns the intended no-store HTTP 503 response while the service remains unexposed. The existing regression is a protected-route boundary test, not a full live HTTP request test.

The current PostgreSQL tests materially close the database persistence, atomic-denial, independent-client revocation and citation-transaction rollback gaps. They do not by themselves satisfy the remaining HTTP, two-app-instance and broader failure-path criteria. Therefore W3 is **not marked accepted or complete**. Next work is limited to closing those remaining acceptance gaps without wiring the service into the public route or changing its 503 gate.

## Additional failure and independent-service coverage authored — execution pending

Application branch commit `ac4e87b` extends the PostgreSQL acceptance suite with:
- Two separately constructed W3 service instances using independent Prisma clients; after a committed grant revocation, both instances must deny before provider invocation and must not persist a chat. This strengthens independent-client/service-instance evidence but does not claim separate operating-system processes or a full distributed deployment test.
- Provider failure: no chat/message persistence and a FAILURE audit.
- Audit persistence failure: fail closed with no chat/message/citation persistence and no false completion.

These three added scenarios have **not yet been executed**. They must be run with `npm run test:chat-multi-db` after pulling the application branch commit. Expected suite size is six tests; do not record them as passed until the user supplies the output.
## Release and change boundaries

This record does not authorize:
- Removing or changing the `POST /api/chat/multi` HTTP 503 gate.
- Production deployment, public traffic, production configuration, or domain changes.
- Shared/production database access or changes, migrations, migration-history changes, or infrastructure changes.
- Changes to Anna's site/directory or the separate CovenantEvidenceDesk project.

W3 implementation acceptance, when later granted, will still require a separate explicit product-owner enablement decision before the route can be opened.


## PostgreSQL acceptance harness — executed successfully

Application branch commits `199aff1`, `0297fd1`, `9943974` and `3380628` add the dedicated W3 PostgreSQL suite and command `npm run test:chat-multi-db`. The suite is guarded to accept only PostgreSQL at `127.0.0.1:5433` and database `contractlens_w3_acceptance_20261212`; it refuses other hosts, ports or database names. It uses unique fixtures and cleanup and does not run migrations or alter schema.

The user initialized the isolated database using the repository's PostgreSQL-specific migration set and verified 25 application tables, including `ChatDocumentSource`, `AuthorizationAuditEvent` and `ResourceGrant`. The acceptance command then passed **4/4 tests** (ordered lineage/citations/completion audit; atomic authorization denial; revocation through a second independent Prisma client; citation-persistence rollback with FAILURE audit). See the results above.

The suite did not touch production/shared databases, deployment, infrastructure or the public route. The `POST /api/chat/multi` 503 gate remains unchanged.
