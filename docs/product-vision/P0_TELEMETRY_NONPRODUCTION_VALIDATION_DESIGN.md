# ContractLens — Telemetry and Non-Production Validation Design

**Date:** 2026-12-06  
**Status:** Approved design baseline (2026-12-06); implementation and execution remain separately unauthorised  
**Scope:** P0 capacity evidence, telemetry requirements and isolated non-production validation  
**Inputs:** `P0_CAPACITY_WORKLOAD_PROFILES.md`, `P0_CAPACITY_WORKLOAD_SCENARIOS.json`, `P0_CAPACITY_SENSITIVITY_ANALYSIS.md`, supplied Gemini/Prisma/Vercel observations, and read-only source review.

## 1. Purpose and decision boundary

This proposal defines the minimum evidence needed to replace unvalidated workload assumptions with defensible measurements, and a gated method for validating representative mixed-segment workloads in an isolated non-production environment.

It does not approve or implement telemetry, modify application code, introduce dependencies, create queues/workers, change database schemas, connect providers, read secrets, change quotas/plans/billing, provision infrastructure, run tests, or deploy. Every implementation and execution stage requires separate explicit approval.

The existing Vercel dashboard-navigation/export investigation remains closed. Do not repeat dashboard navigation or export attempts under this proposal. Use already supplied evidence and supported read-only evidence channels only.

## 2. Evidence classes

Every recorded value must carry one of these classifications:

- **MEASURED:** produced by an identified instrument in a named environment and time window, with units, sample count and collection method.
- **CUSTOMER_PROVIDED:** supplied by an identified customer or authorised representative, with the period and whether observed or estimated recorded.
- **SYNTHETIC:** generated fixture or workload assumption, including the source model/version.
- **UNVERIFIED:** displayed or inferred value whose meaning, completeness, sampling or provenance is insufficient.
- **UNKNOWN:** no evidence currently available.

Never silently promote SYNTHETIC, UNVERIFIED or UNKNOWN to MEASURED. Preserve source, owner, collection time, measurement period, environment, units, sample count, distribution, exclusions, confidence and transformation lineage. Store raw observations separately from derived aggregates.

## 3. Telemetry objectives and measurement domains

The objective is to explain demand, service behaviour, resource consumption, tenant fairness, failure/recovery and cost—not merely to collect high-cardinality logs.

| Domain | Required measurements | Primary dimensions |
|---|---|---|
| HTTP/API | Request count, rate, in-flight requests, duration p50/p95/p99, status/error class, timeout/cancellation | Route template, method, environment, release, feature |
| AI/provider | Feature operations, provider calls, input/output tokens when returned, model identifier, latency, retry/fallback count, throttling/error class, cancellation, estimated/actual billed units when available | Feature, provider, model, environment, outcome |
| Document ingestion | Upload count/bytes/pages, file-type class, extraction/chunking duration, outcome, retry count, synchronous request occupancy | Processing stage, file-size/page-count bucket, file-type class |
| Database | Operation/query count, duration distributions, connection/pool utilisation and wait, transaction/lock timeouts, errors, storage and egress | Operation class, route/feature, environment; avoid raw SQL and identifiers |
| Runtime | CPU, memory, execution duration, cold starts, throttling, concurrency and platform error classes | Function/route, region, deployment, environment |
| Storage/network | Source and derived bytes, object count, retention/deletion, downloads/exports, egress | Storage class, environment, tenant pseudonym only in access-controlled analytics |
| Identity | Authentication outcomes/rates, session lifecycle, SSO/SCIM event counts and latency if implemented | Provider class, event type, outcome; never credentials or assertions |
| Audit/governance | Event counts by approved event type, write failures, query/export activity, integrity-check outcomes | Event type, environment, outcome |
| Operations | Onboarding hours by activity, ticket arrival/closure, severity, handling time, reopen/repeat rate, escalation and coverage | Segment, support category, severity; no contract contents |
| Economics | Provider usage units, invoices/prices with source/date, infrastructure/storage/egress costs, support and onboarding labour | Segment, feature, cost category, billing period |

