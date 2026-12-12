# ContractLens — Representative Customer Workload Profiles

**Status:** Synthetic baseline scenarios generated for preliminary planning; not measured or customer-validated  
**Date:** 2026-12-06  
**Scope:** Capacity planning for small law firms, mid-sized organisations and large enterprises  
**Authority:** Product-planning evidence only. This document does not authorise instrumentation, load testing, infrastructure changes, provider changes, procurement or production activity.

## 1. Purpose and constraints

Define comparable workload profiles before calculating a technical, operational or financial customer ceiling. Profiles must describe the work customers perform, when demand occurs, which platform capabilities are exercised, and what service and support obligations follow.

The product-owner's qualitative priority is:
1. Mid-sized organisations — primary.
2. Large enterprises — primary.
3. Small law firms — secondary, but retained in scope.

These are planning segments, not verified customer behaviour. Section 4A now supplies deliberately synthetic numeric scenarios because no customer/pilot data was available. Those values are model inputs only: they are not customer facts, market benchmarks, forecasts, capacity claims, approved service levels or load-test authorisation. Replace or recalibrate them when measured or customer-supplied evidence becomes available.

The supplied Gemini, Prisma and Vercel readings remain low-volume or route-limited observations and cannot calibrate enterprise peak demand. The Vercel dashboard-navigation/export pursuit remains closed. No numeric customer target or capacity promise is approved.

## 2. Segment profiles — qualitative hypotheses

### 2.1 Small law firms — secondary segment

**Likely operating shape to validate**
- A relatively concentrated legal team working across client matters and contract files.
- Document-centric use, with questions and analysis often initiated around an individual matter or agreement.
- Usage may be intermittent and deadline-driven rather than evenly distributed.
- A small number of users may also perform administration, onboarding and access management.
- Limited internal IT capacity may make guided onboarding and responsive support more important.

**Workload behaviours to validate**
- Individual PDF/DOCX uploads and reprocessing.
- Single-document Q&A and citation navigation as the core interaction.
- Comparisons between drafts, counterpart versions or related agreements.
- Research and multi-document questions when a matter requires broader review.
- Matter/deadline-driven bursts, including several users reviewing the same file set.
- Export, retention and audit needs appropriate to the firm's policies and client obligations.

**Evidence still required**
- Active and provisioned users; matter/team structure; concurrent review patterns.
- Documents per matter, file-size/page-count distributions, upload bursts and reprocessing frequency.
- Feature mix across Q&A, multi-document analysis, comparison and research.
- Typical and deadline-period activity, including peak overlap.
- Onboarding time, support contacts, response expectations and willingness/ability to self-administer.
- Retention, export, confidentiality and recovery expectations.

### 2.2 Mid-sized organisations — primary segment

**Likely operating shape to validate**
- Multiple departments or business units using a shared platform under organisation-level governance.
- Legal teams working with procurement, compliance, finance, operations or other contract stakeholders.
- Shared repositories and repeatable contract review processes, with both individual and portfolio-level activity.
- Central administrators managing users, workspaces, policy and reporting.
- Periodic peaks associated with procurement cycles, reporting periods, projects or bulk contract intake.

**Workload behaviours to validate**
- Recurring document ingestion from multiple teams and business units.
- Single-document analysis plus multi-document Q&A, comparison and research across authorised collections.
- Search and retrieval across growing contract repositories.
- Concurrent use by reviewers, business stakeholders and administrators.
- SSO and potentially directory provisioning/synchronisation, subject to customer requirements.
- Regular audit, export, retention, reporting and access-review activity.
- More formal onboarding, training, support and service expectations than a small firm.

**Evidence still required**
- Organisations, workspaces, departments, provisioned users, active-user distribution and concurrent sessions.
- Upload and repository growth by file size, page count, document type and processing state.
- Per-feature activity and source-set sizes, including simultaneous multi-document jobs.
- Batch-ingestion patterns, peak periods, retry/reprocessing behaviour and backlog tolerance.
- Identity connection count, authentication peaks, directory size and provisioning events.
- Audit-event volume, export frequency, retention, support demand and onboarding effort.
- Required availability, response-time objectives, support coverage, backup/restore and recovery expectations.

### 2.3 Large enterprises — primary segment

