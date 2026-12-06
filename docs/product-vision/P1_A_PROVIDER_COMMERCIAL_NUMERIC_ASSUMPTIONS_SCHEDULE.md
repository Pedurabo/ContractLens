# ContractLens — P1-A Provider Commercial Numeric Assumptions Schedule

**Status:** Controlled input schedule; approved base-case customer and identity assumptions populated; remaining numeric inputs TBD  
**Date created:** 2026-12-06  
**Qualitative baseline:** `P1_A_PROVIDER_COMMERCIAL_WORKLOAD_ASSUMPTIONS.md` — approved by product owner on 2026-12-06  
**Decision context:** D-020 / IDP-12 Commercial Fit  
**Planning branch:** `product/enterprise-platform-vision`  
**Authority:** Internal input preparation only. This document does not authorise vendor outreach, quote requests, provider connections, staging tests, procurement, implementation or production activity.

## 1. Purpose

This is the separately versioned schedule for approved numeric workload and commercial assumptions. The product owner approved the generated 12-month customer and identity-population forecast on 2026-12-06. The approved base-case planning assumptions are entered below with their provenance and limitations. Other numeric dimensions remain TBD unless explicitly populated and approved.

A blank/TBD field means unknown or awaiting an authorised decision; it does not mean zero or not applicable. The conservative and stretch scenarios remain planning sensitivities in the linked forecast draft; the base case is the approved planning case for this schedule.

The qualitative segment definitions and capability assumptions remain controlled by the approved qualitative baseline. This schedule must not silently change that baseline.

## 2. Entry and approval rules

For every numeric value entered later, record all of the following:
- Exact field and segment to which it applies.
- Value and unit, including the measurement window and counting definition.
- Whether it is observed, customer-provided, contractually stated, calculated or an explicit planning assumption.
- Source/evidence reference, date collected and scope.
- Calculation method and source inputs if derived.
- Confidence/limitation and whether it is representative.
- Named decision owner and explicit approval date.
- Version in which the value became approved.
- Whether it is applicable to WorkOS, Auth0 or both as a common ContractLens assumption.

Do not convert provider-specific billing definitions into a common quantity without documenting the difference. Keep ContractLens workload quantities separate from vendor billable-unit calculations.

A numeric value is not approved merely because it appears in a source, estimate, prior capacity scenario, public price page, draft quote or this schedule. The product owner must explicitly approve the assumptions intended for a commercial comparison.

## 3. Segment input register

| Segment | Customer organisations | Provisioned users | Billable-MAU input | Peak concurrent users | Evidence / source | Owner approval |
|---|---|---|---|---|---|---|
| Small law firms — secondary | **2** | **16** | **10** | TBD | Approved generated forecast draft; 12-month base case | Approved 2026-12-06 |
| Mid-sized organisations — primary | **4** | **240** | **144** | TBD | Approved generated forecast draft; 12-month base case | Approved 2026-12-06 |
| Large enterprises — primary | **1** | **250** | **125** | TBD | Approved generated forecast draft; 12-month base case | Approved 2026-12-06 |
| Mixed-segment portfolio | **7** | **506** | **279** | TBD | Calculated from approved segment assumptions; 12-month end-state new-customer cohort | Approved 2026-12-06 |

**Counting notes:** customer organisations are new organisations acquired during the 12-month horizon. Provisioned users are provisioned human identities per the forecast definition. The MAU column is ContractLens-defined MAU, not a provider billable-MAU quantity. Peak concurrent users remain TBD. The forecast excludes an unverified opening customer/identity population; it does not assert that the opening population is zero.

No segment quantity or distribution is inferred from the qualitative segment labels.

## 4. Identity and authentication activity input register