Current source review found upload extraction/chunking/persistence performed synchronously in the inspected upload handler and did not evidence a durable queue/worker. Telemetry must therefore measure the existing request lifecycle accurately; it must not assume queue depth, worker throughput or backlog-drain metrics exist. Queue metrics become applicable only if a separately approved architecture introduces a queue.

## 4. Event and metric design

### 4.1 Common event envelope

Proposed structured event fields:

- `event_name`, `event_version`, UTC timestamp and elapsed duration.
- Environment, deployment/release identifier, service, route template and feature.
- Outcome class and bounded error category; correlation/trace identifier.
- Pseudonymous organisation/tenant key only where required for fairness and cost attribution, protected by access controls and retention.
- Workload class (low/typical/peak or approved test-case ID) for synthetic test runs.
- Measurement source, instrumentation version and sampling indicator.

Do not place document text, extracted passages, prompts, model responses, citations, filenames, email addresses, user names, raw tenant IDs, access tokens, API keys, connection strings, session cookies, SSO assertions or other secrets in telemetry. Do not use raw request URLs where they may contain identifiers; use route templates. Do not capture request/response bodies by default.

### 4.2 Metrics versus events

Use low-cardinality counters, gauges and histograms for aggregate service behaviour. Use structured events only for lifecycle transitions and diagnostic context that cannot be represented by metrics. Keep metric labels bounded: route template, method, feature, provider/model class, environment, outcome, region and file-size/page-count buckets.

Do not use user ID, document ID, chat ID, request ID, email, arbitrary exception text, raw URL, tenant ID or unbounded customer-supplied values as metric labels. Correlation identifiers belong in access-controlled traces/logs, not metric dimensions. Tenant attribution, if approved, should use a keyed pseudonym with restricted access and a documented rotation/retention policy.

### 4.3 Sampling and completeness

- Counters and security-relevant lifecycle outcomes should not be sampled in a way that silently loses totals.
- High-volume traces may be sampled only with recorded sampling probability and a strategy that preserves error/slow-request traces.
- Record dropped telemetry, exporter failures and buffer saturation as separate health signals.
- A telemetry outage must not block core document or chat operations by default; do not create a hidden dependency on an observability vendor.
- Any audit event required by D-022 is not replaceable by sampled operational telemetry. The authoritative audit ledger and operational telemetry have distinct purposes and retention.
- Sampling, buffering, retry and fail-open/fail-closed behaviour must be reviewed for privacy, cost, reliability and security before implementation.

## 5. Privacy, access, retention and ownership

1. Collect the minimum metadata needed to answer the capacity and reliability questions.
2. Separate operational telemetry from authoritative audit records and from customer content.
3. Restrict raw event/trace access to named operational roles; tenant-level attribution requires a documented business purpose and least-privilege access.
4. Use pseudonymous tenant keys where tenant fairness/cost attribution is necessary. Keep re-identification mapping outside the telemetry store and separately controlled.
5. Redact secrets and personal data before export; test redaction with synthetic fixtures.
6. Proposed default operational telemetry retention is **30 days**, subject to privacy/security review and approved provider limits. This is a proposal, not an adopted policy. The D-022 authoritative audit retention defaults remain separate and are not changed by this proposal.
7. Any external telemetry provider requires due diligence for data processing, residency, access, subprocessors, retention, deletion, export and incident handling before connection.
8. Assign explicit owners for instrumentation, telemetry operations, privacy review, security review, incident response and cost review before implementation.

## 6. Evidence sources and known gaps

| Area | Existing evidence | Gap / next evidence source |
|---|---|---|
| Gemini | Supplied 28-day API snapshot: 15 requests, 9,842 input tokens, 4,595 output tokens; model panel shows Gemini 3.5 Flash Lite | No reliable per-feature token/call mapping, burst quota, latency distribution, retry/fallback accounting, deployed primary model or cost reconciliation |
| Prisma Postgres | Supplied 382 operations and 0.27 MiB project egress; displayed storage rounds to 0.00 GiB | Allowance conflict (100,000 vs 200,000), no query distribution, connection saturation, representative peak concurrency or precise storage |
| Vercel | Route-limited `/api/documents` readings only | Project-wide metrics and chat/multi-chat route performance remain unknown; dashboard-navigation/export closure stands |
| Application | Source review found no structured token accounting or general request/concurrency telemetry; inspected upload path is synchronous | No app-level trace correlation, feature-operation accounting, page/byte timing breakdown or reliable provider-call accounting |
| Operations | Synthetic onboarding hours and support-ticket counts | No observed ticket severity/handling time, staffing coverage, response/resolution data or onboarding time study |
| Storage/audit/identity | Qualitative requirements and synthetic source payload | Derived storage, audit event rates, identity/SSO/SCIM usage, retention and egress costs not measured |

