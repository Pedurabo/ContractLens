# ContractLens — Telemetry Instrumentation Implementation Proposal

**Date:** 2026-12-06  
**Status:** I0–I3 implementation scope approved on 2026-12-06, conditional on I0 exit checks; no source/configuration change is authorised until I0 passes  
**Parent design:** `P0_TELEMETRY_NONPRODUCTION_VALIDATION_DESIGN.md` (approved as design baseline on 2026-12-06)  
**Authoritative application source:** `Pedurabo/ContractLens`, branch `main`, inspected source commit `9d1e4a5ff300920fcd28cf28b838cab795c88c8f`  
**Planning branch:** `product/enterprise-platform-vision`

## 1. Executive recommendation

Implement a small, vendor-neutral application telemetry foundation in stages, beginning with request lifecycle metrics and document-processing timings, then AI provider operation accounting. Keep the telemetry exporter behind an adapter so no observability vendor, account connection, paid service or provider contract is selected by this proposal.

Use the hosting platform's existing runtime metrics as a separate evidence source; do not attempt to recreate unavailable platform-wide measurements inside application code. Do not reopen the closed Vercel dashboard-navigation/export investigation.

The inspected source has no visible general application telemetry layer or AI token accounting. The document upload handler performs extraction, chunking and persistence synchronously within the request. Single-chat and multi-chat use streaming provider responses. The Gemini client is initialised in `lib/gemini.ts` from `GEMINI_API_KEY`, with `GEMINI_MODEL` defaulting to `gemini-2.5-flash`; the actual deployed model remains unverified.

The product owner approved I0–I3 as implementation scope, conditional on I0 exit checks. This approval does not permit implementation while I0 remains blocked. No code has been changed and no tests have been run.

## 2. Source baseline and target map

The following files were fetched from GitHub `main` and inspected read-only:

| Source file | Observed responsibility | Proposed instrumentation boundary |
|---|---|---|
| `app/api/documents/route.ts` | GET document list; POST upload, DB record creation, file buffering, extraction, chunking and transaction persistence | Request duration/outcome; upload byte and MIME-class buckets; extraction/chunking/persistence stage durations; page/chunk counts; failure class |
| `app/api/chat/route.ts` | Single-document chat, context selection, Gemini streaming, chunk delivery and persistence | Request/stream lifecycle; feature operation; provider attempt/fallback; time-to-first-chunk and total duration; terminal outcome/cancellation |
| `app/api/chat/multi/route.ts` | Multi-document selection/context and streaming analysis | Same AI lifecycle with bounded source-count bucket; no document IDs in metrics |
| `app/api/compare/route.ts` | Synchronous document comparison | Request duration/outcome; bounded document-size/section-count buckets if safely available |
| `app/api/research/route.ts` | Multi-round research/tool orchestration and AI operations | Overall research duration/outcome; round count; provider-call count; bounded tool-name/outcome counts; timeout/failure categories |
| `lib/gemini.ts` | Shared GoogleGenAI client and configured model name | Expose safe model/provider metadata to telemetry without exposing API key or other environment values |
| `package.json` | Next.js 16.3.6, React 19, @google/genai 2.24, Prisma 7.10; build and lint scripts | Dependency and instrumentation compatibility review before any package change |
| `prisma/schema.prisma` | Current Document, DocumentChunk, Chat, Message and Citation models | No telemetry persistence model is proposed in this phase |

Observed source-file blob identifiers at review:
- `app/api/documents/route.ts`: `b96dadfd60d6871bbece87fa14f6248e81a25de0`
- `app/api/chat/route.ts`: `d0c7850f6b372bc5cf0d8cdc1659b4a03f0063aa`
- `app/api/chat/multi/route.ts`: `0756410145732f81e651fee3d7e1f316336ac1a5`
- `app/api/research/route.ts`: `5ff12a8bca33fea7268d72edad12fcaec08f619c`
- `lib/gemini.ts`: `8bd6e62a4dbdf2a012516eabb419c6979a28f120`
- `package.json`: `91339394e6cdd7a420d423638c5efb83b2fce200`
- `prisma/schema.prisma`: `addf11df95b5a87afa8b509074d14f16be960f79`

This map is not a complete route inventory or proof that hosting-side instrumentation does not exist. Re-fetch and re-review the source branch immediately before any approved implementation because main may have changed.

