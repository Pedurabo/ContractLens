# P1-F3 W3 — Multi-document Chat Acceptance Record

**Disposition:** NOT ACCEPTED — core automated acceptance passed; live Next.js runtime acceptance remains unverified  
**Assessment date:** 13 December 2026  
**Application branch:** `feature/p1-f3-workflow-integration`  
**Application source head tested:** `dfeffb1bf147aa64d2782498273eb1995d0d3cd7`  
**GitHub Actions:** [W3 acceptance run #10](https://github.com/Pedurabo/ContractLens/actions/runs/49084682664)

## 1. Scope under assessment

W3 Multi-document chat requires every requested document to be independently authorized before any document content is retrieved or passed to a provider. Mixed authorized/unauthorized source sets must be rejected atomically. The complete authorized source set, citations and workflow outcomes must be persisted with traceable lineage. Revocation must be observed consistently, and failure must not leave false completion state.

The public `POST /api/chat/multi` endpoint must remain closed with its no-store HTTP 503 resource-authorization gate until W3 is accepted and the product owner separately authorizes enablement.

## 2. Automated acceptance evidence — passed

All results below are from the exact application source head listed above and the isolated GitHub Actions run #10.

| Check | Result | Evidence |
|---|---:|---|
| Disposable PostgreSQL schema provisioning | PASS | Dedicated ephemeral PostgreSQL 16 service; no production/shared database |
| W3 PostgreSQL service suite | **7 passed, 0 failed** | `npm run test:chat-multi-db` |
| W3 HTTP handler/gate suite | **3 passed, 0 failed** | `npm run test:chat-multi-http` |
| Full regression suite | **132 passed, 0 failed** | `npm test` |
| TypeScript and Next.js production build | PASS | `npm run build` |

### PostgreSQL scenarios covered

1. Complete source lineage, verified citations and completion audit persist in PostgreSQL.
2. A mixed authorized/unauthorized source set is rejected before provider invocation or persistence.
3. Independent service instances observe committed grant revocation before provider access.
4. A separate operating-system process observes committed grant revocation before provider access.
5. Citation-persistence failure rolls back chat, messages and citations.
6. Provider failure creates no chat and records a FAILURE audit.
7. Audit-persistence failure fails closed and rolls back workflow persistence.

### HTTP handler scenarios covered

1. Unauthenticated request returns 401/no-store and never reaches the resource gate.
2. Authenticated request reaches the resource gate and returns its no-store 503 unchanged.
3. The handler does not inspect the request body before returning the closed gate.

## 3. Outstanding acceptance criterion — not passed

The live Next.js runtime smoke test attempted an unauthenticated POST to `/api/chat/multi`. The Next.js server logged that it was ready, but the POST did not complete within the 45-second test deadline. The test failed with no HTTP status observed.

The CI runtime harness initially used a disposable Clerk configuration, but the middleware/FAPI request still did not complete. The workflow is now configured to read the real **development-only** Clerk secret from the protected GitHub Actions secret `CLERK_TEST_SECRET_KEY`, while using the public development publishable key already associated with the app. That secret has not been supplied to this repository in this session, so the next run cannot complete the live route check until the product owner adds it in repository Actions secrets. Do not paste the secret into chat and do not use a production key. This result is **not** evidence of a successful live 401 check, and it is not sufficient to accept W3.

Required closure evidence:

- A deterministic live Next.js runtime check that exercises the actual route and returns the expected unauthenticated 401/no-store response.
- A live authenticated request proving the route still returns the closed-gate 503/no-store response without retrieving content or invoking the provider. The isolated HTTP handler test already proves the handler behavior, but it does not substitute for this live-route check.

Do not weaken or bypass the production Clerk authentication path to make the test pass. If the isolated CI environment cannot exercise Clerk correctly, use a properly configured non-production test instance or another deterministic test arrangement that preserves the real route/middleware behavior.

## 4. Separate repository issue

The initial `npm ci` step failed because `package.json` and `package-lock.json` are out of sync. The isolated CI runner used `npm install --no-audit --no-fund` to execute the tests. The repository lockfile was not regenerated or committed. Reconcile the lockfile separately; do not represent this acceptance run as a clean `npm ci` verification.

## 5. Release and security boundary

- W3 is **NOT ACCEPTED** until the live runtime criterion above is evidenced.
- The public multi-document chat route remains closed with its no-store HTTP 503 gate.
- No public-route wiring or gate removal was performed.
- No production deployment, production environment/configuration change, shared/production database operation, infrastructure change or migration-history change was performed or authorized.
- W4–W6 remain subsequent work packages. W7 deletion remains deferred.
- W1 and W2 remain accepted and must not be reopened without a specific defect or new scope decision.

## 6. Next authorised activity

Add the development Clerk secret as the protected repository Actions secret `CLERK_TEST_SECRET_KEY` (do not share it in chat; do not use a production key), rerun the workflow, and capture the actual live HTTP status/no-store header for unauthenticated and authenticated requests. Then update this record with the exact passing run and commit, and request the separate W3 acceptance/enablement decision.

