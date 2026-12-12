# P1-F3 W2 — Single-Document Chat Acceptance Record

**Disposition:** ACCEPTED / COMPLETE  
**Product-owner acceptance:** 12 December 2026  
**Application branch:** `feature/p1-f3-workflow-integration`  
**Application source head at acceptance:** `876339f894acd974caca6f5989e8e9a414cff195`

## Accepted scope

The product owner explicitly accepted W2 Single-document chat implementation on 12 December 2026. The accepted implementation provides:

- Trusted principal and document authorization before document content/chunks are accessed.
- Rejection of external ShareGrant access for chat generation.
- Retrieval/ranking constrained to chunks returned by authorized document access.
- Provider input restricted to those authorized chunks.
- Citation validation against exact authorized source text and persisted source offsets, including question/answer relevance.
- Single-document chat/source lineage validation before reuse and again within persistence.
- Transactional persistence of user/assistant messages, verified citation relationships and completion audit.
- Denial/failure/completion audit outcomes; provider or invalid-evidence failure does not return a completed evidence-backed response.
- Parent-document authorization and source-lineage checks for chat-history retrieval.

## Verification evidence

Evidence supplied by the product owner from the local checkout:

| Check | Result |
|---|---|
| `npm run test:chat-service` at application head `876339f` | **5 passed, 0 failed** |
| `npx tsc --noEmit` at `876339f` | **Passed** |
| `npm run lint` at `876339f` | **0 errors; 3 existing unused-variable warnings** |
| `npm test` earlier in the W2 verification sequence | **122 passed, 0 failed** |
| `npm run build` at preceding application commit `cbc7dd4` | **Passed** — compile, TypeScript, page-data collection and static generation completed |

Node experimental loader/type-stripping and module-type messages during the focused service test are runtime warnings, not test failures. The three lint warnings are non-blocking and are not represented as zero-warning lint.

## Release boundary — unchanged

Acceptance is implementation acceptance only. It does **not** authorize:
- Removing the HTTP 503 gate from `POST /api/chat`.
- Enabling public or production chat traffic.
- Production deployment or configuration changes.
- Shared/production database changes or migrations.
- Infrastructure changes.

The `POST /api/chat` route remains intentionally gated with HTTP 503. All other workflow gates remain unchanged. A separate explicit product-owner decision is required before enabling this operation.

## Next work package

Proceed to **W3 — Multi-document chat** under the approved P1-F3 baseline. W3 must independently authorize every source before retrieving any source content, reject mixed authorized/unauthorized source sets atomically, and persist complete source-set lineage. W2 is closed and must not be reopened absent a specific defect or new scope decision.