## 3. Proposed implementation stages

Each stage has its own approval boundary. No later stage is implied by approval of an earlier stage.

### I0 — Compatibility and repository preflight (read-only)

Before code changes:
1. Confirm the exact base commit and current target branch.
2. Inspect the complete current source tree, all route handlers, shared utilities, deployment/runtime configuration and existing telemetry packages.
3. Follow root `AGENTS.md`: this repository uses a changed Next.js version; read the version-matched Next.js guide from the installed package before writing code. The relevant local `node_modules/next/dist/docs/` guide has not been inspected in this planning task.
4. Inspect current Next.js instrumentation and route-handler guidance, the installed Node.js runtime and TypeScript configuration.
5. Verify whether any existing provider/host telemetry already supplies equivalent metrics, without reopening Vercel dashboard navigation.
6. Check the active dependency tree and lockfile before proposing an SDK. Do not install packages or update the lockfile during preflight.
7. Confirm a dedicated non-production environment, data boundary, provider budget and operator are available before any implementation/test work that requires them.

**Exit:** a version-specific technical design with exact files, dependency decision, compatibility evidence, environment boundary and rollback plan. If the Next.js docs or environment evidence cannot be inspected, stop and preserve UNKNOWN.

### I1 — Vendor-neutral telemetry core

Candidate source additions (exact names to be finalised only after I0):
- `instrumentation.ts` or the version-supported equivalent for one-time process/runtime initialisation, if required.
- `lib/observability/types.ts` for bounded event/metric contracts.
- `lib/observability/noop.ts` for a safe no-op implementation.
- `lib/observability/provider.ts` for a narrow adapter interface.
- `lib/observability/safe-metadata.ts` for route/feature/error classification and privacy-safe field allowlisting.

No vendor SDK or remote exporter is selected. A no-op mode must remain safe when telemetry is disabled or unavailable. Avoid network calls or blocking writes on user request paths. Avoid a database telemetry table in this stage.

**Acceptance:** type-safe contracts; no secrets/content in events; bounded label set; no-op operation; exporter failure does not break application workflows; unit tests prove redaction and cardinality policy.

### I2 — Request lifecycle metrics

Candidate touchpoints:
- Route handlers in `app/api/documents/route.ts`, `app/api/chat/route.ts`, `app/api/chat/multi/route.ts`, `app/api/compare/route.ts` and `app/api/research/route.ts`.
- A shared wrapper/helper to record route template, method, elapsed duration, outcome class and bounded error category.

Metrics:
- Request count and duration histogram by route template/method/outcome.
- In-flight request gauge only if the chosen runtime model can report it accurately.
- Explicit timeout/cancellation and stream terminal outcomes.
- Streaming time-to-first-content and total stream duration, measured without logging generated text.

**Acceptance:** all selected paths produce consistent bounded metrics; exceptions and early returns are classified; streaming success/error/cancel paths close measurements exactly once; no raw URL, query string, user/document/chat ID or request body is captured.

### I3 — Document processing timings

Instrument the existing synchronous lifecycle in `app/api/documents/route.ts`:
- Request parsing/validation duration.
- File buffering duration and byte-size bucket.
- Extraction duration and outcome.
- Chunking duration and chunk-count bucket.
- Persistence/transaction duration and outcome.
- Total upload request duration.
- Extracted page count only where the extractor provides a trustworthy value.

Do not record filenames, extracted text, document contents, document IDs, raw errors or user-supplied metadata. Do not create background jobs or queues in this stage.

**Acceptance:** stage timings reconcile with total request duration within measurement overhead; failures at each stage are represented; telemetry does not change upload status or transaction semantics; synthetic PDF/DOCX fixtures exercise success and failure paths.

### I4 — AI/provider operation accounting

Instrument provider invocation boundaries in the single-chat, multi-chat, compare and research paths:
- Feature operation count and outcome.
- Provider call attempts, selected model class and fallback count.
- Provider latency, time-to-first-chunk and stream duration.
- Provider status/error class, throttling and timeout categories.
- Input/output token counts only when the SDK response reliably supplies usage metadata; otherwise record the count as unavailable, never estimate silently.
- Cancellation and incomplete-stream outcomes.

