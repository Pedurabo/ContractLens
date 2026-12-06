# ContractLens — Representative Customer Workload Profiles

**Status:** Planning framework; profile assumptions and numeric values are NOT SET  
**Date:** 2026-12-06  
**Scope:** Capacity planning for small law firms, mid-sized organisations and large enterprises  
**Authority:** Product-planning evidence only. This document does not authorise instrumentation, load testing, infrastructure changes, provider changes, procurement or production activity.

## 1. Purpose and constraints

Define comparable workload profiles before calculating a technical, operational or financial customer ceiling. Profiles must describe the work customers perform, when demand occurs, which platform capabilities are exercised, and what service and support obligations follow.

The product-owner's qualitative priority is:
1. Mid-sized organisations — primary.
2. Large enterprises — primary.
3. Small law firms — secondary, but retained in scope.

These are planning segments, not verified customer behaviour. Every characteristic below is a hypothesis to validate through customer discovery, product evidence or an explicitly approved representative scenario. No customer counts, user counts, document volumes, request rates, concurrency levels, storage amounts, token budgets, response-time targets, support ratios or financial values are assumed.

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

## 5. Cross-segment mixed workload

The capacity model must combine all three segments using an explicitly documented adoption mix and workload correlation. The mix is not yet numerically approved. The product emphasis on mid-sized organisations and large enterprises must inform customer discovery and scenario design, but must not be translated into invented proportions.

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

**Disposition:** Workload profiles are now defined as qualitative hypotheses and a common evidence framework. They are not yet representative, approved numeric workloads. Technical, operational and financial ceilings and the numeric 12-month acquisition target remain NOT SET.

## 8. Explicit non-authorisations

This planning document does not authorise application source changes, instrumentation, dependencies, database/schema/migrations, provider or identity connections, secrets access, quota changes, paid plan upgrades, vendor outreach, procurement, production configuration changes, deployment, production load tests or customer-data processing. Each requires separate explicit approval.
