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


## 15. Read-only public list-price baseline — 2026-12-06

**Purpose:** Convert the approved base-case workload into a transparent first-pass public-price illustration. This section is a derived list-price estimate, not a provider quote, approved budget, total-cost-of-ownership estimate, provider recommendation or provider selection. Prices are public USD list prices observed on 2026-12-06 and may change. No vendor outreach was made.

### 15.1 Approved workload inputs used

| Input | Approved base case | Treatment in this illustration |
|---|---:|---|
| New customer organisations | 7 | Month-12 cohort |
| ContractLens-defined MAU | 279 | Not assumed identical to provider-billable MAU |
| SSO-enabled organisations / provisional connections | 3 | One production SSO connection per adopting organisation |
| SCIM-enabled organisations / provisional connections | 2 | One production Directory Sync/SCIM connection per adopting organisation |
| Provisioned human identities | 506 | Not substituted for MAU |

### 15.2 WorkOS public list-price illustration

The WorkOS public pricing page lists AuthKit at no charge up to 1 million monthly active users, then $2,500/month per additional million. It lists the first 1–15 SSO connections at $125 each per month and the first 1–15 Directory Sync connections at $125 each per month.

| WorkOS line | Quantity | Public unit price | Indicative monthly amount |
|---|---:|---:|---:|
| AuthKit user management | 279 estimated ContractLens MAU (not provider-validated) | $0 below 1 million WorkOS MAU | $0 |
| Enterprise SSO | 3 connections | $125 / connection / month | $375 |
| Directory Sync | 2 connections | $125 / connection / month | $250 |
| **Illustrative subtotal** | | | **$625 / month** |

- Simple annualised run-rate: **$7,500**.
- Simple 36-month undiscounted run-rate: **$22,500**.
- These are arithmetic extrapolations of the public monthly connection prices, not a quote, committed rate or approved budget.
- WorkOS separately lists custom domain at $99/month, log streaming at $125/month per SIEM connection and event retention at $99/month per million events stored. They are excluded because the required quantity/entitlement is not yet approved.
- Annual Credits may provide pre-paid credit discounts and different SLA/support benefits, but no applicable price is publicly established in this comparison; excluded.

### 15.3 Auth0 public list-price illustration

Auth0's official 2026 pricing material states that B2B Essentials starts at **$150/month for up to 500 MAU** and includes **three Enterprise SSO connections**. Auth0's February 2026 B2B plan announcement states that the Free plan includes one Enterprise Connection, SCIM and self-service SSO; the current pricing page describes the Free plan as including five customer organisations. The approved seven-organisation cohort therefore exceeds the Free plan's published organisation allowance. The B2B Essentials starting tier is the relevant public starting reference for this initial comparison.

| Auth0 line | Forecast comparison | Public price / entitlement | Indicative treatment |
|---|---|---|---|
| B2B Essentials | 279 ContractLens-defined MAU; provider MAU not reconciled | Starts at $150/month for up to 500 MAU | $150/month starting reference |
| Enterprise SSO | 3 provisional connections | Three included in B2B Essentials per official Auth0 2026 pricing guidance | No separate connection add-on assumed at this count |
| SCIM | 2 provisional SCIM-enabled organisations | SCIM is listed as an included B2B capability; exact connection-count/billing treatment not established by reviewed public evidence | **TBD; no zero-cost assumption** |
| Organisation count | 7 customer organisations | Free plan lists 5; paid-plan limits and exact B2B entitlement must be confirmed for the applicable subscription | Paid B2B tier required for planning comparison |

- Public starting-price reference: **$150/month**.
- Simple annualised starting-price run-rate: **$1,800**.
- Simple 36-month undiscounted starting-price run-rate: **$5,400**.
- These amounts are not a complete cost estimate. They exclude any extra connection/add-on charges, Enterprise MFA, higher MAU tier, M2M usage, log retention/streaming, support/SLA uplift, private deployment, implementation, overages, annual discounts and contractual terms.
- Auth0's public pricing page and official announcement must be reconciled to the exact B2B SKU and entitlements before a provider comparison is treated as like-for-like.

### 15.4 MAU and identity-count normalisation limitation

The forecast's 279 MAU is a ContractLens-defined application-activity measure. WorkOS defines a monthly active user using user actions such as sign-up, sign-in or profile update in the calendar month. Auth0 defines MAU using unique user IDs that issue tokens in the month, with specific token-related activity events; a deleted user who was active earlier in that month still counts. These definitions are not identical to the ContractLens definition and may produce different provider-billable totals.