Do not log prompts, document context, generated answers, citations, user questions, raw provider payloads or API keys. Do not change model selection, fallback order, retry behaviour, request limits or provider configuration as part of instrumentation.

The inspected streaming source uses `@google/genai` `generateContentStream`; availability and semantics of usage metadata for each streaming response must be verified against the exact installed SDK version during I0. No assumption is made that the final stream chunk exposes complete token usage.

**Acceptance:** provider attempts reconcile with feature operations; fallback is distinguished from retry; token counts are sourced from documented SDK metadata only; absent metadata is explicitly counted as unavailable; no provider behaviour changes.

### I5 — Privacy, redaction and telemetry reliability tests

Required test groups:
- Allowlist tests for every emitted event and metric.
- Secret-pattern and personal-data redaction tests using synthetic values.
- High-cardinality input rejection/bucketing tests.
- Telemetry disabled/no-op tests.
- Exporter unavailable/slow/full-buffer tests, proving core app operations remain unaffected under approved failure policy.
- Route success, error, early-return, timeout and stream cancellation coverage.
- Document processing stage failure coverage.
- AI provider fallback/error/partial-stream coverage using mocks or approved fake provider responses.
- Verification that telemetry never writes to Prisma application tables or authoritative D-022 audit records.

No production data or live provider load is required for these tests.

### I6 — Non-production deployment and validation (separate approval)

Only after I0–I5 implementation is separately approved and reviewed:
- Deploy to a dedicated isolated non-production environment.
- Use synthetic users and synthetic documents only.
- Confirm no production DB, storage, credentials, quotas, endpoints or real counterparties are reachable.
- Validate telemetry end-to-end at low volume before any load.
- Review data flow, access controls, retention and deletion.
- Confirm exporter outage does not block requests.
- Run only a separately approved bounded test plan with explicit resource/provider spend limits, abort thresholds, named operator and cleanup.

This proposal does not authorise a non-production deployment or load test.

## 4. Proposed metrics catalogue

| Metric | Type/unit | Bounded attributes | Notes |
|---|---|---|---|
| `contractlens_http_requests_total` | Counter / requests | route, method, outcome, environment | Exclude raw paths/IDs |
| `contractlens_http_request_duration_ms` | Histogram / ms | route, method, outcome | Report p50/p95/p99 from histogram backend |
| `contractlens_stream_time_to_first_content_ms` | Histogram / ms | feature, outcome | No streamed content captured |
| `contractlens_stream_duration_ms` | Histogram / ms | feature, terminal outcome | Close once |
| `contractlens_document_upload_bytes` | Histogram / bytes | file type class, size bucket | Never filename |
| `contractlens_document_stage_duration_ms` | Histogram / ms | stage, outcome, file type class | Extraction/chunking/persistence |
| `contractlens_document_pages` | Histogram / pages | file type class | Only trustworthy page counts |
| `contractlens_document_chunks` | Histogram / chunks | file type class | Count only |
| `contractlens_ai_operations_total` | Counter / operations | feature, outcome | User operation, not provider call |
| `contractlens_ai_provider_calls_total` | Counter / calls | provider, model class, outcome, attempt class | Distinguish primary/fallback |
| `contractlens_ai_provider_duration_ms` | Histogram / ms | feature, model class, outcome | Provider boundary |
| `contractlens_ai_tokens_input_total` | Counter / tokens | feature, model class | Only provider-reported usage |
| `contractlens_ai_tokens_output_total` | Counter / tokens | feature, model class | Only provider-reported usage |
| `contractlens_ai_usage_metadata_unavailable_total` | Counter / operations | feature, model class | Makes missing usage explicit |
| `contractlens_telemetry_export_failures_total` | Counter / failures | exporter class, bounded reason | Must not contain exception text |

Metric names are proposals, not final OpenTelemetry semantic conventions. Confirm naming/unit conventions during I0 before implementation. Do not add a tenant label to these metrics by default.

## 5. Privacy and security controls

- Never emit prompts, contract text, extracted text, model answers, citations, file names, emails, user IDs, document IDs, chat IDs, raw tenant IDs, cookies, tokens, secrets, connection strings or raw exception messages.
- Route labels must use static route templates.
- Error attributes must be mapped to a fixed allowlist; do not serialize arbitrary exception objects.
- No user-level metric labels. Tenant fairness attribution requires a separate privacy/security decision and a keyed pseudonym design; it is not in the initial scope.
- No database persistence for telemetry in the initial scope.
- No exporter/provider selected. External transmission is prohibited until separate vendor due diligence, data-processing review, account connection and explicit approval.
- Operational telemetry is not the D-022 authoritative audit ledger. Required audit events cannot be sampled or replaced by this telemetry.
- Retention remains proposed at 30 days pending separate privacy/security approval and provider capabilities.