| Input | Required definition before entry | Value | Unit / window | Evidence / source | Owner approval |
|---|---|---|---|---|---|
| Monthly active user count | ContractLens-defined distinct human users with at least one qualifying authenticated application activity in a calendar month; provider definitions separate | **279 base case** | Month-12 snapshot | Approved generated forecast draft; calculated from 2×5 + 4×36 + 1×125 | Approved 2026-12-06 |
| Provisioned/invited identity count | Active human identities with an active ContractLens organisation membership at the forecast snapshot; pending invites, suspended/deleted memberships, external collaborators without ordinary membership and service identities excluded | **506 base case** | Month-12 snapshot | Approved generated forecast draft; calculated from 2×8 + 4×60 + 1×250 | Approved 2026-12-06 |
| MAU / provisioned identity ratio | Derived from the above ContractLens-defined month-12 cohort totals; not a provider billing ratio | **55.1%** | Month-12 snapshot | 279 / 506; calculated | Approved 2026-12-06 |
| Authentication events | Include/exclude successful, failed, passwordless and federated flows | TBD | TBD | Not supplied | Pending |
| Session refresh activity | Provider and ContractLens refresh semantics | TBD | TBD | Not supplied | Pending |
| MFA challenges | Factor-specific challenge definition and population | TBD | TBD | Not supplied | Pending |
| Passkey authentications | WebAuthn/passkey transaction definition | TBD | TBD | Not supplied | Pending |
| A2 step-up events | ContractLens action categories and freshness policy | TBD | TBD | Not supplied | Pending |
| A3 phishing-resistant events | Factor-specific user-verification proof; not generic MFA | TBD | TBD | Not supplied | Pending |
| Recovery/factor-reset events | Password reset, recovery code, factor reset and re-enrolment separately | TBD | TBD | Not supplied | Pending |
| Identity-link operations | Link/unlink attempts and completed transactions | TBD | TBD | Not supplied | Pending |

## 5. Federation and provisioning input register

| Input | Required definition before entry | Value | Unit / window | Evidence / source | Owner approval |
|---|---|---|---|---|---|
| SAML connections | Distinguish customer, IdP, environment and provider billing connection | TBD | TBD | Protocol mix not established by forecast | Pending |
| OIDC connections | Distinguish customer, IdP, environment and provider billing connection | TBD | TBD | Protocol mix not established by forecast | Pending |
| Verified domains | Count and billable treatment per customer/environment | TBD | TBD | Not established by forecast | Pending |
| Production SSO-enabled customer organisations/connections | Provisional one-production-connection-per-adopting-customer assumption; SAML/OIDC split and extra environments/domains excluded | **3 base case** | Month-12 snapshot | 50% of 4 mid-sized + 100% of 1 enterprise; whole-customer rounding; 0% small firms | Approved 2026-12-06 |
| Directory Sync / SCIM connections | Connection definition and plan limits | **2 base case** | Month-12 snapshot | 25% of 4 mid-sized + 100% of 1 enterprise; whole-customer rounding; 0% small firms | Approved 2026-12-06 |
| Synced directory identities | Active, inactive and retained identities | TBD | TBD | Not supplied | Pending |
| Directory sync activity | Event, batch, retry and reconciliation definitions | TBD | TBD | Not supplied | Pending |
| Group/attribute mapping | Mapping scope and complexity classification | TBD | TBD | Not supplied | Pending |
| Identity migration | Source systems, migration scope and exception handling | TBD | TBD | Not supplied | Pending |

## 6. Audit, logging and retention input register

| Input | Required definition before entry | Value | Unit / window | Evidence / source | Owner approval |
|---|---|---|---|---|---|
| Provider authentication/security events | Event categories and provider retention definition | TBD | TBD | Not supplied | Pending |
| ContractLens audit events | D-022 event scope; do not equate with provider logs | TBD | TBD | Not supplied | Pending |
| Event ingestion volume | Counted events and measurement interval | TBD | TBD | Not supplied | Pending |
| Retained event volume | Retention window and storage/billing unit | TBD | TBD | Not supplied | Pending |
| Log streaming destinations | Distinct SIEM/integration connection definition | TBD | TBD | Not supplied | Pending |
| Audit search/export activity | Query/export unit, scope and measurement interval | TBD | TBD | Not supplied | Pending |

## 7. Environment, region and service input register