Do not interpret missing dashboard rows, `No data available`, `Waiting for activity`, rounded storage, 0 ms display values or connector/API access failures as zero usage, zero errors, zero latency or absence of findings.

## 7. Non-production validation architecture and safeguards

Any future test must use a dedicated isolated non-production environment, not Production and not a shared environment containing customer data. It must have explicit resource limits, test-only credentials, synthetic documents and synthetic identities, separate provider credentials/quotas where approved, and a documented teardown procedure.

Before execution, verify:
- Environment isolation from production data, secrets, databases, storage buckets, queues and user sessions.
- Synthetic test documents contain no real personal, confidential or customer information.
- Test accounts cannot access production or other tenants.
- Provider test spend and request/token ceilings are explicitly approved and enforceable.
- Runtime, database and provider quotas are known for the test environment.
- Observability and alerting work before load is applied.
- A named operator can stop the run and disable generators.
- No test traffic can be sent to real counterparties or external recipients.
- Data retention and cleanup are documented and verified.
- The test does not degrade production resources or consume shared production quotas.

If these conditions cannot be proven, do not run the test.

## 8. Proposed validation sequence

The sequence is intentionally staged; completion of a design stage does not authorise the next stage.

**V0 — Baseline and inventory (read-only).** Consolidate existing evidence, verify environment boundaries and record unknowns. Do not reopen the closed Vercel dashboard pursuit.

**V1 — Telemetry design review.** Approve event definitions, metric names/units, privacy, cardinality, sampling, retention, access, failure behaviour, ownership and cost. No code or configuration changes.

**V2 — Instrumentation implementation proposal.** Only after V1 approval, prepare a separate implementation plan with exact source files/services, test coverage, rollout/rollback and data-processing review. Implementation requires separate explicit approval.

**V3 — Non-production test-plan approval.** Select workload mixes and test shapes from the synthetic model or newly evidenced customer inputs. Define expected outcomes, provider caps, environment limits, safety checks, stop conditions, cleanup and operator. Product-owner approval and separate explicit execution approval are mandatory.

**V4 — Controlled validation.** If separately authorised, run staged tests: smoke/baseline; single-feature profiles; document ingestion; AI feature mix; concurrency and mixed-tenant fairness; bounded burst; dependency degradation/retry; cancellation; recovery and backlog drain only if a queue exists. Keep each stage independently stoppable.

**V5 — Evidence reconciliation.** Compare measured results with input assumptions; record sample size, p50/p95/p99, errors, resource saturation, provider usage, cost, tenant fairness, dropped telemetry and limitations. Re-run only under an approved plan.

**V6 — Capacity decision.** Calculate separate technical, operational and financial ceilings using measured mixed-workload results, verified quotas/prices, approved headroom, service commitments, staffing and unit economics. Only then propose a 12-month acquisition target.

## 9. Workload design matrix

The synthetic 2-small / 5-mid-sized / 3-enterprise portfolio and its low/typical/peak values are candidate inputs only. Product-owner approval is required before formalising them as test cases.

| Test family | Workload dimensions | Evidence sought |
|---|---|---|
| Baseline smoke | One synthetic tenant, minimal document and one feature operation | Correct instrumentation, functional baseline and no cross-environment leakage |
| Feature profiles | Single Q&A, multi-document Q&A, comparison, research separately | Provider calls/tokens, duration, errors, fallback and per-feature resource profile |
| Document processing | Synthetic file type, page-count and byte-size buckets; controlled upload rate | Synchronous request occupancy, extraction/chunking duration, memory, failure and retry |
| Concurrency | Approved concurrent sessions and in-flight requests | Throughput, p50/p95/p99, saturation, throttling and fairness |
| Mixed portfolio | Small, mid-sized and enterprise synthetic tenants with explicitly defined overlap | Shared bottleneck, noisy-neighbour impact and tenant fairness |
| Burst and recovery | Bounded upload/AI bursts, cancellations and controlled dependency errors | Recovery, retries, tail latency, resource release and provider spend |
| Storage/audit | Synthetic growth, approved retention and audit-event fixtures | Source/derived growth, query/export behaviour and integrity |
| Operations | Simulated onboarding/support workflow using synthetic cases | Handling-time distribution, staffing assumptions and escalation workflow |