## 6. Dependency and platform decision

No new dependency is approved by this proposal. During I0, compare:
1. Native/runtime capabilities already present in the exact Next.js/Node version.
2. Existing host-provided metrics available through supported read-only sources.
3. A minimal OpenTelemetry-compatible abstraction, only if the installed versions and deployment runtime support it.
4. A vendor exporter, only after separate provider due diligence and approval.

Do not install OpenTelemetry packages, an observability vendor SDK, or any other dependency before the compatibility review and separate implementation approval. Do not modify `package.json` or the lockfile in this planning stage.

## 7. Rollout and rollback proposal

If implementation is later approved:
1. Implement behind an explicit disabled-by-default feature/configuration switch.
2. Start with no-op mode and unit tests.
3. Enable local synthetic test collection only.
4. Verify privacy/redaction and bounded cardinality.
5. Enable isolated non-production export only after provider approval.
6. Observe overhead and exporter failure behaviour.
7. Roll back by disabling the exporter/telemetry switch; core application functionality must remain available.
8. Remove any temporary test resources and credentials through approved owner-controlled procedures.

No production rollout is included. Any production telemetry rollout requires a separate approval, privacy/security review, retention decision, cost review and rollback plan.

## 8. Required implementation acceptance gates

Implementation may be proposed for approval only when:
- Current main commit and all target files are re-fetched.
- The matching Next.js 16.3.6 documentation has been inspected from the installed package, as required by root `AGENTS.md`.
- The exact Node/runtime constraints and TypeScript settings are confirmed.
- The telemetry adapter and exporter decision are documented without exposing secrets.
- Event schema, metrics, units, labels and error mapping are reviewed.
- Privacy, access, retention and vendor data-processing decisions are approved.
- Unit/integration tests and synthetic fixtures are specified.
- Failure isolation, performance overhead, feature-flag and rollback behaviour are defined.
- No unresolved dependency, schema, migration, provider, quota or production change is hidden inside the scope.

## 9. Explicit exclusions and approvals

This proposal does not authorise:
- Any application source edit, commit or pull request.
- Any dependency installation/update or lockfile change.
- Any Prisma schema, migration or database change.
- Any queue, worker or background processing architecture.
- Any telemetry vendor account connection, SDK export, external data transfer or procurement.
- Any secret access, provider credential creation, quota/plan/billing change.
- Any production or non-production deployment.
- Any live-provider test, load test, benchmark or synthetic traffic execution.
- Any Vercel dashboard-navigation/export attempt.
- Any change to model selection, retries, fallback, timeouts or user-visible behaviour.

**Decision recorded:** the product owner approved I0–I3 on 2026-12-06, conditional on I0 exit checks. I0 is read-only and remains blocked by the environment-isolation and operational safeguards recorded below. I1–I3 must not start until I0 passes. I4 remains outside scope pending SDK usage-metadata verification and separate approval.


## I0 preflight execution — 2026-12-06

**Disposition: PARTIALLY COMPLETE; BLOCKED before implementation.** Read-only GitHub review reconfirmed the source baseline and inspected root `AGENTS.md`, `package.json`, `package-lock.json`, `tsconfig.json`, `next.config.ts`, the five proposed API route files, `lib/gemini.ts`, `lib/prisma.ts`, `lib/extract.ts`, `lib/chunking.ts` and `eslint.config.mjs` on `main`. Current source commit remains `9d1e4a5ff300920fcd28cf28b838cab795c88c8f` at time of review. `next` is pinned to 16.3.6; lockfile records `@types/node` 20.19.43 and Next engine requirement `>=20.9.0`; TypeScript is 5.9.3. `tsconfig` is strict with bundler module resolution. No root `instrumentation.ts`, `middleware.ts`, `proxy.ts`, `vercel.json`, Dockerfile, or existing `lib/observability` path was found at the inspected locations. The GitHub-only review cannot inspect the actual local installed `node_modules/next/dist/docs/` required by root `AGENTS.md`, cannot establish the exact installed Node runtime in the user's environment, and cannot verify the dedicated non-production environment/provider budget/operator. Public Next.js documentation was consulted as supplemental context but does not satisfy the repository's local-doc requirement.

