# P1-F3 W3 Multi-document Chat — Implementation Evidence

**Recorded:** 2026-12-12  
**Disposition:** IMPLEMENTED; LOCAL VERIFICATION PASSED; FORMAL ACCEPTANCE PENDING  
**Application branch:** `feature/p1-f3-workflow-integration`  
**Application source head reviewed:** `8521fa471a980497392a00a2ba984f2b5344a28a`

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

## Acceptance still outstanding

These local checks are not the complete W3 acceptance evidence required by the approved P1-F3 baseline. In particular, the following have not been demonstrated by the supplied output:
- Database-backed/HTTP integration acceptance of the W3 request lifecycle and persisted lineage.
- Multi-instance authorization/revocation consistency and the approved revocation consistency point.
- HTTP-level positive and negative behavior, including no protected read/provider call and no unauthorized persistence for every denial/failure path.
- Audit persistence failure behavior and transaction rollback/recovery under database/provider/citation failures.
- End-to-end validation that the public route remains gated while the service is not exposed.

Accordingly, W3 is **not marked accepted or complete**. The service implementation may advance to the remaining scoped integration/acceptance work only after those gaps are addressed and evidenced.

## Release and change boundaries

This record does not authorize:
- Removing or changing the `POST /api/chat/multi` HTTP 503 gate.
- Production deployment, public traffic, production configuration, or domain changes.
- Shared/production database access or changes, migrations, migration-history changes, or infrastructure changes.
- Changes to Anna's site/directory or the separate CovenantEvidenceDesk project.

W3 implementation acceptance, when later granted, will still require a separate explicit product-owner enablement decision before the route can be opened.


## Additional PostgreSQL acceptance harness — added, execution pending

Application branch commits `199aff1`, `0297fd1`, `9943974` and `3380628` add a dedicated W3 PostgreSQL acceptance suite and command:
`npm run test:chat-multi-db`.

The suite is guarded to accept only PostgreSQL on local loopback `127.0.0.1:5433` and the specifically named database `contractlens_w3_acceptance_20261212`; it refuses any other host, port or database. It uses unique fixtures and cleanup, and does not run migrations, modify schema, or access production/shared databases.

Coverage authored:
- Real PostgreSQL persistence of ordered source lineage, verified source-specific citations and COMPLETED audit.
- Atomic denial when one source lacks an exact active grant, with provider spy and no chat/message persistence.
- Revocation observed by a second independent Prisma client before provider invocation.
- Transaction rollback when citation persistence fails, with no chat/messages/citations or COMPLETED audit and a FAILURE audit instead.

**These new tests have not yet been executed.** They are not acceptance evidence until run successfully against the isolated W3 database. Existing HTTP boundary regression continues to assert the public route remains gated; no public endpoint was opened.