**Likely operating shape to validate**
- Multiple business units, legal entities, geographies or operating regions with delegated administration.
- Complex role, workspace, data-classification, retention and access-governance requirements.
- Large and continuously growing repositories with multiple concurrent contract workflows.
- Greater likelihood of SSO, directory synchronisation and integrations with document, identity and business systems.
- Formal security review, audit, resilience, privacy, support and contractual service requirements.
- Peaks may be synchronised across teams or driven by enterprise-wide migrations, transactions, renewal cycles or reporting deadlines.

**Workload behaviours to validate**
- Large-scale initial and ongoing document ingestion, including bulk imports and reprocessing.
- Concurrent single-document, multi-document, comparison and research workflows across distinct authorised source sets.
- Portfolio search, reporting, exports and audit queries over large repositories.
- High-concurrency access with strict tenant isolation, per-tenant fairness and predictable performance.
- Identity lifecycle events, SSO connections, directory synchronisation and delegated administration.
- Significant audit retention, legal hold, access review, export governance and evidence preservation.
- Formal onboarding/migration, support escalation, incident communication, recovery and service-level commitments.

**Evidence still required**
- Legal entities, business units, workspaces, user populations, active-user distribution and concurrency by region/team.
- Initial migration size, ongoing ingestion rate, file/page distributions and reprocessing/retry patterns.
- Peak mix and overlap of AI features, repository search, exports, audit queries and background work.
- SSO/SCIM connection and event volumes, identity provider constraints and authentication peaks.
- Tenant isolation, noisy-neighbour controls, regional/data-residency requirements and integration traffic.
- Audit-event rate and retention, storage/egress growth, backup/restore and disaster-recovery objectives.
- Security assurance, onboarding/migration staffing, support coverage, response/resolution commitments and contractual SLA requirements.

## 3. Common workload dimensions and measurement contract

Every segment must be described using the same dimensions so profiles can be compared and combined:

| Dimension | Required observations |
|---|---|
| Organisation shape | Organisations, legal entities, workspaces, departments, regions and delegated administrators |
| Identity | Provisioned users, active users, active-user distribution, sessions, authentication peaks, SSO/SCIM connections and lifecycle events |
| Documents | Uploads, file types, file sizes, page counts, extraction outcomes, chunks, reprocessing, retention and repository growth |
| AI features | Q&A, multi-document analysis, comparison and research requests; source-set size; prompt/input and output tokens; model/fallback use; retries and cancellations |
| Search/retrieval | Search frequency, query complexity, documents/chunks examined, cache behaviour and response distributions |
| Runtime | Requests by route/feature, throughput, concurrency, queue wait, CPU/memory, cold starts, throttling, errors and p50/p95/p99 latency |
| Database | Connections/pool saturation, query count and duration distributions, transactions, locks, storage, egress and tenant-heavy queries |
| Document processing | Processing time by size/type, worker/queue capacity if introduced, backlog age, failures, retries and recovery/drain rate |
| Storage/network | Source and derived storage, growth, retention, downloads, exports, egress and regional replication where applicable |
| Audit/governance | Events by type, write rate, query/export volume, retention, integrity verification and legal holds |
| Operations | Onboarding/migration effort, support ticket rate, severity, response/resolution time, training and on-call coverage |
| Resilience/security | Availability objectives, backup/restore evidence, RPO/RTO, incident handling, isolation, revocation and security-control evidence |
| Economics | Fully loaded infrastructure, AI/provider, identity, storage, egress, support, onboarding and compliance costs |

For each metric, record: segment and scenario; tenant/workspace context; feature/route; measurement period; environment; source; units; sample size; distribution (not just average); low/typical/peak classification; confidence; known exclusions; and evidence owner. Distinguish measured observations, customer-provided estimates, synthetic test inputs and unverified assumptions.

## 4. Scenario definitions

Do not substitute arbitrary percentages or fixed multipliers for evidence. Each segment requires three scenarios:

- **Low / routine:** normal activity observed across representative operating periods.
- **Typical / sustained:** representative recurring workload, including normal overlap between users and features.
- **Peak / burst:** evidenced or explicitly approved stress scenario covering deadline periods, bulk intake, simultaneous analysis, exports or other correlated demand.

For each scenario, capture both per-tenant workload and the aggregate mixed-tenant workload. Identify correlation: several customers may peak at the same time. Do not assume independent or evenly distributed demand without evidence.