**Stop condition:** do not write code, create an implementation branch, install dependencies, modify configuration or run tests until the version-matched local Next.js guide and runtime/environment preconditions are verified. I1–I3 remain approved in scope but have not started. Existing modified local checkout remains untouched. No production or non-production changes occurred.


## I0 local compatibility evidence update — 2026-12-06

**Disposition: LOCAL RUNTIME AND DOCUMENTATION CHECKS VERIFIED; I0 STILL BLOCKED ON ENVIRONMENT SAFEGUARDS.** The user supplied read-only local PowerShell evidence from `D:\2026 projects\ContractLens-Current`: Node.js `v22.17.0`; installed `node_modules/next/package.json` version `16.3.6`, matching the source lockfile. The version-matched installed Next.js App Router instrumentation guide, instrumentation file-convention guide and Route Handlers guide were inspected. The docs confirm that `register()` runs once per server instance and completes before requests are served; runtime-specific imports should be selected using `NEXT_RUNTIME`; optional `onRequestError()` may be async and must await asynchronous reporting; its error parameter is `unknown`; request headers/path and error metadata must be explicitly allowlisted rather than forwarded wholesale. Route Handlers use Web Request/Response APIs. No dependency or SDK change is required by these documentation findings.

The supplied multi-document stream excerpt shows a stopped/error path that closes the controller and returns before the subsequent message-persistence block. Before I2 implementation, inspect the complete stream lifecycle and distinguish user cancellation, provider failure and normal completion so each terminal measurement closes exactly once and persistence semantics remain unchanged. The supplied compare and research excerpts are narrow code windows, not a complete route re-review.

**Remaining I0 exit requirements:** verify a dedicated isolated non-production environment, its data boundary, provider/resource budget and named operator, and complete the implementation-specific compatibility/rollback record. These are not established by the local runtime/docs output. I1–I3 remain unstarted; no source, dependency, configuration, database, test, environment or deployment changes have occurred. The modified local checkout remains untouched.


## I0 source lifecycle and rollback review — 2026-12-06

Read-only lifecycle review completed against source commit `9d1e4a5ff300920fcd28cf28b838cab795c88c8f`. Reviewed blobs: chat `d0c7850f6b372bc5cf0d8cdc1659b4a03f0063aa`; multi-chat `0756410145732f81e651fee3d7e1f316336ac1a5`; compare `8c56b9843a0ffe597f72b93113c23979258695b5`; research `5ff12a8bca33fea7268d72edad12fcaec08f619c`; upload `b96dadfd60d6871bbece87fa14f6248e81a25de0`; stop endpoint inspected.

### Route lifecycle findings
- **Single chat:** provider/stream exceptions set `isStopped`; a later database stopped-flag check only indirectly distinguishes stop-endpoint action from provider failure. If not explicitly stopped in the database, the route persists a generic interrupted response with `stopped: true` and emits a final event. The stop endpoint separately persists client-supplied accumulated text; the stream then closes without its own final event. No request-abort listener or explicit stream-source cancel handler was found.
- **Multi-chat:** provider exceptions and detected stop both converge on `isStopped`, then close and return before assistant-message update/citation persistence. The stop endpoint can persist stopped content separately; a provider failure may leave the pre-created assistant message blank/unfinalised. Telemetry must record the cause without changing this persistence behaviour; any fix needs separate approval.
- **Research:** `streamClosed` guards sends/close; request abort sets it and checks occur between rounds and after provider awaits. The abort handler does not itself cancel an in-flight `askAgent` call. Failed enqueue also sets `streamClosed`; the listener is removed in `finally`. Avoid double-counting and do not equate client disconnect with provider cancellation.
- **Comparison:** synchronous JSON response, not a streamed route; measure request duration and provider/evidence-verification stages.
- **Upload:** synchronous form parsing/validation, record creation, byte buffering, extraction, chunking and transactional persistence, with early validation/extraction failure responses. Instrument stage timing without altering document state or transaction semantics.

