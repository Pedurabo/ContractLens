# ContractLens — Customer and Identity-Population Forecast

**Status:** APPROVED BASE-CASE PLANNING ASSUMPTIONS — product owner approval recorded 2026-12-06; conservative/stretch cases remain unapproved sensitivities  
**Forecast horizon:** 12 months from 2026-12-06 to 2027-12-05  
**Planning branch:** `product/enterprise-platform-vision`  
**Related decisions:** P1-A, D-020 / IDP-12; `P1_A_PROVIDER_COMMERCIAL_WORKLOAD_ASSUMPTIONS.md`; `P1_A_PROVIDER_COMMERCIAL_NUMERIC_ASSUMPTIONS_SCHEDULE.md`  
**Authority:** Internal scenario planning only. This document is not a customer commitment, sales pipeline, market benchmark, measured workload, capacity certification, revenue forecast, provider quote quantity, or approval to onboard customers, contact vendors, procure services, change infrastructure, implement features, or access production customer data.

## 1. Executive forecast

The product-owner's approved commercial direction is to prioritise mid-sized organisations and large enterprises, retain small law firms as a secondary segment, and pursue the greatest customer volume that can be served sustainably rather than impose an arbitrary organisation-count cap.

The repository does not contain a verified sales pipeline, signed customer commitments, measured customer identity population, or validated acquisition conversion rates. A numerical forecast therefore has to be a transparent planning scenario, not a factual statement about customers already acquired.

This draft proposes three 12-month acquisition scenarios:

| Scenario | Small law firms | Mid-sized organisations | Large enterprises | New customer organisations |
|---|---:|---:|---:|---:|
| Conservative | 2 | 1 | 0 | **3** |
| Planning / base | 2 | 4 | 1 | **7** |
| Stretch | 3 | 7 | 2 | **12** |

The product owner approved the base case on 2026-12-06 for internal commercial planning. It is not a claim that seven customers are in the pipeline or a sales commitment. The conservative and stretch cases remain unapproved sensitivities, not capacity promises. The sustainable customer ceiling remains **NOT ESTABLISHED** and must be calculated from demonstrated technical, operational, financial, security and recovery constraints.

## 2. Evidence classification

### 2.1 Repository-supported facts and approved direction

- Mid-sized organisations and large enterprises are the primary commercial segments; small law firms are secondary.
- The initial product model uses one default workspace per organisation.
- Customer organisations, provisioned identities, billable MAU, SSO connections and SCIM connections are distinct quantities and must not be collapsed.
- Enterprise SSO and SCIM are likely to be more relevant to mid-sized and large organisations, but adoption is customer-specific.
- The approved product-owner direction is capacity-led: maximise the number of customers that can be sustainably served, with headroom and without weakening mandatory controls.
- The current GitHub source baseline does not evidence an implemented application-level identity, organisation, membership or tenant-ownership model in the inspected Prisma schema/routes. Enterprise multi-customer onboarding is therefore gated on the required identity and tenant-isolation foundations.

### 2.2 Proposed assumptions in this draft

All numerical acquisition counts, per-organisation identity sizes, active-user ratios, feature-attachment assumptions and timing below are generated planning assumptions. They are not derived from signed contracts, customer interviews, a qualified CRM pipeline, market research, production telemetry or a demonstrated operating capacity.

Confidence in the numerical representativeness is **LOW / UNVALIDATED**. Their purpose is to give the first commercial planning exercise explicit, reviewable numbers that can later be replaced by actual evidence.

## 3. Acquisition scenarios

### 3.1 Segment mix

| Segment | Conservative | Base | Stretch | Rationale |
|---|---:|---:|---:|---|
| Small law firms | 2 | 2 | 3 | Secondary entry segment; smaller onboarding scope |
| Mid-sized organisations | 1 | 4 | 7 | Primary segment; strongest base-case emphasis |
| Large enterprises | 0 | 1 | 2 | Primary segment, but longer security/procurement/onboarding path |
| **Total** | **3** | **7** | **12** | New organisations acquired during the horizon |

The base case deliberately weights mid-sized organisations most heavily while allowing one large-enterprise acquisition as a conditional upside within the planning case. It does not assume that large-enterprise procurement will complete on a fixed timetable.

### 3.2 Illustrative acquisition phasing

The forecast horizon is divided into four successive three-month periods. The phasing is conditional on identity/tenant foundations, security controls, onboarding procedures and support readiness being completed before the relevant customer is accepted.

| Period | Conservative additions | Base additions | Stretch additions |
|---|---|---|---|
| Months 1–3 | 0 | 0 | 1 small law firm |
| Months 4–6 | 1 small law firm | 1 small law firm | 1 small law firm, 2 mid-sized |
| Months 7–9 | 1 small law firm | 1 small law firm, 2 mid-sized | 1 small law firm, 2 mid-sized, 1 enterprise |
| Months 10–12 | 1 mid-sized | 2 mid-sized, 1 enterprise | 3 mid-sized, 1 enterprise |
| **12-month total** | **2 small, 1 mid-sized** | **2 small, 4 mid-sized, 1 enterprise** | **3 small, 7 mid-sized, 2 enterprise** |