## 4A. Synthetic quantitative baseline scenarios — generated 2026-12-06

### 4A.1 Interpretation and confidence

The following values are generated planning assumptions, not supplied by customers, measured in production, derived from market research or validated against provider quotas. They exist to make early architecture and capacity discussions concrete. Confidence in their real-world representativeness is **UNVALIDATED**.

Each row gives a per-organisation scenario. "Low" is a light-use planning case; "Typical" is a sustained planning case; "Peak" is a deliberately demanding burst case. The three columns are not a statistical confidence interval. Peak values are scenario inputs, not a claim that every customer will reach them.

The initial product release has one default workspace per organisation (per D-007); department/business-unit activity in these profiles does not imply multiple workspaces are already available. Enterprise regional/legal-entity complexity is a workload dimension, not proof that current deployment supports regional isolation or data residency.

### 4A.2 Per-organisation workload assumptions

| Segment and measure | Low | Typical | Peak |
|---|---:|---:|---:|
| **Small law firm — provisioned users** | 8 | 15 | 25 |
| Active users/day | 3 | 8 | 15 |
| Peak concurrent interactive users | 1 | 3 | 6 |
| Documents uploaded/month | 20 | 60 | 150 |
| Average pages/document | 20 | 35 | 50 |
| Average source file size | 2 MB | 3 MB | 5 MB |
| AI feature operations/day | 5 | 30 | 90 |
| **Mid-sized organisation — provisioned users** | 100 | 250 | 500 |
| Active users/day | 25 | 75 | 175 |
| Peak concurrent interactive users | 8 | 25 | 60 |
| Documents uploaded/month | 300 | 1,000 | 3,000 |
| Average pages/document | 30 | 45 | 60 |
| Average source file size | 3 MB | 5 MB | 8 MB |
| AI feature operations/day | 50 | 300 | 900 |
| **Large enterprise — provisioned users** | 1,000 | 3,000 | 8,000 |
| Active users/day | 200 | 750 | 2,000 |
| Peak concurrent interactive users | 50 | 120 | 300 |
| Documents uploaded/month | 3,000 | 12,000 | 40,000 |
| Average pages/document | 40 | 60 | 80 |
| Average source file size | 5 MB | 8 MB | 12 MB |
| AI feature operations/day | 400 | 3,000 | 10,000 |

"AI feature operation" means one user-initiated completed Q&A, multi-document Q&A, comparison or research run. It does not mean one model API call: multi-round research, retries, fallback and tool interactions may produce multiple provider calls. The current application does not expose enough telemetry to map these units to provider calls.

### 4A.3 Synthetic AI feature mix and token budgets

Use this initial mix for all three segments until feature-specific evidence exists:

| Feature | Share of AI feature operations | Planning input tokens/operation | Planning output tokens/operation |
|---|---:|---:|---:|
| Single-document Q&A | 70% | 4,000 | 1,000 |
| Multi-document Q&A | 15% | 12,000 | 2,000 |
| Document comparison | 10% | 8,000 | 2,000 |
| Research workflow | 5% | 20,000 | 4,000 |
| **Weighted planning average** | **100%** | **6,400** | **1,400** |

These are budget envelopes per feature operation, not measured Gemini token counts. They exclude any additional model calls caused by research rounds, retries, fallback, prompt overhead not represented in the simplified envelope, and provider-specific tokenisation differences. Do not use them to claim Gemini quota sufficiency or forecast spend.

Implied per-organisation daily token planning volumes at the Typical and Peak operation counts:

| Segment | Typical input/day | Typical output/day | Peak input/day | Peak output/day |
|---|---:|---:|---:|---:|
| Small law firm | 192,000 | 42,000 | 576,000 | 126,000 |
| Mid-sized organisation | 1,920,000 | 420,000 | 5,760,000 | 1,260,000 |
| Large enterprise | 19,200,000 | 4,200,000 | 64,000,000 | 14,000,000 |

### 4A.4 Implied source-document growth

For a simple first-pass source-payload estimate, multiply monthly uploads by average source file size. This excludes database rows, extracted text, chunks, embeddings if introduced, indexes, replicas, backups, derived artefacts, exports, logs and egress. It is not a billable-storage estimate.

