# ContractLens — Synthetic Capacity Sensitivity Analysis

**Date:** 2026-12-06  
**Status:** Completed analytical pass over synthetic planning inputs; not validated capacity evidence  
**Inputs:** `P0_CAPACITY_WORKLOAD_PROFILES.md` and `P0_CAPACITY_WORKLOAD_SCENARIOS.json`  
**Classification:** `SYNTHETIC_SCENARIO_DERIVATION`  
**Authority:** Planning analysis only. No load test, instrumentation, production sizing, provider change or customer commitment is authorised.

## 1. Executive finding

The illustrative 2-small / 5-mid-sized / 3-enterprise portfolio is strongly enterprise-demand-weighted. Although enterprises are 30% of the modelled organisation count, they account for approximately 85–92% of most typical technical workload totals and approximately 69% of the synthetic onboarding hours and support-ticket volume. This is a consequence of the chosen synthetic assumptions and portfolio mix—not a market forecast or observed customer distribution.

The most sensitive technical inputs are:
1. AI feature-operation volume multiplied by the feature mix and token budget.
2. Document ingestion volume multiplied by pages/document and source-file size.
3. Peak interactive concurrency and the degree to which tenant peaks overlap.
4. Enterprise tenant concentration and per-tenant fairness.

The most sensitive operating inputs are onboarding effort and support-ticket volume, but neither includes handling time, severity, response/resolution targets or staffing coverage. A financial sensitivity ranking cannot be calculated because unit prices, actual provider usage, labour rates and fully loaded operating costs are unavailable.

**No technical, operational or financial ceiling can be calculated from this model. The 12-month acquisition target remains NOT SET.**

## 2. Mixed-portfolio contribution analysis

The following shares are arithmetic contributions from the synthetic 2/5/3 portfolio. They do not represent actual market shares or measured resource consumption.

| Measure | Typical portfolio total | Enterprise contribution | Enterprise share |
|---|---:|---:|---:|
| Provisioned users | 10,280 | 9,000 | 87.5% |
| Active users/day | 2,641 | 2,250 | 85.2% |
| Summed peak concurrency | 491 | 360 | 73.3% |
| Documents/month | 41,120 | 36,000 | 87.5% |
| AI feature operations/day | 10,560 | 9,000 | 85.2% |
| Gross source payload/month | 313.36 GB | 288 GB | 91.9% |
| Support tickets/month | 346 | 240 | 69.4% |
| Onboarding effort | 696 staff-hours | 480 staff-hours | 69.0% |

| Measure | Peak portfolio total | Enterprise contribution | Enterprise share |
|---|---:|---:|---:|
| Provisioned users | 26,550 | 24,000 | 90.4% |
| Active users/day | 6,905 | 6,000 | 86.9% |
| Summed peak concurrency | 1,212 | 900 | 74.3% |
| Documents/month | 135,300 | 120,000 | 88.7% |
| AI feature operations/day | 34,680 | 30,000 | 86.5% |
| Gross source payload/month | 1,561.5 GB | 1,440 GB | 92.2% |
| Support tickets/month | 866 | 600 | 69.3% |
| Onboarding effort | 1,392 staff-hours | 960 staff-hours | 69.0% |

The summed concurrency assumes simultaneous overlap of all per-tenant peak values. It is a stress-model arithmetic sum, not a probability distribution or an observed system-wide concurrency target.

## 3. Low-to-peak sensitivity by segment

The ratios below compare the synthetic Peak input with the synthetic Low input for the same segment. They show how widely the model itself varies; they do not establish real-world elasticity.

| Input | Small law firm | Mid-sized organisation | Large enterprise |
|---|---:|---:|---:|
| Documents/month | 7.5× | 10× | 13.3× |
| Gross source payload/month | 18.75× | 26.7× | 32× |
| AI feature operations/day | 18× | 18× | 25× |
| Peak concurrent users | 6× | 7.5× | 6× |
| Support tickets/month | 8× | 6.25× | 6.67× |
| Onboarding staff-hours | 2× | 3.33× | 4× |