Therefore:
- Do not use 279 as a guaranteed WorkOS or Auth0 billable MAU.
- Do not use 506 provisioned identities as a substitute for MAU.
- Keep the 279 figure as the common ContractLens planning baseline, with provider-billable MAU TBD until actual integration behaviour and each provider's definition are reconciled.
- The current public WorkOS AuthKit allowance is far above the forecasted planning volume, but this does not resolve SSO/Directory Sync charges or contractual fit.
- Auth0's $150/month B2B Essentials price is a starting-tier reference only; the provider-specific MAU count and SCIM connection entitlement require confirmation.

### 15.5 Comparison result and controls

The two illustrations are **not a like-for-like total-cost comparison**:

- WorkOS public list-price arithmetic currently gives $625/month for three SSO plus two Directory Sync connections, before optional services and any annual-credit terms.
- Auth0 public B2B Essentials starts at $150/month for up to 500 MAU and includes three SSO connections, but the reviewed public evidence does not conclusively price/define two SCIM-enabled customer connections or all required enterprise controls.
- The different published billing units and unresolved feature/contractual entitlements prevent a defensible cost winner, weighted score or provider selection.
- Neither illustration is a written quote. The quote fields in Section 8 remain **NOT REQUESTED**.
- The 12-month and 36-month total-cost fields in Section 8 remain **NOT CALCULATED**; the simple run-rate extrapolations above must not be relabelled as TCO or budget.

**Source register (official public sources, accessed 2026-12-06):**
1. WorkOS Pricing — https://workos.com/pricing
2. Auth0, “Whatever You Are Building, Auth0 Has a Plan” (25 August 2026) — https://auth0.com/blog/whatever-you-are-building-auth0-has-a-plan/
3. Auth0, “Auth0 B2B Plans Upgraded: Free Self-Service SSO, SCIM, and More!” (12 February 2026) — https://auth0.com/blog/auth0-b2b-plans-upgraded/
4. Auth0 Pricing — https://auth0.com/pricing
5. Auth0 Support, “How Auth0 Calculates Monthly Active Users (MAU)” (updated 2 September 2026) — https://support.auth0.com/center/s/article/What-is-counted-in-Monthly-Active-Users-MAU

**Disposition:** public list-price baseline prepared for internal planning only; no provider quote, approved budget, TCO, weighted score or provider selection. Vendor outreach remains unauthorised; D-020 / IDP-12 remain OPEN; P0 remains frozen.


## 16. Product-owner free-only provider and package direction — 2026-12-06

The product owner directed that only free packages/services may be used. No paid provider plans, per-connection charges, paid infrastructure add-ons, email/SMS services or plan upgrades may be purchased or activated. If a capability cannot be delivered safely without payment, defer it and continue development without that capability.

The WorkOS and Auth0 public list-price illustrations in Section 15 are retained as historical evidence only. They are not an approved budget, procurement path, provider recommendation or authority to spend. Neither managed provider is selected:
- WorkOS production SSO and Directory Sync connections are charged per connection.
- Auth0 Free lists five organisations and one Enterprise Connection, below the approved seven-organisation/three-SSO base-case cohort.

The selected free-software direction for detailed design/preflight is self-hosted Better Auth using MIT-licensed packages: `better-auth`, `@better-auth/sso` and `@better-auth/scim`. Better Auth Infrastructure is paid and excluded. Operator-managed OIDC/SAML configuration is the intended free SSO path; customer self-service SSO onboarding is deferred. SCIM is optional until native interactive transaction compatibility with the exact Prisma 7.10/PostgreSQL adapter is proven.

**Cost boundary:** zero MIT package licence fee does not mean zero hosting, database, email, support, backup/recovery or operational cost. No new paid dependency/service or infrastructure upgrade is authorised. If a safe free capability is unavailable, mark it DEFERRED rather than assigning an assumed zero cost.

**Current disposition:** free-only self-hosted package path selected for detailed design/preflight; WorkOS/Auth0 managed plans NOT SELECTED; quote fields NOT REQUESTED; paid provider pricing and total cost NOT CALCULATED; no provider connection or implementation claimed complete. See `P1_A_FREE_ONLY_AUTHENTICATION_IMPLEMENTATION_PLAN.md`. P1-A revised complete-design approval and F0 preflight remain outstanding; P0 remains frozen.