| Segment | Low source payload/month | Typical source payload/month | Peak source payload/month |
|---|---:|---:|---:|
| Small law firm | 40 MB | 180 MB | 750 MB |
| Mid-sized organisation | 0.9 GB | 5 GB | 24 GB |
| Large enterprise | 15 GB | 96 GB | 480 GB |

At Typical usage, gross source-payload additions over 12 months, before deletion, retention expiry, compression or deduplication, would be approximately 2.16 GB per small firm, 60 GB per mid-sized organisation and 1.152 TB per large enterprise. These are arithmetic consequences of the synthetic inputs, not measured growth or a storage architecture recommendation.

### 4A.5 Synthetic operating workload assumptions

These operational values are intentionally provisional and must not be presented as staffing standards or service commitments.

| Segment | Onboarding/migration effort per organisation | Support tickets/month at Typical | Support tickets/month at Peak |
|---|---:|---:|---:|
| Small law firm | 8 staff-hours | 3 | 8 |
| Mid-sized organisation | 40 staff-hours | 20 | 50 |
| Large enterprise | 160 staff-hours | 80 | 200 |

Ticket counts do not specify severity, handling time, response target, resolution target, on-call coverage or support staffing. Those require a separately approved service and operating model. No availability, latency, RPO/RTO or contractual SLA values are assumed here.

### 4A.6 Illustrative mixed-segment portfolio

For a repeatable combined-workload model, use this **synthetic portfolio composition**:

- 2 small law firms.
- 5 mid-sized organisations.
- 3 large enterprises.

This is a deliberately chosen modelling mix that gives the two primary segments 8 of 10 organisations. It is not a sales forecast, market-share estimate, customer acquisition target or assertion about the likely customer distribution. Re-run the model with alternative mixes before any capacity decision.

Arithmetic totals for that 10-organisation portfolio:

| Portfolio measure | Typical scenario | Peak scenario |
|---|---:|---:|
| Provisioned users | 10,280 | 26,550 |
| Active users/day | 2,641 | 6,905 |
| Peak concurrent interactive users (sum of per-tenant scenario inputs) | 491 | 1,212 |
| Documents uploaded/month | 41,120 | 135,300 |
| AI feature operations/day | 10,560 | 34,680 |
| AI input tokens/day at weighted budget | 67,584,000 | 221,952,000 |
| AI output tokens/day at weighted budget | 14,784,000 | 48,552,000 |
| Gross source payload/month | 313.36 GB | 1,561.5 GB |

The concurrency sum is a conservative simultaneous-overlap scenario for modelling, not a measured concurrency distribution. The token totals are arithmetic envelopes from the assumed feature mix and token budgets; they are not provider quota or cost estimates. The model intentionally exposes that the synthetic enterprise-heavy portfolio is materially beyond the supplied low-volume Gemini/Prisma observations. It must not be treated as deployable on the current Hobby/Free provider configuration.

### 4A.7 How to use and revise these assumptions

1. Use the tables to identify likely bottlenecks and to design measurement requirements—not to certify current capacity.
2. Keep each input tagged `SYNTHETIC`, with this document as its source and 2026-12-06 as its creation date.
3. Change a value only by recording the reason, owner, source, date, old value, new value and whether the replacement is measured, customer-provided, or still synthetic.
4. Run sensitivity analysis on the mixed-segment portfolio (especially enterprise concurrency, document ingestion, AI operations and feature mix) rather than assuming this single composition is definitive.
5. Do not convert token budgets into spend until actual model, price, caching, retries, fallback and usage accounting are verified.
6. Do not use the synthetic portfolio to set customer commitments, acquisition targets, provider quota requests or production sizing.
7. Non-production load testing still requires a separate explicit approval, a test design, stop conditions and safe test data. No load test is authorised by this planning model.

## 5. Cross-segment mixed workload

The capacity model must combine all three segments using an explicitly documented adoption mix and workload correlation. The 2/5/3 portfolio in Section 4A is a synthetic modelling mix only; it is not an approved adoption forecast. The product emphasis on mid-sized organisations and large enterprises informs this illustrative mix, but actual adoption proportions remain unknown.