### 3.1 Document processing implication

Pages per document also rise between Low and Peak. Combining documents/month × pages/document gives the following synthetic monthly page volumes:

| Segment | Low pages/month | Typical pages/month | Peak pages/month |
|---|---:|---:|---:|
| Small law firm | 400 | 2,100 | 7,500 |
| Mid-sized organisation | 9,000 | 45,000 | 180,000 |
| Large enterprise | 120,000 | 720,000 | 3,200,000 |
| **2/5/3 portfolio** | **405,800** | **2,389,200** | **10,515,000** |

Portfolio page totals are derived from the synthetic segment counts and assumptions. They are not extracted-page measurements, OCR throughput, worker capacity or queue targets. Page count, file size, document format, extraction complexity, retries and synchronous request handling can affect resource demand differently; those effects are not modelled here.

## 4. AI feature-mix sensitivity

The weighted token budget is 6,400 input and 1,400 output tokens per feature operation. Operation share alone is not a sufficient proxy for provider load:

| Feature | Operation share | Share of weighted input tokens | Share of weighted output tokens |
|---|---:|---:|---:|
| Single-document Q&A | 70% | 43.75% | 50.00% |
| Multi-document Q&A | 15% | 28.13% | 21.43% |
| Comparison | 10% | 12.50% | 14.29% |
| Research | 5% | 15.63% | 14.29% |

A 5% research-operation share contributes about 15.6% of the weighted input-token budget under the assumed per-operation envelope. Multi-document Q&A contributes about 28.1% of input tokens at a 15% operation share. Changes in source-set size, research rounds, tool calls, prompt overhead, retries, fallback and provider tokenisation can change actual API demand materially.

Therefore:
- Measure feature-level operation counts and actual provider calls separately.
- Capture input/output usage per provider call and aggregate it to the user-initiated feature operation.
- Record selected model, retries, fallback, cancellation, latency, errors and cost attribution.
- Validate burst rates (requests/minute and tokens/minute), not just daily totals.
- Do not use the weighted planning budget to infer Gemini quota sufficiency or spend.

## 5. Dominant bottlenecks and evidence status

| Area | Sensitivity signal from the synthetic model | What must be measured/verified before a ceiling is possible | Current conclusion |
|---|---|---|---|
| AI provider | 18–25× Low-to-Peak operations; token load depends strongly on feature mix and retry/fallback behaviour | Actual model; RPM/TPM/RPD and concurrency quotas; per-call tokens; latency/error/retry/fallback; prices and billing | Likely major constraint; actual headroom and cost UNKNOWN |
| Document ingestion/extraction | 7.5–13.3× document count and 18.75–32× source payload; up to 10.515m synthetic portfolio pages/month at Peak | Upload bursts, pages/file, type/size, extraction time, memory/CPU, failures/retries, backlog and drain rate | Likely major constraint; throughput and queue capacity UNKNOWN |
| Runtime/API | 6–7.5× concurrency increase; enterprise tenants dominate active users | Per-route request rate, p50/p95/p99 latency, concurrency, CPU/memory, throttling, cold starts, errors and per-tenant fairness | Cannot size from route-limited dashboard evidence |
| Database | High tenant/document concentration; source model has no validated workload-to-query mapping | Connections/pool saturation, query latency distributions, lock/contention, operation volume, storage and tenant-heavy queries | Prisma observations do not establish sustainable throughput |
| Storage/network | Enterprise accounts for 91.9–92.2% of gross source payload in the portfolio | Actual source + extracted/derived/index/backup storage, retention, deletion, replication, download/export egress and prices | Gross source payload is not total or billable storage |
| Identity | Provisioned-user totals rise to 26,550 in the synthetic peak portfolio | MAU, auth peaks, SSO connections, directory sizes, SCIM events and provider limits | Provider and workload limits UNKNOWN |
| Support/onboarding | Enterprises account for 69% of tickets and onboarding effort; peak portfolio models 866 tickets/month and 1,392 onboarding hours | Ticket severity, handling minutes, repeat contacts, response/resolution objectives, coverage, training and fully loaded labour | Operational capacity cannot be inferred from ticket counts alone |
| Audit/governance | Not quantitatively parameterised in the current synthetic JSON | Events by type, write rate, query/export load, retention, integrity checks and storage cost | Material missing workload dimension |
| Financial | No prices, actual unit consumption or labour rates in the model | Provider invoices/prices, infrastructure/identity/storage/egress, support and onboarding labour, compliance and contingency | No defensible financial sensitivity or margin calculation |