No numeric pass/fail thresholds are invented here. Before execution, thresholds must be based on approved product requirements, measured baseline, verified provider/environment limits and explicit service commitments. The test plan must distinguish warning thresholds from hard abort thresholds.

## 10. Stop conditions and incident controls

Every test plan must define exact numeric limits before execution. At minimum, abort immediately on:
- Any production endpoint, production credential, customer data or non-test identity being reached.
- Cross-tenant access or data leakage.
- Unexpected external side effects or messages to real recipients.
- Provider spend/request/token ceiling reached or not enforceable.
- Environment quota, connection, memory, CPU or storage safety boundary reached.
- Sustained error/latency degradation beyond the approved test threshold.
- Telemetry loss that prevents the operator from observing safety limits.
- Uncontrolled retry amplification, runaway generators or inability to stop traffic.
- Any unexpected impact to production or shared resources.

The operator must stop generators, revoke test credentials if required, preserve diagnostic metadata without customer content, clean up synthetic resources, document the incident and obtain review before any restart.

## 11. Acceptance criteria for this design

This proposal is ready for product-owner review when:
- Evidence classifications and provenance requirements are clear.
- Required metrics/events and bounded dimensions are defined.
- Privacy, redaction, retention, access and telemetry-failure behaviour are specified.
- Existing evidence sources and gaps are reconciled without reopening closed Vercel navigation.
- Non-production isolation, synthetic data and provider/resource caps are mandatory preconditions.
- Test families, sequence, stop conditions and evidence outputs are defined.
- Implementation and execution approvals are explicitly separate.
- Technical, operational and financial ceilings and the 12-month target remain NOT SET pending evidence.

## 12. Explicit non-authorisations

This proposal does not authorise telemetry or audit implementation, source edits, dependency installation, schema/migration changes, queue/worker introduction, database access or changes, provider/identity connections, secret access, quota or plan changes, billing changes, vendor outreach, procurement, infrastructure provisioning, production configuration, deployment, production load testing or non-production test execution.

**Current disposition:** approved design baseline (2026-12-06); implementation and execution remain separately gated. No instrumentation or load test has been performed.


## Remote environment readiness evidence update — 2026-12-06

Read-only Vercel project inspection found READY Preview deployments and READY Production deployments, but the Preview environment is not presently isolated from Production. The integration-managed `DATABASE_URL`, `POSTGRES_URL` and `PRISMA_DATABASE_URL` entries each target both Preview and Production. No separate Preview database value is evidenced, and the project has no custom environments. Therefore the design's isolated non-production prerequisite is NOT MET. No telemetry test, synthetic traffic or instrumentation work may run in this Preview environment until a separate database/resource and Preview credentials are established and verified.

Separate Preview and Production `GEMINI_API_KEY` entries exist; distinct secret values remain UNKNOWN and were not decrypted. The application calls the Gemini SDK directly, so Vercel AI Gateway budgets do not impose a provider cap on these requests. Provider-side usage/spend limits and an accountable operator with stop authority remain required. Vercel project Node.js selection is `24.x`; local runtime is `22.17.0`; implementation compatibility must account for this difference. This is an evidence update only and does not alter the approved design or authorise infrastructure, environment, provider, test or deployment changes.


## Vercel team ownership clarification — 2026-12-06

A read-only Vercel team-membership query returned exactly one confirmed team member with the `OWNER` role. This establishes a project-team owner, but it does not establish a separately assigned telemetry-validation operator, monitoring coverage, provider-cost responsibility or explicit stop authority. The named operational operator requirement therefore remains **UNKNOWN / NOT SATISFIED** for I0. No member email, account identifier or secret was included in the planning record. No team membership or project settings were changed.