Months 1–3 carry no base-case customer acquisition because the current source baseline does not evidence the identity/tenant foundation required for safe multi-customer operation. The stretch case includes one small-firm onboarding in this period only as an explicitly conditional early pilot; it must not proceed unless the same mandatory controls are demonstrated. The schedule is a planning sequence, not a delivery commitment.

## 4. Identity-population assumptions

The following per-organisation figures are approved base-case commercial sizing assumptions for this forecast only. They are intentionally separate from the P0 synthetic capacity profiles and must not be copied into P0 or represented as measured customer behaviour.

| Segment | Provisioned human identities per organisation | Forecast MAU per organisation | Implied MAU / provisioned ratio |
|---|---:|---:|---:|
| Small law firm | 8 | 5 | 62.5% |
| Mid-sized organisation | 60 | 36 | 60% |
| Large enterprise | 250 | 125 | 50% |

Definitions for this model:

- **Provisioned identities:** distinct human identities with an active ContractLens organisation membership at the forecast snapshot. Pending invitations, deleted/suspended memberships, external counterparties without ordinary membership, service identities and platform operators are excluded.
- **MAU:** distinct human users who perform at least one qualifying authenticated ContractLens application activity during a calendar month. This is a ContractLens planning definition, not a provider's billable-MAU definition.
- **Unique people:** a person who belongs to more than one customer organisation is counted once per organisation in tenant-level workload totals, but must be deduplicated for any platform-wide unique-human report. Provider billing treatment must be confirmed separately.
- **SSO/SCIM:** connections are counted independently from users. A connection is not a user and one customer may ultimately require more than one connection; this first model assumes one production connection per adopting customer until customer topology is known.

## 5. Calculated 12-month identity forecast

Applying the per-organisation assumptions to the acquisition scenarios gives:

| Measure at month 12 | Conservative | Base | Stretch |
|---|---:|---:|---:|
| Customer organisations | 3 | 7 | 12 |
| Provisioned human identities | **76** | **506** | **944** |
| ContractLens MAU | **46** | **279** | **517** |
| Provisioned identities not active in the MAU month | 30 | 227 | 427 |

Calculation:

- Conservative provisioned = (2 × 8) + (1 × 60) + (0 × 250) = **76**.
- Conservative MAU = (2 × 5) + (1 × 36) + (0 × 125) = **46**.
- Base provisioned = (2 × 8) + (4 × 60) + (1 × 250) = **506**.
- Base MAU = (2 × 5) + (4 × 36) + (1 × 125) = **279**.
- Stretch provisioned = (3 × 8) + (7 × 60) + (2 × 250) = **944**.
- Stretch MAU = (3 × 5) + (7 × 36) + (2 × 125) = **517**.

These are end-of-horizon snapshots, not annual average users, cumulative sign-ins, authentication transactions or a forecast of provider-billable MAU. They exclude any opening customer population because the repository does not establish one. The figures therefore describe only the proposed new-customer cohort; they must not be interpreted as the total ContractLens population.

## 6. Enterprise identity feature attachment

For an initial comparison model, use the following provisional attachment assumptions:

| Segment | SSO adoption assumption | SCIM adoption assumption |
|---|---:|---:|
| Small law firms | 0% | 0% |
| Mid-sized organisations | 50% | 25% |
| Large enterprises | 100% | 100% |

Applying whole-customer rounding to the segment counts gives:

| Measure at month 12 | Conservative | Base | Stretch |
|---|---:|---:|---:|
| SSO-enabled organisations / production connections | 0 | 3 | 6 |
| SCIM-enabled organisations / production connections | 0 | 2 | 4 |

The one-connection-per-adopting-customer assumption is an approved base-case planning placeholder. It does not establish provider pricing, protocol mix, environment separation, multiple-domain topology, SCIM directory size, sync-event volume or actual customer requirements. Provider quote normalisation still requires separate outreach authorisation and reconciliation of each provider's billing definitions.

## 7. Base-case ramp checkpoints

The base-case customer and identity ramp is:

| Checkpoint | Cumulative small firms | Cumulative mid-sized | Cumulative enterprises | Organisations | Provisioned identities | MAU |
|---|---:|---:|---:|---:|---:|---:|
| End months 1–3 | 0 | 0 | 0 | 0 | 0 | 0 |
| End months 4–6 | 1 | 0 | 0 | 1 | 8 | 5 |
| End months 7–9 | 2 | 2 | 0 | 4 | 136 | 82 |
| End months 10–12 | 2 | 4 | 1 | 7 | 506 | 279 |

These checkpoints are cumulative new-customer cohort estimates. The month 1–3 zero is a conditional planning gate, not evidence that ContractLens has no existing users or customers.

## 8. Capacity and readiness constraints

The acquisition scenario is not the sustainable capacity ceiling. The ceiling remains unknown until the following are measured or otherwise demonstrated:

1. Identity provider and application tenant limits, including SSO/SCIM connection and lifecycle throughput.
2. Peak and sustained MAU, concurrent sessions, authentication rates and tenant fairness.
3. Database connections, query latency, storage growth, backup and restore performance.
4. Document ingestion, extraction, analysis and AI-provider throughput, quotas and cost.
5. Audit-event throughput, integrity, retention, query and export performance.
6. Customer onboarding, identity configuration, migration and training effort.
7. Support coverage, incident response and contractual service commitments.
8. Security, privacy, recovery, availability and data-residency requirements.
9. Fully loaded per-customer and per-user economics.

The operating target must be the lowest defensible ceiling across technical, operational and financial constraints, with approved headroom. Do not treat the 3/7/12 organisation scenarios as maximum capacity or as a reason to stop acquiring customers if the platform can safely support more.

No customer should be onboarded merely to meet the forecast if mandatory identity, authorisation, tenant-isolation, audit, recovery, privacy or operational controls are not ready.

## 9. Sensitivity and recalibration rules

Recalculate the model when any of the following becomes available:

- A signed customer agreement, accepted pilot or verified active customer record.
- A customer-provided organisation and identity roster with a defined snapshot date.
- Measured activation and MAU distributions over at least one representative operating period.
- Verified SSO/SCIM requirements and connection topology.
- Observed onboarding and support effort from completed customer onboarding.
- Tested platform limits and an approved operating-cost envelope.
- Written provider definitions and pricing for billable MAU, connections, directory sync, MFA, logs and related services.

For every replacement value, record the source, collection date, scope, unit, counting definition, calculation, confidence, owner and approval date. Keep observed values, customer-provided values, explicit assumptions and calculated outputs visibly distinct. Do not silently turn a planning assumption into an observed fact.

## 10. Limitations and exclusions

- This is not market sizing and does not claim that the stated number of organisations exists in a reachable sales market.
- This is not a pipeline forecast: no leads, qualified opportunities, conversion rates, sales-cycle data or signed commitments are evidenced in the repository.
- No revenue, pricing, gross margin, customer acquisition cost, churn, retention, lifetime value or cash-flow forecast is made.
- No opening customer/user population is assumed to be zero; it is **unknown** in the available GitHub evidence and is excluded from the new-customer cohort arithmetic.
- No customer identity data has been extracted or accessed.
- No P0 synthetic workload quantities have been reused.
- No technical or operational capacity ceiling is asserted.
- No provider has been selected and no vendor pricing has been requested.

## 11. Decision and approval record

**Proposed for product-owner review:**

- Acquisition scenarios: 3 / 7 / 12 new organisations over 12 months.
- Base-case mix: 2 small law firms, 4 mid-sized organisations, 1 large enterprise.
- Base-case month-12 new-cohort population: 506 provisioned human identities and 279 ContractLens MAU.
- Base-case identity feature assumptions: 3 SSO-enabled organisations/connections and 2 SCIM-enabled organisations/connections.
- Forecast status: base-case planning assumptions APPROVED 2026-12-06; LOW / UNVALIDATED confidence.
- Sustainable customer capacity: NOT ESTABLISHED.
- Existing customer and identity baseline: UNKNOWN, not assumed to be zero.

**Approval state:** The product owner explicitly approved the base-case assumptions on 2026-12-06 for internal commercial planning. The approved values are recorded in the controlled numeric assumptions schedule. Conservative and stretch scenarios remain unapproved sensitivities. This approval does not establish observed customer facts, provider billable quantities, revenue, budget, sustainable capacity, external commitments or provider selection.


## 12. Product-owner approval — base-case forecast — 2026-12-06

The product owner explicitly approved the base-case 12-month customer and identity-population assumptions in this document for internal commercial planning:

- 7 new customer organisations: 2 small law firms, 4 mid-sized organisations and 1 large enterprise.
- 506 provisioned human identities and 279 ContractLens-defined MAU at the month-12 snapshot.
- 3 provisional SSO-enabled customer organisations/production connections and 2 provisional SCIM-enabled customer organisations/production connections.
- The segment-level identity sizes, active-user ratios, acquisition phasing and calculation methods stated in this forecast.

The approval is limited to the base case. Conservative and stretch scenarios remain unapproved planning sensitivities. All forecast quantities remain generated assumptions with LOW / UNVALIDATED representativeness; they are not measured customers, signed commitments, verified pipeline or provider-billable units. Existing customer and identity population remains UNKNOWN, not assumed to be zero. Sustainable customer capacity remains NOT ESTABLISHED.

The controlled numeric assumptions schedule records the approved base-case entries. No revenue/budget, provider price, quote, total-cost estimate, capacity ceiling, vendor outreach, provider connection, staging test, procurement, implementation or production activity is authorised. P0 remains frozen and its synthetic figures remain excluded.

**Disposition:** base-case forecast APPROVED for internal planning 2026-12-06; sensitivities NOT APPROVED; IDP-12 / D-020 OPEN; provider NOT SELECTED.