| Input | Required definition before entry | Value | Unit / window | Evidence / source | Owner approval |
|---|---|---|---|---|---|
| Development identity environment | Isolation and provider billing treatment | TBD | TBD | Not supplied | Pending |
| Test/staging identity environment | Separate from production; no staging activity authorised by this schedule | TBD | TBD | Not supplied | Pending |
| Production identity environment | Selected plan/region only after provider decision | TBD | TBD | Not supplied | Pending |
| Custom authentication domains | Per customer, environment and certificate scope | TBD | TBD | Not supplied | Pending |
| Required data region | Primary, replica, backup, DR, CDN and support footprint distinguished | TBD | TBD | Not supplied | Pending |
| Private/dedicated deployment | Requirement and billable unit if applicable | TBD | TBD | Not supplied | Pending |
| Support coverage | Support tier, hours and severity profile | TBD | TBD | Not supplied | Pending |
| SLA requirement | Approved availability/response requirements and exclusions | TBD | TBD | Not supplied | Pending |
| Onboarding/implementation effort | Activities, role mix and measured effort basis | TBD | TBD | Not supplied | Pending |
| Migration/exit effort | Export, re-linking, cutover and deletion work | TBD | TBD | Not supplied | Pending |

## 8. Commercial quote input register

Complete only from approved ContractLens quantities and provider-written, plan/region-specific pricing.

| Commercial line item | ContractLens quantity / assumption | WorkOS written quote | Auth0 written quote | Normalisation notes |
|---|---|---|---|---|
| Base subscription / minimum commitment | TBD | NOT REQUESTED | NOT REQUESTED | Plan and term must match |
| MAU / identity charges | TBD | NOT REQUESTED | NOT REQUESTED | Record each provider's billable definition |
| SSO connection charges | TBD | NOT REQUESTED | NOT REQUESTED | Separate SAML/OIDC, customer and environment if priced differently |
| Directory Sync / SCIM | TBD | NOT REQUESTED | NOT REQUESTED | Connection, identity and event charges separated |
| MFA / passkey / risk features | TBD | NOT REQUESTED | NOT REQUESTED | Required assurance capability cannot be treated as optional |
| Custom domains / branding | TBD | NOT REQUESTED | NOT REQUESTED | One-time and recurring costs separated |
| Audit/log ingestion and retention | TBD | NOT REQUESTED | NOT REQUESTED | Retention and export included explicitly |
| Support and SLA | TBD | NOT REQUESTED | NOT REQUESTED | Applicable contractual tier only |
| Region / private deployment | TBD | NOT REQUESTED | NOT REQUESTED | Exact footprint and add-ons |
| Onboarding / migration services | TBD | NOT REQUESTED | NOT REQUESTED | One-time services |
| Overage and threshold charges | TBD | NOT REQUESTED | NOT REQUESTED | Rate, trigger and measurement period |
| Annual uplift / renewal | TBD | NOT REQUESTED | NOT REQUESTED | Contractual formula and cap if any |
| Termination / export / transition | TBD | NOT REQUESTED | NOT REQUESTED | Exit costs and data portability |
| 12-month total cost | NOT CALCULATED | NOT REQUESTED | NOT REQUESTED | Requires approved inputs and written quote |
| 36-month total cost | NOT CALCULATED | NOT REQUESTED | NOT REQUESTED | Requires approved inputs and written quote |

## 9. Prohibited shortcuts

- Do not copy numeric values from the synthetic P0 capacity scenarios and label them approved commercial assumptions.
- Do not infer customer quantities, MAU, connections, event volumes or adoption from segment names.
- Do not treat an absent value as zero.
- Do not assume provider billable-MAU, connection, event or retention definitions are equivalent.
- Do not convert public list prices into a ContractLens forecast or quote.
- Do not estimate a budget, total cost, discount, overage or ROI without approved quantities and applicable written pricing.
- Do not remove a mandatory security/privacy feature to create a cheaper comparison.
- Do not create a weighted score while mandatory D-020 gates remain unresolved.

## 10. Approval and version history

| Version | Date | Change | Numeric values approved |
|---|---|---|---|
| 0.1 | 2026-12-06 | Created blank controlled input schedule following approval of the qualitative baseline | None |
| 0.2 | 2026-12-06 | Populated the approved 12-month base-case customer and identity assumptions following explicit product-owner approval | Segment organisation counts; provisioned identities; ContractLens-defined MAU; derived MAU/provisioned ratio; provisional SSO and SCIM adoption/connection counts |

**Current disposition:** Approved base-case customer and identity assumptions are populated in Sections 3–5. Peak concurrency, authentication/event activity, protocol split, domain counts, directory identity/event volumes, audit volumes, environment/region, support/SLA, onboarding effort, prices and total costs remain TBD or NOT CALCULATED. Provider quote fields remain NOT REQUESTED.

## 11. Authorisation boundary