Evaluate:
- Shared runtime and database contention.
- AI provider quotas, throughput, model fallback and cost under correlated demand.
- Document ingestion and processing backlog.
- Storage and egress growth.
- Identity provider limits and authentication peaks.
- Audit write/query/export load.
- Per-tenant fairness and noisy-neighbour isolation.
- Onboarding, migration, support and incident-response capacity.
- Service-level and resilience commitments.
- Fully loaded contribution economics and cash/budget constraints.

The sustainable ceiling is the tightest binding constraint after approved headroom and service commitments are applied. Report separately:
1. Technical ceiling.
2. Operationally supportable ceiling.
3. Financially supportable ceiling.
4. Proposed 12-month acquisition target.

The fourth is a commercial decision constrained by the first three; it is not automatically equal to any one ceiling.

## 6. Evidence and validation sequence

1. **Customer discovery:** collect validated workflow descriptions and low/typical/peak periods for each segment. Record who supplied each assumption and whether it is observed or estimated.
2. **Read-only baseline:** use already available provider reports, current architecture and existing logs. Do not reopen the closed Vercel dashboard-navigation/export pursuit.
3. **Profile approval:** present the three profiles and the proposed mixed-segment scenario to the product owner for approval before treating assumptions as test inputs.
4. **Measurement design:** identify missing request, latency, concurrency, token, database, processing, queue, storage, audit, support and cost measurements. If new telemetry is needed, submit a separate design proposal for explicit approval.
5. **Isolated validation:** only after separate approval, define non-production load tests, data safety, workload realism, limits, monitoring, stop conditions and rollback. No production load test is authorised.
6. **Bottleneck analysis:** measure technical, operational and financial constraints independently; validate failure, retry, recovery, fairness and headroom.
7. **Target decision:** set a numeric acquisition target only after the sustainable mixed-segment envelope, unit economics, budget and service commitments are approved.

## 7. Current evidence boundary

- Gemini: supplied 28-day API totals are observed consumption only; no peak quota, per-feature token distribution, latency/error distribution or provider cost is established.
- Prisma: supplied operation totals indicate low observed activity; query latency, connection saturation, peak concurrency, precise storage and the 100,000-versus-200,000 operation allowance discrepancy remain unresolved.
- Vercel: available evidence is route-specific and incomplete; project-wide requests, concurrency, overall latency and external API activity remain unknown. Dashboard navigation/export pursuit is closed.
- Application source review found no structured token, request-duration, concurrency or workload-size telemetry in the inspected source. Upload extraction/chunking/persistence is synchronous in the inspected handler; no durable queue/worker was evidenced there.
- Onboarding/support throughput, service commitments, resilience performance and fully loaded unit economics are not established.

**Disposition:** Qualitative segment profiles and explicitly synthetic low/typical/peak numeric scenarios are now documented. The numeric inputs are usable for preliminary sensitivity analysis and workload-design discussion only; they are not measured or customer-validated workloads, not load-test approval and not a capacity certification. Technical, operational and financial ceilings and the numeric 12-month acquisition target remain NOT SET.

## 8. Explicit non-authorisations

This planning document does not authorise application source changes, instrumentation, dependencies, database/schema/migrations, provider or identity connections, secrets access, quota changes, paid plan upgrades, vendor outreach, procurement, production configuration changes, deployment, production load tests or customer-data processing. Each requires separate explicit approval.


## 4A.8 Sensitivity-analysis result — 2026-12-06

The first synthetic sensitivity pass is recorded in `P0_CAPACITY_SENSITIVITY_ANALYSIS.md` with machine-readable derived results in `P0_CAPACITY_SENSITIVITY_ANALYSIS.json`. In the illustrative 2-small / 5-mid-sized / 3-enterprise portfolio, the three enterprise tenants contribute approximately 85–92% of typical/peak technical workload totals and approximately 69% of synthetic onboarding effort and support-ticket volume. Low-to-peak source-payload multipliers range from 18.75× to 32×; AI feature-operation multipliers range from 18× to 25×. The feature mix means operation counts alone do not represent token load: the assumed 5% research share contributes approximately 15.6% of weighted input tokens.

These are arithmetic consequences of unvalidated synthetic inputs, not measured demand, market share, provider sufficiency, capacity or cost. Technical, operational and financial ceilings and the 12-month acquisition target remain NOT SET. Financial sensitivity is deliberately not monetised because verified unit prices and fully loaded operating costs are absent. No load test or telemetry implementation is authorised.