### Implementation-specific compatibility and rollback record (proposed)
- Preserve Next.js 16.3.6 instrumentation contract and locally verified Node.js 22.17.0. Use `NEXT_RUNTIME` guards for runtime-specific imports; do not pull Node-only modules into Edge bundles. Await bounded registration and async error reporting.
- Explicitly allowlist safe metadata. Never export cookies, authorization, secrets, request bodies, document content/names, document/message/chat IDs, raw query strings, or exception text as labels/attributes.
- Telemetry remains optional and failure-isolated: slow/unavailable export must not delay, reject or change application responses, transactions, stream payloads or provider behaviour. No exporter/vendor is selected; external transmission is not authorised.
- Rollback: disable telemetry through one documented switch and revert only dedicated telemetry changes on its implementation branch. The application must continue through a no-op path. Do not revert unrelated application changes, modify schemas/data, or require production configuration changes. Non-production resources/credentials, if later approved, are removed only through owner-controlled procedures.
- Acceptance includes no-op/disabled operation, exporter failure isolation, privacy allowlists, bounded labels, and distinct terminal outcomes for normal completion, provider failure, stop endpoint, request abort and failed stream write. No tests were run in this review.

**I0 disposition:** local runtime/docs and source lifecycle/compatibility/rollback review complete. I0 remains BLOCKED pending verified dedicated non-production environment and data boundary, approved provider/resource budget and named operator. I1–I3 remain unstarted. No source, dependency, configuration, database, environment, test, deployment or production changes occurred; local checkout untouched.


## Vercel remote environment and runtime evidence — 2026-12-06

Read-only Vercel project API inspection was performed for the linked project `contract-lens` under the existing team scope. No decrypted environment values were requested, and no project settings, environment variables, deployments or resources were changed.

### Project, deployment and runtime observations
- The project metadata reports the project Node.js setting as `24.x`. The local PowerShell inspection reported Node.js `v22.17.0`; these are not the same major version. The source `package.json` has no `engines` override, and the inspected Next.js 16.3.6 package declares Node.js `>=20.9.0`. Vercel's official supported-version documentation lists Node.js 24.x as available/default. This establishes project-level runtime selection, not the exact Node.js patch used by a particular deployed function. The implementation compatibility review must account for Node 24.x; no runtime switch or test was performed.
- The Vercel deployment API returned READY records in the Preview-filtered query associated with branch `product/enterprise-platform-vision`, and READY Production records associated with `main`. Preview deployment existence is therefore evidenced. It does not establish data isolation.
- The project reports zero custom environments. The built-in Preview environment exists, but it is not presently evidenced as a dedicated isolated test environment.

### Environment-variable metadata (decrypted values not requested)
The metadata inventory returned separate Preview and Production entries for `GEMINI_API_KEY`; whether their underlying credential values differ is UNKNOWN. `GEMINI_MODEL` has a Production entry only. Three integration-managed database variables—`DATABASE_URL`, `POSTGRES_URL` and `PRISMA_DATABASE_URL`—each have a single environment-variable record targeting both Preview and Production. This means the same configured value for each variable is assigned to both deployment environments; there is no separate Preview database value evidenced. The integration metadata identifies these as integration-managed secrets. No database connection or value comparison was performed.

### I0 implications and remaining gates
- **Preview deployment:** EXISTS.
- **Preview/Production database isolation:** NOT ESTABLISHED; current Vercel metadata shows shared database variable records across both targets. Treat Preview as capable of reaching the Production database until a separate data resource and separate Preview values are established and verified.
- **Gemini credential separation:** UNKNOWN; separate environment entries exist, but secret values were not and must not be exposed for comparison.
- **Provider/resource budget:** UNKNOWN. The application source uses the Google Gemini SDK directly; a Vercel AI Gateway budget would not cap those direct Gemini API calls. A provider-side cap must be confirmed by an eligible account owner/administrator through an authorised provider account.
- **Responsible operator:** UNKNOWN. Environment-variable editor metadata is not evidence of an assigned operational owner, monitoring responsibility or stop authority.
- **Node runtime:** Vercel project setting is 24.x; local runtime is 22.17.0. Preserve both facts and validate implementation compatibility against the Vercel-selected major before code changes.

