# P1-F2 Tenant and Resource Authorization — Acceptance Assessment

- **Assessment status:** NOT ACCEPTED / IMPLEMENTATION EVIDENCE REVIEW
- **Assessment date:** 2026-12-07
- **Application branch:** `feature/p1-f2-tenant-resource-authorization`
- **Assessed source commit:** `ac412ec1b32d40cc1fd4d857757f453aacd35a05`
- **Latest full validation:** [P1-F2 workflow #142](https://github.com/Pedurabo/ContractLens/actions/runs/47824249740) — success; includes runtime protected-route handler regressions
- **Controlling scope:** approved P1-F2 bounded scope and acceptance baseline, 2026-12-07
- **P0 disposition:** administratively complete and indefinitely frozen; excluded from this assessment.

## 1. Executive disposition

P1-F2 has implemented and CI-verified substantial authorization foundations: trusted tenant context, deny-by-default document policy, database-backed internal and external document reads, collection filtering, document registration/processing primitives, ShareGrant enforcement, chat-source lineage validation, revocation regressions, and transactional authorization auditing for the implemented document access paths.

**P1-F2 is not yet complete or accepted.** The current branch deliberately preserves the F1 HTTP 503 resource-authorization gates on unsupported operations. The evidence does not satisfy all approved F2 exit criteria, and no gate removal is recommended by this assessment.

This is an engineering assessment, not a product-owner acceptance decision, production-readiness statement, deployment approval, or permission to merge PR #1.

## 2. Current enabled and disabled API surface

The current tracked API route tree contains nine route files: one Better Auth route and eight protected application route files.

### Enabled protected read paths

| Route | Current enforcement | Assessment |
|---|---|---|
| `GET /api/documents` | Authenticated F1 principal; database-backed tenant resolution; active resource grants/reviewer assignments; collection metadata only; transactional `document:list` audit | Implemented; CI-backed service tests |
| `GET /api/documents/[id]` | Authenticated principal; exact-resource database authorization before content/chunk selection; indistinguishable missing/denied response; transactional `document:read` audit | Implemented; CI-backed service tests |
| `GET /api/documents/[id]/chats` | Parent document authorization; external ShareGrant explicitly rejected; explicit single-source lineage and citation-source validation | Access/lineage controls implemented; route-level audit and HTTP integration evidence remain incomplete |

### Deliberately closed operations

| Route / operation | Current state | Required before enablement |
|---|---|---|
| `POST /api/documents` upload | Authenticated then 503 gate | Accepted transfer/storage path, production A1 assurance, route integration, safe processing and audit |
| `DELETE /api/documents/[id]` | Authenticated then 503 gate | Exact delete policy, A2 assurance, transactional audit, deletion lifecycle and tests |
| `POST /api/chat` | Authenticated then 503 gate | Exact source authorization, chat ownership/lineage, provider-call boundary, stream revocation and tests |
| `POST /api/chat/multi` | Authenticated then 503 gate | All-source authorization, complete source-set lineage, all-or-nothing denial, stream revocation and tests |
| `POST /api/chat/stop` | Authenticated then 503 gate | Trusted message → chat → source resolution, ownership, persisted server-side state and tests |
| `POST /api/compare` | Authenticated then 503 gate | Independent authorization of both documents before any content/provider access; derived-source lineage and tests |
| `POST /api/research` | Authenticated then 503 gate | Exact source authorization, tool/provider boundary, derived lineage, stream revalidation and tests |

No disabled operation is considered implemented merely because its route authenticates the caller. The 503 gate is an intentional security boundary.

## 3. Approved F2 exit-criteria assessment

The numbering below follows Section 9 of the approved P1-F2 implementation plan.

| # | Approved exit criterion | Assessment | Evidence / remaining work |
|---:|---|---|---|
| 1 | Every protected entry point uses a trusted principal and server-derived organisation/default-workspace context | PARTIAL | Enabled document paths re-resolve persisted principal/session/tenant context. Runtime handler regressions verify authentication on all seven closed methods and all three enabled GET handlers. Full HTTP-server integration remains outstanding. |
| 2 | Every protected read and mutation is authorized for exact principal, tenant, workspace, resource and action at the data-access boundary | PARTIAL | Enabled document reads/listing use database-backed authorization. Unsupported mutations and derived operations remain closed rather than implemented. |
| 3 | All current protected handlers and additionally discovered server paths are covered by route matrix and tests | PARTIAL | Runtime handler regressions invoke the actual handlers across all eight protected application route files: seven closed methods and three enabled GET handlers. They verify authentication, 503 gate behaviour, no body parsing on closed operations, enabled-path authorization, lineage and audit failure handling. Full HTTP-server integration and any newly discovered server paths remain outstanding. |
| 4 | Cross-tenant/cross-workspace IDOR, guessed-ID, parent-substitution and mixed-source tests pass without disclosure or side effects | PARTIAL | DB-backed service tests cover key exact-resource and tenant/grant denial paths; pure lineage tests cover mixed/mismatched source relationships; runtime handler regressions verify route-level parent denial and lineage failure without history disclosure. A complete HTTP IDOR matrix across every route remains outstanding. |
| 5 | Owner/Admin/Member/Reviewer visibility follows RA-01–RA-03 without role-only blanket content access | IMPLEMENTED IN TESTED POLICY / FURTHER ROUTE EVIDENCE PENDING | Central document policy and database-backed access/list tests exercise exact grants, reviewer assignments and authority validation. |
| 6 | External ShareGrant is exact, recipient-bound, time-limited, revocable and restricted to approved in-app document-read envelope | IMPLEMENTED FOR DOCUMENT READ / LIFECYCLE CLOSED | External document reads require exact recipient-bound grants and current grantor authority. External chat history, downloads, exports, research, comparison, derived access and onward sharing are denied. A2-dependent invitation/grant lifecycle mutations remain closed pending F3 assurance. |
| 7 | Derived resources enforce D-023 across every required source | PARTIAL | Single-document chat history validates parent, source, tenant/workspace and citation lineage; runtime handler tests cover valid and invalid lineage. Multi-document chat, compare and research remain closed; other derived-resource paths and full HTTP integration remain outstanding. |
| 8 | D-014 cache, stream and revocation acceptance is met for supported topology; unsupported workflows remain disabled | PARTIAL | Next-request revocation has passed with independent Prisma clients and separately started Node.js processes sharing disposable PostgreSQL; timestamped test asserts the 30-second ceiling. Separately deployed hosts/regions are untested. No authorization-decision cache is used in the current path. Streams/downloads remain closed; five-second in-flight revalidation/termination is not implemented. See [D-014 evidence](P1_F2_D014_REVOCATION_EVIDENCE.md). |
| 9 | Required minimum F2 audit events and privacy exclusions are verified | PARTIAL | Transactional allow/deny audit is tested for document read, collection listing, external ShareGrant document reads, registration/creation and chat-history allow/deny decisions. Runtime handler regressions verify chat-history audit failure prevents a successful response. A complete audit review for every protected operation remains outstanding. |
| 10 | Existing authorized workflows pass regression tests using synthetic data | PARTIAL | Policy, DB authorization, registration, processing and lineage regressions pass. Upload/chat/compare/research are intentionally not integrated or enabled, so end-to-end authorized workflow regressions for those paths do not exist. |
| 11 | F2 schema and tenant-query behaviour are validated against disposable CI PostgreSQL without altering frozen P0 migration history | VERIFIED FOR CI SCOPE | Workflow provisions disposable PostgreSQL 17 using Prisma `db push`; no migration/shared/production database operation is part of the workflow. |
| 12 | 503 gate is removed only as part of accepted implementation, with positive and negative evidence for every formerly gated route | NOT MET / GATE MUST REMAIN | Gate removal is not authorised or recommended. Unsupported routes lack their complete operation-specific implementations and acceptance tests. |
| 13 | CI, focused local tests, type checks, scoped lint and production build pass on final F2 source commit | PARTIAL | Full configured CI #142 passed: pure tests, disposable PostgreSQL, database-backed authorization tests, runtime protected-route handler regressions, Next route type generation, TypeScript and scoped ESLint. A production build is not included in this workflow and has not yet been evidenced. |
| 14 | Progress tracker, roadmap and decision log record evidence, deferred items and explicit acceptance | PARTIAL | This assessment and D-014 evidence are recorded on the F2 application branch. The planning-branch progress tracker/roadmap/decision log still require a reconciled status update; no product-owner acceptance is recorded. |

## 4. Audit and lineage observations

1. Document collection listing writes a privacy-safe `document:list` event in the same transaction as the listing decision. The event records the visible count rather than document IDs/content.
2. Internal and external document reads write allow/deny `document:read` events in the authorization transaction. Audit persistence failure prevents a successful content response.
3. Document registration/creation authorization uses the shared audit writer and transaction boundary.
4. Chat-history retrieval first invokes the parent document access service, which records `document:read`. It then validates source/citation lineage and writes a distinct `chat:history:read` allow/deny event before returning a response. Audit persistence failure propagates to the route's 500 response and prevents history disclosure. The audit write is a separate transaction from the chat query. Runtime handler failure-injection regressions verify fail-closed response behaviour; a unified transaction boundary remains possible hardening work.
5. The external ShareGrant path is explicitly excluded from chat-history access. This restriction must remain until a separately approved action-specific external chat policy exists.

## 5. D-014 disposition

D-014 remains an open release-acceptance requirement.

Verified:
- ShareGrant revocation is observed on subsequent requests across independent Prisma clients.
- A separately started Node.js process reads before revocation and denies after the revocation commit, using the same disposable PostgreSQL service and persisted active session.
- Grantor-membership and reviewer-assignor authority revocation regressions pass.
- A timestamped regression asserts denial within 30 seconds after commit.
- No process-local authorization-decision cache is used by the current document access path.

Not verified or not implemented:
- Separately deployed application hosts/replicas and multiple regions.
- Production cache nodes/topology, if any are later introduced.
- Active stream revalidation/termination at intervals no longer than five seconds.
- Download-link revocation and in-flight download termination.
- Production latency guarantee for global revocation.

Do not enable stream/download operations until their revocation controls and tests meet D-014. The 30-second test is evidence for the tested CI topology, not a production service-level guarantee.

## 6. Required next slices

Proceed in this order, one bounded slice at a time:

1. **D-014 supported-topology evidence:** retain the cross-process revocation regression. Separately deployed host/region acceptance remains unverified and depends on a later explicitly authorized environment/test topology. Do not deploy or provision infrastructure as part of this slice.
2. **Authorized workflow regression scope:** reconcile the route inventory and tests with the intentionally unavailable upload, delete, chat-generation, multi-document chat, stop, comparison and research workflows. Add operation-specific positive/negative end-to-end tests only when their authorization and assurance contracts are implemented. Keep the current 503 gates.
3. **Final CI/build evidence:** CI workflow #142 passed, including runtime protected-route handler regressions. The production build remains unverified. Assess whether it can be run in a demonstrably isolated environment without accessing shared/production databases or altering migration history.
4. **HTTP-server integration evidence:** determine whether full HTTP-server integration and the complete HTTP IDOR matrix are required by the approved exit criteria; if so, design a bounded test slice without enabling unsupported operations.
5. **Planning records:** reconcile the product-vision branch tracker/roadmap/decision log with this evidence, clearly separating engineering implementation status from product-owner acceptance.

## 7. Non-negotiable controls

- Keep all current 503/resource-authorization gates in place.
- Do not enable uploads, deletes, chat generation/streaming, multi-document chat, stop, comparison, research, downloads or external chat access in this assessment.
- Do not create migrations or touch shared/production databases.
- Do not deploy, provision Blob, change Vercel settings, or make infrastructure/environment changes.
- Do not modify P0 artefacts or reopen P0. P0 remains administratively complete and indefinitely frozen.
- Keep PR #1 open, draft and unmerged.
- Do not mark P1-F2 complete without all approved exit criteria, final evidence and explicit product-owner acceptance.

## 8. Final assessment

**P1-F2: IMPLEMENTATION IN PROGRESS — NOT ACCEPTED.**

The current branch demonstrates meaningful and CI-verified document authorization controls. Chat-history audit closure and runtime protected-route handler regressions are implemented and included in successful CI workflow #142. The approved F2 exit criteria are not yet fully met: separately deployed topology evidence, production-build evidence, remaining workflow-specific coverage and planning-record reconciliation are outstanding. Unsupported operations remain unavailable. No F1 gate removal, PR merge, deployment or production change is authorised by this assessment.