This schedule is a documentation template only. It does not authorise vendor outreach, quote requests, provider accounts/connections, staging tests, customer data collection outside existing authorised channels, procurement, contract negotiation/execution, source/schema/dependency/secret/environment changes, deployment or production operations.

D-020 and IDP-12 remain OPEN for both WorkOS and Auth0. No provider is selected. P0 remains frozen.


## 12. Product-owner approval of schedule structure — 2026-12-06

The product owner explicitly approved this blank numeric input schedule as the controlled structure for future evidence-backed commercial workload quantities. This approval covers the field definitions, provenance requirements, segment registers, quote-normalisation structure and prohibition on unsupported estimates.

**Approval does not populate or approve any numeric value.** Every workload quantity remains TBD; all provider quote fields remain NOT REQUESTED; 12-month and 36-month totals remain NOT CALCULATED. Existing synthetic P0 capacity scenarios remain excluded and P0 remains frozen.

**Next gate:** numeric entries may be proposed only from an identified, authorised evidence source or values explicitly supplied by the product owner. Each entry must include its definition, unit/window, provenance, limitations and calculation, then receive separate explicit product-owner approval before it is treated as an approved commercial assumption. No customer data extraction, P0 work, provider outreach or quote request is authorised by this approval.

**Disposition:** schedule structure APPROVED; numeric values NOT APPROVED; IDP-12 and D-020 remain OPEN.


## 13. Product-owner approval of evidence-intake and validation framework — 2026-12-06

The product owner approved the evidence-intake and numeric-assumption validation framework. Approval covers the source-acceptability categories, required definitions/units/measurement windows, provenance and date, calculation method, limitations/confidence, named ownership, reconciliation of conflicting evidence, and separate approval of each proposed numeric entry.

This is approval of the intake process only. It does not supply or approve customer counts, tenant counts, user populations, MAU, authentication activity, SSO/SCIM connections, event volumes, support quantities, budgets, prices, forecasts or capacity ceilings. All such values remain TBD unless supported and separately approved. Missing values are not zero. P0 synthetic capacity scenarios remain excluded and P0 remains frozen.

No customer-data extraction, provider outreach, quote request, provider connection, staging test, procurement, implementation or production activity is authorised.

**Disposition:** evidence-intake framework APPROVED; numeric values NOT APPROVED; IDP-12 and D-020 remain OPEN.


## 14. Product-owner approval of generated customer and identity forecast — 2026-12-06

The product owner explicitly approved the generated 12-month customer and identity-population forecast draft on 2026-12-06. This approval authorises the base-case planning assumptions below to be recorded as approved internal commercial planning inputs:

- New customer organisations: 7 total — 2 small law firms, 4 mid-sized organisations and 1 large enterprise.
- Provisioned human identities at the month-12 snapshot: 506 — 16 small-firm, 240 mid-sized and 250 enterprise.
- ContractLens-defined MAU at the month-12 snapshot: 279 — 10 small-firm, 144 mid-sized and 125 enterprise.
- Derived MAU/provisioned identity ratio: 55.1% across the new-customer cohort.
- SSO attachment: 3 customer organisations / provisional production connections.
- SCIM attachment: 2 customer organisations / provisional production connections.

**Evidence classification:** generated planning assumptions and calculated outputs, not observed customer facts, signed commitments, verified pipeline, market research, production telemetry or provider billable quantities. Confidence remains LOW / UNVALIDATED. The forecast is a 12-month new-customer cohort estimate and excludes an unverified opening population; unknown opening population is not zero.

The conservative and stretch scenarios remain sensitivities in `P1_A_CUSTOMER_AND_IDENTITY_POPULATION_FORECAST_DRAFT.md`; this approval establishes the base case as the approved planning case in this controlled schedule. No approval is implied for the remaining TBD inputs, provider pricing, quote normalisation, budget, revenue, capacity ceiling or provider selection.

This approval does not authorise vendor outreach, quote requests, customer-data extraction, provider connections, staging tests, procurement, implementation, infrastructure/environment changes, deployment or production activity. P0 remains frozen and its synthetic values remain excluded. D-020 / IDP-12 remain OPEN for both providers.

**Disposition:** base-case customer and identity planning assumptions APPROVED 2026-12-06; remaining numeric inputs TBD; provider quotes NOT REQUESTED; provider selection NOT MADE.