**Disposition: I0 REMAINS BLOCKED.** The Preview environment is not acceptable for telemetry implementation or test execution while it shares database configuration with Production. Required next evidence is a genuinely separate non-production database/resource and credentials, confirmed distinct Gemini Preview credentials or an approved isolated provider project, explicit aggregate provider/resource caps and stop thresholds, and a named responsible operator. No code, dependency, environment, database, test, deployment or production changes were made. The local modified checkout remains untouched. Vercel dashboard-navigation/export remains closed.

Official runtime reference: https://vercel.com/docs/functions/runtimes/node-js/node-js-versions


## Vercel team ownership clarification — 2026-12-06

A read-only Vercel team-membership query returned exactly one confirmed team member with the `OWNER` role. This establishes a project-team owner, but it does not establish a separately assigned telemetry-validation operator, monitoring coverage, provider-cost responsibility or explicit stop authority. The named operational operator requirement therefore remains **UNKNOWN / NOT SATISFIED** for I0. No member email, account identifier or secret was included in the planning record. No team membership or project settings were changed.

## I0 extended connected-account evidence — 2026-12-06

A further read-only Vercel API pass established:
- The planning branch has no branch-specific environment-variable overrides; it inherits ordinary Preview targets.
- Vercel AI Gateway returned no team, project, member or API-key budgets and no default-covered budgets. This is not a Gemini provider cap; the application uses the Google Gemini SDK directly.
- Project connector and project connector-connection inventories both returned empty lists. No Google Cloud/Gemini provider account connector is available in the connected tool set, so provider project identity, tier, live quotas, billing state, usage and provider spend controls cannot be inspected from the currently connected accounts.
- Separate Preview and Production GEMINI_API_KEY records remain present, but their underlying provider-project identity and credential distinctness are UNKNOWN. No secret was decrypted.
- The Prisma integration configuration reports a Free plan. Its billing snapshot, timestamped 2026-12-06T01:09:33Z, reports 14 operations for the December period and $0.00 charges. This does not reconcile the earlier user-supplied 382-operation observation; retain both as source/time-specific evidence rather than treating 14 as a corrected total.
- Prisma plan metadata conflicts on storage allowance (500 MB in vendor-plan metadata versus 2 GB in billing-plan metadata); the earlier 100,000-versus-200,000 monthly operation allowance discrepancy remains unresolved. These values are not safe test limits.

Google Gemini documentation states that rate limits are applied per project, not per API key, and vary by model and usage tier. Limits include requests per minute, input tokens per minute and requests per day. Separate API-key entries therefore do not establish isolated Preview quotas; a separately governed Google provider project is required for independent quota boundaries.

**I0 remains BLOCKED.** Preview and Production database-variable targets remain shared; provider-project separation and enforceable provider budget remain UNKNOWN; the Vercel AI Gateway budget inventory is empty but inapplicable to direct Gemini calls; and named operator/stop authority remains unverified. I1-I3 have not started. No secrets were decrypted, no source/configuration/database/deployment/test changes were made, and the modified local checkout remains untouched. Vercel dashboard-navigation/export remains closed.


## Gemini provider-project isolation confirmation — 2026-12-06

The user confirmed that the Preview and Production Gemini API keys both belong to the same Google Cloud project: project ID `gen-lang-client-0290302748`, project number `185366950024`. The ID and number refer to the same project. This supersedes the earlier UNKNOWN provider-project identity statement in the Vercel connected-account evidence section. It does not imply that API key values were inspected or decrypted; none were.

**I0 consequence:** Preview and Production share Gemini's project-level quota boundary. Separate API keys or separate Vercel environment-variable records do not provide project-level quota isolation. The earlier gate requiring distinct Preview/Production credentials or an isolated provider project is resolved as follows: the current configuration is confirmed shared and is not acceptable for Preview telemetry validation or synthetic provider traffic. A separate provider project, independently governed credentials, and verified quota/billing controls are required before such validation.

The separate database-isolation gate remains unresolved: `DATABASE_URL`, `POSTGRES_URL` and `PRISMA_DATABASE_URL` each target both Preview and Production. Explicit aggregate resource/provider caps and stop thresholds, plus a named accountable operator with monitoring and stop authority, also remain unverified.

**Disposition:** I0 remains BLOCKED. I1–I3 remain approved in scope but unstarted. No provider project, credential, quota, billing, environment, database, source, dependency, test or deployment changes were made. The modified local checkout remains untouched.