## 6. Financial sensitivity: deliberately not monetised

No monetary scenarios are produced. The model does not contain verified:
- AI model price, effective model, cached-token pricing, retry/fallback multipliers or actual usage.
- Runtime/compute price and billable execution distribution.
- Database plan allowance applicable to this resource, overage pricing or query mix.
- Storage, backup, retention, replication and egress unit prices.
- Identity-provider MAU, SSO/SCIM or enterprise contract pricing.
- Support handling time, staffing cost, coverage or onboarding labour rates.
- Security/compliance, insurance, customer assurance or incident-response costs.

A future financial model should calculate per-segment contribution margin and blended portfolio economics from measured or written-price inputs. At minimum it should distinguish recurring per-tenant cost, per-active-user cost, per-document/page cost, per-AI-operation cost, onboarding one-off cost, support cost and shared platform overhead. Do not invent unit prices or use public list prices as actual contracted rates without recording the source and date.

## 7. Sensitivity priorities

**Priority 1 — AI demand and feature mix.** The model's 18–25× Low-to-Peak operation range, combined with materially different per-feature token budgets, makes actual provider calls, token use, retries, fallback and request/token burst rates essential.

**Priority 2 — document ingestion and processing.** Enterprise page and payload concentration is the strongest storage/processing signal. Measure upload burst, extraction work, processing time, failure/retry behaviour and backlog recovery by file type and size.

**Priority 3 — concurrency and tenant fairness.** Validate realistic overlap across tenants and routes. The summed 1,212 Peak concurrency is only a synthetic stress case. Measure whether one tenant can degrade others and identify the first saturated shared resource.

**Priority 4 — support and onboarding throughput.** Ticket counts and staff-hours need handling-time, severity, repeat-contact, coverage and service-objective evidence before staffing capacity or service promises can be derived.

**Priority 5 — storage, identity, audit and egress.** These dimensions are under-parameterised in the current model and need explicit measurement/price inputs rather than extrapolation from source-file payload alone.

## 8. Validation design gates (not authorisation to execute)

Before a non-production load test is proposed for approval:
1. Reconcile the scenario inputs and choose explicit tenant/feature mixes, burst shapes and concurrency overlap.
2. Obtain verified provider quotas, plan allowances, prices and safe test-environment limits.
3. Define data-safe synthetic fixtures, tenant isolation checks, observability, success thresholds, abort thresholds and cleanup.
4. Separate interactive traffic from background ingestion, AI provider calls, retries and recovery/backlog-drain work.
5. Test mixed-tenant fairness and dependency degradation only within an approved isolated environment.
6. Obtain separate explicit product-owner approval for the test plan and execution.

A telemetry design proposal should specify required event fields, privacy/redaction, retention, sampling, metric cardinality, tenant attribution, failure modes and operational ownership. It must be reviewed before any implementation. The Vercel dashboard-navigation/export attempt remains closed; do not reopen it under this task.

## 9. Decisions and status

- Synthetic inputs remain `SYNTHETIC_PLANNING_ASSUMPTIONS`; none were promoted to measured evidence.
- No capacity ceiling, quota sufficiency, customer count, SLA, service objective, price, margin or 12-month acquisition target is approved.
- Technical, operational and financial ceilings remain **NOT SET**.
- Non-production load testing, telemetry implementation, production tests, plan/quota changes, procurement, provider changes, source changes and deployment remain **NOT AUTHORISED**.
- Next bounded planning activity: prepare a telemetry and non-production validation design for separate review/approval, using the priorities above and existing evidence constraints.
