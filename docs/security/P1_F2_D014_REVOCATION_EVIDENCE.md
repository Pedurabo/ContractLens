# P1-F2 D-014 Revocation Evidence and Deployment-Topology Limits

**Status:** Engineering evidence in progress; D-014 release acceptance is not complete.  
**Last verified application commit:** `e5f8ee1a0dbd356aedc7df461163b75216e3052a`  
**Last verified CI run:** [P1-F2 validation #126](https://github.com/Pedurabo/ContractLens/actions/runs/47783363325)

## Approved requirement

D-014 requires external-share revocation to deny access across all relevant access paths within 30 seconds of the successful revocation commit. It sets a maximum five-second lifetime for cached authorization decisions and requires active streams/downloads to revalidate at least every five seconds and terminate on revocation. Verification must cover existing sessions, all application instances/regions, caches, outstanding links and in-flight operations.

This document records only evidence actually produced. It does not declare compliance or alter the approved requirement.

## Verified implementation and CI evidence

The database-backed document access service resolves the authenticated principal, live session, exact grant and grantor authority from PostgreSQL inside a RepeatableRead transaction on each access-service invocation. The current access path does not introduce an application-level authorization-decision cache.

The database-backed regression suites currently verify:

- Exact recipient-bound, active, unexpired ShareGrant is required for external document reads.
- Missing, wrong-recipient, expired, revoked and wrong-action grants are denied before document content is fetched.
- External principals with membership records are denied.
- Grantor authority and policy-version checks fail closed.
- Revoking a ShareGrant is observed on subsequent requests through two independently instantiated Prisma clients.\n- A separately started Node.js process, with its own Prisma singleton and no inherited in-memory authorization state, reads successfully before revocation and denies after the parent process commits revocation. The same persisted authenticated session is used for both child-process checks.
- Revoking the grantor's membership invalidates the ShareGrant on subsequent requests through both independently instantiated access-service instances.
- Internal resource-grant and tenant-membership revocation are observed through two independently instantiated Prisma clients.
- Revoking a reviewer assignor's membership invalidates the review assignment across two independently instantiated access-service instances.
- Authorization audit persistence failure prevents successful access.

The ShareGrant revocation regression records the timestamp immediately after the revocation update commits, invokes both independent access-service instances, and asserts that both deny within the 30-second D-014 ceiling.

Relevant successful CI evidence:

- [Run #117](https://github.com/Pedurabo/ContractLens/actions/runs/47780146503) — collection audit fail-closed regression.
- [Run #119](https://github.com/Pedurabo/ContractLens/actions/runs/47781099251) — grantor membership revocation regression.
- [Run #120](https://github.com/Pedurabo/ContractLens/actions/runs/47781511452) — reviewer assignor authority revocation regression.
- [Run #122](https://github.com/Pedurabo/ContractLens/actions/runs/47781911350) — D-014 post-commit revocation timing assertion and full configured P1-F2 workflow.\n- [Run #126](https://github.com/Pedurabo/ContractLens/actions/runs/47783363325) — separately started Node.js process regression plus full configured P1-F2 workflow.

These CI tests use a disposable PostgreSQL service. Two independently instantiated Prisma clients demonstrate that the result is not dependent on one Prisma client instance or its in-memory state. The child-process test demonstrates propagation across separate Node.js processes sharing the same PostgreSQL service. It does not simulate separately deployed application hosts, network partitions, multiple regions or production cache nodes.

## Deployment-topology acceptance still outstanding

| D-014 condition | Evidence status | Limitation |
|---|---|---|
| Fresh request after ShareGrant revocation | Verified in CI | Two independent Prisma clients and separately started Node.js processes |
| Internal resource-grant and membership revocation | Verified in CI | Same process limitation |
| Grantor and reviewer-assignor authority revocation | Verified in CI | Same process limitation |
| 30-second post-commit denial | Timestamped CI regression passed | Does not establish a production latency guarantee |
| Five-second authorization cache maximum | No application-level decision cache in current access path | No deployed cache-node topology has been tested |
| Separate Node.js processes sharing PostgreSQL | Verified in CI | A child process reads before revocation and a newly started child process denies after commit; both use the same disposable CI database |\n| Separately deployed application hosts / replicas | Outstanding | CI child processes run on one host; no deployed topology test performed |
| Multiple regions / replicas | Outstanding | No deployment or region test performed |
| Delayed invalidation events, cache-node failure and recovery | Not applicable to the current no-cache access path, but topology evidence remains outstanding | Must be revisited if a cache or event-based invalidation layer is introduced |
| Active stream termination within five seconds | Not implemented / not exposed | Chat-generation and research routes remain authorization-gated |
| Active download termination and outstanding-link revocation | Not implemented / not exposed | No authorized download-link path is enabled |

## Release acceptance plan

Before D-014 can be marked fully accepted:

1. Run a controlled integration test with at least two separately started application processes, each with its own Prisma client, against the same disposable PostgreSQL database. Keep the recipient's authenticated session active, revoke the grant through one process, and measure denial from the other process after the commit.
2. If production uses multiple regions or authorization caches, repeat against every relevant region/cache node. Capture revocation commit time, first denial time, process/region identity, and any cache/invalidation conditions. A future cache must never exceed the five-second decision lifetime.
3. Before enabling streaming or downloads, implement and test server-side periodic grant revalidation at intervals no longer than five seconds, immediate termination on detected revocation, and revocable server-mediated link resolution. Record last event/byte time.
4. Retest expiry as an equivalent fail-closed condition and include delayed invalidation/cache-node failure scenarios if those mechanisms are introduced.
5. Keep the F1 HTTP 503/resource-authorization gates in place until the relevant operation-specific controls and acceptance evidence are complete.

## Scope protections

- No deployment, environment, database, migration, Vercel, Blob, or infrastructure changes are authorised by this evidence record.
- No shared database is used; CI provisions its disposable schema with `prisma db push`.
- No stream/download implementation is implied or enabled.
- P0 remains indefinitely frozen.
- PR #1 remains draft, open and unmerged.

**Conclusion:** Current CI evidence supports next-request revocation across independent Prisma clients and separately started Node.js processes sharing PostgreSQL, plus a bounded post-commit test assertion. It does not prove D-014 compliance across separately deployed hosts, regions, production caches, active streams or downloads. D-014 remains an open release-acceptance requirement.
