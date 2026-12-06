# ContractLens — Identity Provider Evaluation Worksheet

**Programme:** ContractLens Enterprise Platform  
**Evaluation scope:** WorkOS AuthKit versus Auth0  
**Status:** Design/evidence worksheet; no provider selected  
**Last reviewed:** 2026-12-06  
**Planning branch:** product/enterprise-platform-vision

## 1. Purpose and decision boundary

This worksheet operationalises D-020, D-021 and D-014. It provides a vendor-neutral record for comparing identity-provider evidence before any selection is proposed.

It is not approval to contact vendors, create accounts, accept terms, procure services, enable paid plans, create staging connections, install SDKs, change source/configuration/secrets, or deploy. Each of those actions requires separate explicit authorisation.

**Current disposition:** WorkOS AuthKit remains the conditional preferred candidate for continued evaluation under D-019. Auth0 remains a credible alternative. Neither is selected or eligible for implementation approval.

## 2. Evidence status vocabulary

| Status | Meaning |
|---|---|
| PASS | Required evidence is complete, authoritative, applicable to the proposed plan/region, and accepted by the designated reviewers. |
| PARTIAL | Some evidence exists, but one or more mandatory conditions remain unproven. |
| OPEN | Evidence has not been supplied or the test has not been performed. |
| BLOCKED | The required evidence/test cannot proceed without an external decision, entitlement, written vendor response or separate authorisation. |
| FAIL | Evidence demonstrates that a mandatory requirement is not met. |

Absence of evidence is never a PASS. Public marketing statements and generic capability claims are not contractual or staging acceptance evidence.

## 3. Current public-documentation baseline

| Topic | WorkOS AuthKit | Auth0 | Evidence quality / caveat |
|---|---|---|---|
| Hosted MFA | Required MFA supports TOTP; user-verified passkeys satisfy the MFA requirement | MFA and passkey capabilities documented | Public product documentation; exact plan/flow must be confirmed |
| Backend MFA proof | No built-in session-bound amr/acr/MFA-completion field; custom backend challenge/evidence design required | Post-Login Actions can detect passkey use; generic amr:mfa alone is insufficient to prove A3 factor | Documentation is not end-to-end D-021 proof |
| SSO assurance | Environment-wide Required MFA does not generally apply to SSO; per-organisation connection/upstream assurance matters | Exact SSO factor/claim semantics and same-session assurance remain unproven | Must be tested for each supported SSO path |
| Next.js 16 | SDK documents proxy.ts | Current SDK guidance documents proxy.ts | Framework-level evidence only; exact ContractLens 16.3.6/Vercel test outstanding |
| Session/revocation | Session APIs and session.revoked event documented | JWT access tokens remain valid until expiry; refresh-token revocation is not access-token revocation; enterprise back-channel logout may assist app-session clearing | ContractLens must enforce local D-014 regardless |
| Region/residency | Public security review states AWS us-east-1 customer data and us-west-2 replicated backups | Public-cloud tenant sub-region is architecture-assigned; Private Cloud region selection is a separate offering | Exact proposed deployment and contractual commitments outstanding |
| Backup/restore | DPA/security review and backup schedule/restore commitments require vendor confirmation | Auth0 states public-cloud tenant backup/restore is customer-administered; Private Cloud restoration is an additional SKU | Material P1-I recovery consideration |
| Pricing/support | Public list prices exist; no ContractLens quote | Public tier matrix exists; applicable B2B/MFA/SSO/region/support quote absent | No like-for-like quote |
| DPA/subprocessors | Public Trust Center and DPA materials exist; applicable executed terms not accepted | Trust/compliance DPA materials exist; applicable executed terms not accepted | Legal/privacy review required |

## 4. Mandatory eligibility gates

A candidate is ineligible if any mandatory gate fails. Do not use weighted scoring to compensate for a security, privacy, residency, resilience or revocation failure.

| ID | Gate | Required evidence / test | Evidence owner | Reviewer | WorkOS | Auth0 | Acceptance criteria |
|---|---|---|---|---|---|---|---|
| IDP-01 | A1 identity and token validation | OIDC metadata, signing-key rotation, issuer, audience/client binding, token type, expiry/not-before, clock tolerance and negative-token test results | Provider + ContractLens security | Security reviewer | OPEN | OPEN | Server validates only the configured issuer and intended application; wrong issuer/audience/type, expired, malformed or wrongly signed tokens are rejected |
| IDP-02 | A2 step-up | Factor-specific flow, challenge record, freshness, user/session/org/action binding, expiry and invalidation behaviour | Provider + ContractLens security | Security reviewer | PARTIAL | PARTIAL | Sensitive action requires fresh, server-verifiable evidence bound to the same principal, session, tenant and operation within D-021's 10-minute window |
| IDP-03 | A3 phishing-resistant proof | WebAuthn/passkey factor semantics, user-verification result, authenticator properties, action/session correlation, replay/downgrade negative tests | Provider + ContractLens security | Security reviewer | PARTIAL | PARTIAL | Fresh phishing-resistant proof bound to the same user/session/org/action within D-021's 5-minute window; generic MFA claim or enrolment state is insufficient |
| IDP-04 | Enterprise SSO assurance | Supported upstream assurance claims, issuer trust, factor semantics, freshness, per-connection configuration and fail-closed behaviour | Provider + ContractLens security | Security reviewer | PARTIAL | PARTIAL | SSO path proves required factor and freshness; missing, ambiguous or untrusted assurance is denied for protected actions |
| IDP-05 | D-014 local session revocation | Session event/API behaviour, latency/retries/order, local session invalidation, stale access-token handling, cache and active-stream tests | ContractLens engineering + provider | Security reviewer | OPEN | OPEN | Max 5-second authorisation cache; active streams/downloads revalidate at least every 5 seconds; global denial within 30 seconds after committed revocation |
| IDP-06 | Tenant/workspace isolation | Claims and server-side mapping design; cross-tenant and cross-workspace substitution tests | ContractLens engineering | Security reviewer | OPEN | OPEN | Provider organisation context is mapped to ContractLens tenant membership; provider claims alone never authorise application resources |
| IDP-07 | Data residency | Written primary, replica, backup, DR and failover locations; region selection constraints; transfer paths | Provider | Privacy/legal reviewer | PARTIAL | PARTIAL | Every processing and backup location is known, contractually committed and accepted for the target customer requirements |
| IDP-08 | DPA and subprocessors | Applicable DPA, subprocessor list, locations, processing purpose, deletion/retention, incident notice, transfer mechanisms and change notice | Provider | Privacy/legal reviewer | PARTIAL | PARTIAL | Applicable terms are reviewed and accepted before production data processing |
| IDP-09 | Backup, restore and portability | Responsibility matrix; user/config export; password-hash portability; frequency; RPO/RTO; restore support and witnessed restore test | Provider + ContractLens operations | Operations/security reviewer | OPEN | OPEN | Recovery ownership is explicit and tested; required RPO/RTO are achievable; no undocumented provider backup assumption |
| IDP-10 | Exact-stack compatibility | Bounded staging test on Next.js 16.3.6 and actual Vercel topology: proxy.ts, route handlers, Server Actions, cookies/headers, streaming, preview domains and caching | ContractLens engineering | Technical reviewer | OPEN | OPEN | No authentication bypass, session confusion, cache leakage or stream breakage; all failure paths fail closed |
| IDP-11 | Availability and support | Applicable SLA, support tier, incident severity response, escalation path, service status and continuity commitments | Provider | Operations/product reviewer | PARTIAL | PARTIAL | Written commitments match the service tier and operational needs |
| IDP-12 | Commercial fit | Comparable 12- and 36-month written quote with identical assumptions and all add-ons/overages | Provider | Product/finance reviewer | OPEN | OPEN | Full recurring/one-time cost and contractual obligations are known; quote is like-for-like |
| IDP-13 | D-018 recovery compatibility | Documented provider account/factor recovery flows and proof that they cannot substitute for ContractLens organisational ownership verification | Provider + ContractLens security | Security reviewer | OPEN | OPEN | Provider recovery does not bypass D-018's independent organisational-authority checks |

## 5. D-021 assurance acceptance cases

The staging evidence must cover at least these cases for each supported authentication path:

| Case | Expected result |
|---|---|
| Ordinary authenticated access with valid A1 identity | Permit only within active ContractLens tenant/workspace/resource scope |
| A2 action with no step-up evidence | Deny |
| A2 action with stale evidence older than 10 minutes | Deny |
| A3 action with TOTP-only evidence | Deny |
| A3 action with generic amr:mfa and no factor-specific proof | Deny |
| A3 action with verified passkey evidence, valid user verification, same session/user/org/action and freshness within 5 minutes | Permit if every other authorisation condition passes |
| SSO assertion missing required assurance | Deny protected action |
| SSO assertion from untrusted issuer, wrong audience or wrong organisation | Deny |
| Evidence copied from another user, session, organisation or operation | Deny |
| Evidence replayed after use, expiry, logout, factor reset or membership suspension | Deny |
| Token refresh without a new step-up | Does not refresh A2/A3 evidence freshness |
| Factor reset/removal or identity recovery | Invalidate affected evidence and require the approved re-verification path |

## 6. D-014 revocation acceptance cases

Run with multiple application instances and all relevant cache/stream paths:

1. Revoke membership or access grant and commit the revocation.
2. Verify every instance denies new protected requests within 30 seconds.
3. Verify cached authorisation decisions do not live longer than five seconds.
4. Verify active chat/research streams and downloads revalidate at least every five seconds and terminate/deny after access loss.
5. Verify provider logout, session revocation events, refresh-token revocation and expired tokens cannot substitute for local application denial.
6. Verify retries, delayed/duplicated/out-of-order events and temporary provider outages do not create an access restoration or indefinite stale session.
7. Preserve audit evidence without logging credentials, tokens, full prompts or contract contents.

## 7. Target-market segmentation and sizing framework

### 7.1 Approved market positioning

The approved target market is a combination of:
1. Small law firms.
2. Mid-sized organisations.
3. Large enterprises.

**Commercial and planning emphasis:** Mid-sized organisations and large enterprises are the primary emphasis. Small law firms remain an in-scope segment, but they are secondary in commercial prioritisation.

This is a market-priority decision, not a forecast, customer-count commitment, or approval to exclude smaller firms. It does not authorise separate product forks or weaken the common tenant-isolation, identity, audit, privacy, retention, recovery and security baseline.

### 7.2 Segment profiles for evaluation

| Segment | Positioning | Evaluation focus | Commercial/operational questions still open |
|---|---|---|---|
| Small law firms | Supported entry segment | Straightforward onboarding, secure document handling, core contract analysis, predictable cost and manageable administration | Typical firm size, number of workspaces, monthly active users, document/analysis volume, need for SSO/SCIM, support expectations and acceptable price point |
| Mid-sized organisations | **Primary target emphasis** | Multi-team/workspace governance, role separation, internal collaboration, external counterparty sharing, SSO, lifecycle management, auditability, reporting, support and dependable recovery | Organisation/user bands, number of identity connections, SCIM requirement, domain model, audit volume, support/SLA, residency and procurement requirements |
| Large enterprises | **Primary target emphasis** | Complex identity federation, multiple business units, delegated administration, stringent audit/evidence, advanced security governance, contractual residency, resilience, integration, support and service commitments | Enterprise tenant and subsidiary model, connection count, identity architecture, regional constraints, data volumes, RPO/RTO, security review, support model and contractual requirements |

### 7.3 Do not collapse unlike customer populations

For commercial comparison, record the following independently for each segment:
- Number of customer organisations and expected organisation growth.
- Monthly active human users and peak/concurrent usage where relevant.
- Enterprise SSO connections, identity providers and connection-per-organisation assumptions.
- Directory Sync/SCIM adoption and managed-user lifecycle volume.
- MFA and passkey enrolment/use assumptions.
- Custom domains, environments and tenant-specific configuration requirements.
- Document ingestion, storage, analysis and AI usage assumptions (these affect platform economics even where not directly priced by the identity provider).
- Audit/security event volume, searchable retention and export frequency.
- Support tier, incident response expectations, SLA and implementation/onboarding assistance.
- Required primary, replica, backup and disaster-recovery regions; data-transfer restrictions.
- Recovery objectives, export/restore expectations and identity portability requirements.

Do not assume every customer in a segment buys every enterprise feature. Record a base case and an optional adoption case only when the product owner approves the adoption assumptions. Keep the common security floor mandatory across all segments.

### 7.4 Commercial weighting rule

The evaluation should be designed primarily around mid-sized and large-enterprise needs. Small-law-firm fit is a secondary comparison dimension, not a reason to compromise mandatory enterprise controls.

Do not calculate weighted provider scores until mandatory eligibility gates IDP-01 through IDP-13 are passed or formally dispositioned. A lower-cost provider cannot compensate for failure of D-021 A3, D-014 revocation, tenant isolation, contractual data handling or required recovery obligations.

**12-month capacity direction (product-owner instruction, 2026-12-06):** Do not impose an arbitrary fixed cap on the number of customer organisations. The objective is to acquire and serve the greatest number the platform can sustainably support, with primary emphasis on mid-sized organisations and large enterprises and small law firms remaining in scope. This is a capacity-led ambition, not a claim of unlimited capacity or a numeric forecast.

The 12-month planning target must therefore be calculated as the maximum sustainable operating envelope demonstrated by evidence, constrained by (at minimum): tested concurrent and peak MAU; tenant and identity-connection limits; onboarding and implementation throughput; support and incident-response capacity; database, storage, document-processing and AI-provider throughput/quotas; network and regional constraints; backup/restore and recovery objectives; security, privacy and audit obligations; availability targets; and fully loaded unit economics. The model must include headroom for peaks, growth and incidents rather than planning at theoretical saturation. If constraints differ by segment, model them separately and state the bottleneck.

**Sizing status:** Segment priorities and the capacity-led objective are approved. Numeric organisation counts, MAU bands, growth rates, connection counts, event volumes, support levels, region requirements, infrastructure budgets and sustainable capacity remain unmeasured/TBD. Do not convert “the most it can” into an invented number or revenue forecast.


## 7.5 Capacity-led 12-month sizing rule

The product-owner instruction is to target the **maximum sustainable customer volume ContractLens can support**, not an arbitrary organisation-count ceiling. The commercial emphasis remains mid-sized organisations and large enterprises; small law firms remain in scope.

This must be treated as an engineering-and-operations capacity question, not a promise of unlimited scale. Establish a defensible ceiling only after measuring or validating:
- Peak and sustained MAU/concurrency, request rates and tenant isolation overhead.
- Per-tenant and aggregate SSO/SCIM connection, directory-sync and identity-provider limits.
- Customer onboarding, configuration, migration and implementation throughput.
- Support staffing, response commitments, incident handling and escalation capacity.
- Database connections/throughput, storage, document ingestion, extraction, search and AI-provider quotas/costs.
- Audit-event write/query/export volume and approved retention obligations.
- Availability, backup/restore, disaster recovery, residency and regional constraints.
- Security and privacy controls that remain mandatory at every customer count.
- Fully loaded variable and fixed cost per organisation/user and sustainable gross-margin assumptions.

For each segment, calculate a base and peak-load profile, identify the binding bottleneck, include operational headroom, and derive a maximum sustainable organisation count and MAU envelope. The overall 12-month ceiling is the lowest supported capacity across critical bottlenecks, not the sum of independent maxima. Recalculate as measured evidence improves. Do not set a numeric target until the required assumptions, test evidence, operating budget and service commitments are approved.

**Current numeric target:** NOT SET — capacity evidence and cost envelope are not yet established. This does not block continued design work, but it blocks a defensible numerical 12-month forecast and like-for-like vendor quote scenario.


## 7.6 Capacity measurement model and evidence plan

### A. Segment workload profiles

Maintain separate profiles for (1) small law firms, (2) mid-sized organisations and (3) large enterprises. For each, define low/typical/peak patterns using measured or explicitly approved assumptions. Record organisation count, active and provisioned users, peak concurrent users, authentication events, SSO/SCIM connections and sync volume, document uploads/pages/size, extraction and analysis jobs, AI tokens/cost, search/query load, storage growth, audit events, exports, support tickets and onboarding effort. Do not assume every organisation uses every optional enterprise capability.

### B. Capacity dimensions and required evidence

| Capacity dimension | Measurements required | Evidence required before a numeric ceiling |
|---|---|---|
| Application/API | Throughput, p50/p95/p99 latency, error rate, CPU/memory, queue depth, saturation and per-tenant fairness | Repeatable load test with realistic mixed tenant traffic and documented test environment |
| Database | Connections, query latency, transaction throughput, locks, storage growth, connection-pool saturation and tenant-heavy query behaviour | Database metrics and load test; documented plan limits and recovery constraints |
| Document pipeline | Upload rate/size/pages, OCR/extraction duration, failure/retry rate, queue age, worker concurrency and backlog drain time | Representative corpus test, including large/scanned files and failure/retry cases |
| AI/provider capacity | Requests/minute, token throughput, rate limits, latency, error/retry behaviour, concurrency, per-tenant quotas and cost | Provider-confirmed quotas plus measured workload and budget model; do not assume quota increases |
| Identity | MAU, peak authentication rate, SSO connections, SCIM sync throughput, directory size, factor enrolment and provider limits | Written plan/contract limits and representative federation/provisioning tests |
| Storage and data transfer | Documents, derived artifacts, audit ledger, backups, egress and monthly growth | Measured growth rates, retention policy and documented service quotas/costs |
| Audit | Events/second, daily volume, query/export load, integrity verification and retention footprint | D-022-compliant volume test and retention/storage calculation |
| Onboarding | Staff hours per tenant, identity/domain setup, import/migration, training, acceptance and time-to-live | Time-and-motion evidence from representative onboarding exercises; no assumed staffing throughput |
| Support/operations | Ticket arrival rate, severity mix, resolution time, on-call coverage, incident load and SLA response | Approved support model, staffing coverage and written service commitments |
| Resilience/security | Availability, backup completion, restore duration, RPO/RTO, isolation tests, revocation latency and incident recovery | Verified recovery exercises and security acceptance; capacity cannot override mandatory controls |
| Economics | Fixed platform costs, variable cost per org/MAU/document/analysis, support/onboarding cost, overages and gross-margin sensitivity | Approved budget and cost model based on actual quotes and observed consumption |

### C. Ceiling calculation

For each critical resource or operational constraint, calculate the maximum number of segment-profile organisations supportable at the agreed peak workload while meeting approved service and security objectives. Convert unlike units (for example, database connections, support hours and AI tokens) into an explicit constraint on the same workload profile; document every conversion and assumption.

The sustainable total is constrained by the **tightest binding bottleneck**, not by adding independent resource maxima. Apply an explicit operating-headroom reserve for peaks, failures, maintenance and growth; the reserve percentage must be approved from evidence and is deliberately not guessed here. Validate the resulting mixed-segment portfolio with a combined load profile because customer workloads and shared resources interact.

Report separately: (1) tested technical ceiling, (2) operationally supportable ceiling, (3) financially supportable ceiling and (4) proposed 12-month acquisition target. The proposed target must not exceed the lowest defensible ceiling and must preserve headroom. A ceiling is valid only for the tested architecture, provider plans, regions, service commitments and workload mix.

### D. Measurement sequence and exit criteria

1. Inventory current architecture, quotas, plan limits, observability and cost inputs using read-only evidence; mark unavailable values UNKNOWN.
2. Define representative synthetic workload profiles for each segment; obtain product-owner approval for assumptions that cannot yet be measured.
3. Establish baseline performance and per-tenant isolation/fairness under low, typical and peak loads.
4. Increase load in controlled increments in an isolated, authorised test environment; capture saturation, latency, errors, queue recovery and cost. Do not load-test production without separate explicit approval.
5. Exercise dependency failures, retries, throttling, tenant noisy-neighbour conditions and recovery behaviour in the authorised test environment.
6. Validate identity/SSO/SCIM limits, D-014 revocation, D-021 assurance, D-022 audit durability and P1-I backup/restore constraints; none may be relaxed to raise capacity.
7. Measure onboarding and support throughput with representative scenarios; derive the human-operational ceiling.
8. Reconcile observed consumption with written provider quotas and a fully loaded 12-/36-month cost model.
9. Produce a bottleneck report, sensitivity analysis and recommended target for explicit product-owner approval.

**Current status:** This is a design and evidence plan. No numeric capacity, headroom percentage, budget, staffing level, SLA or load-test threshold is approved. No production load test, plan upgrade, quota increase, vendor outreach, procurement or infrastructure change is authorised.

## 7. Like-for-like commercial assumptions

No values are assumed or quoted here. The eventual request must use the same scenario for both vendors and record each value supplied by the authorised product owner.

| Input | ContractLens assumption to be supplied | WorkOS quote | Auth0 quote |
|---|---|---|---|
| Monthly active users | TBD | OPEN | OPEN |
| Number of customer organisations | TBD | OPEN | OPEN |
| Enterprise SSO connections | TBD | OPEN | OPEN |
| Directory Sync / SCIM scope | TBD | OPEN | OPEN |
| MFA/passkey population and use | TBD | OPEN | OPEN |
| Custom domains | TBD | OPEN | OPEN |
| Environments (development/staging/production) | TBD | OPEN | OPEN |
| Audit/log event volume and retention | TBD | OPEN | OPEN |
| Support tier and SLA | TBD | OPEN | OPEN |
| Required region / private deployment | TBD | OPEN | OPEN |
| 12-month total cost | To be calculated from written quote | OPEN | OPEN |
| 36-month total cost | To be calculated from written quote | OPEN | OPEN |
| One-time fees, overages, annual uplift and termination | Must be itemised | OPEN | OPEN |


### E. Initial read-only platform inventory — 2026-12-06

**Evidence collected:**
- Vercel team listing returned the Perdurabo team (team_V2qTrbT9kweDOna4jb3bhvTG).
- Vercel project metadata identifies contract-lens (prj_2nvA9tgJKLxMeiEbCMCATbmbXIUQ) as a Next.js project configured for Node.js 24.x. The latest deployment metadata was READY but had no production target indicated in that response; this alone does not establish production traffic or availability.
- The Vercel project-view integration-configuration query returned no configurations. This is limited to that query/view and does not disprove previously identified external Marketplace resources or independently managed integrations.
- Vercel AI Gateway returned no project usage rows for the queried 30-day window (2026-11-06 through 2026-12-07 UTC). This establishes only that no usage was returned through this Vercel AI Gateway reporting surface; it does not establish that the application makes no AI-provider calls through other integrations or direct provider credentials.

**Still UNKNOWN / not established by this inventory:** live MAU, concurrent users, request throughput, production traffic, actual database resource and plan limits, database connections/latency/storage growth, document volume and processing backlog, direct AI-provider spend/quotas, SSO/SCIM counts, audit-event rates, storage/egress, monitoring coverage, support/onboarding throughput, and fully loaded unit economics. Existing project metadata is not a capacity test.

**Disposition:** Initial read-only inventory is PARTIAL. Do not infer zero usage or zero capacity from empty integration/AI Gateway results. The next evidence task is to identify the actual data/AI providers and obtain authorised, non-secret usage/quota/cost metadata from their supported read-only surfaces, plus existing application observability and database metrics. Do not retrieve secret values. No settings, deployments, plans, integrations or production resources were changed.


### F. Database and AI-provider inventory — 2026-12-06

**Application source evidence (main branch):**
- `lib/prisma.ts` constructs Prisma Client with `@prisma/adapter-pg` and reads `DATABASE_URL`; there is no explicit pool-size or connection-limit setting in this file.
- `prisma/schema.prisma` declares PostgreSQL. The inspected schema contains Document, DocumentChunk, Chat, Message and Citation; it does not establish tenant-scale data volumes.
- `lib/gemini.ts` instantiates `GoogleGenAI` from `@google/genai`, reads `GEMINI_API_KEY`, and uses `GEMINI_MODEL` with a source fallback of `gemini-2.5-flash`.
- Vercel environment-variable metadata (decryption disabled) confirms `DATABASE_URL`, `POSTGRES_URL` and `PRISMA_DATABASE_URL` are configured for Preview and Production; `GEMINI_API_KEY` is configured for Preview and Production; `GEMINI_MODEL` is configured for Production. No variable values were retrieved. The configured Production model value was not inspected.

**Prisma Postgres resource evidence:**
- The Vercel storage-resource metadata resolves the connected resource as Prisma Postgres, status available, billing state active, region `iad1`, linked to the ContractLens project in Preview and Production.
- Reported billing plan: Free. Included allowances shown by the resource are 100,000 database operations/month and 500 MB total database storage.
- Usage snapshot timestamp: 2026-12-06 01:09:33 UTC, with end-of-day data through 2026-12-05. Reported operation usage: 14 operations on 2026-12-05 and 14 operations for the current billing period (2026-12-01 through 2026-12-05). Reported billing total: 0 for that snapshot; quota-exceeded flag: false.
- These figures are provider-reported snapshot values, not a live database performance test. No storage-used amount, connection count, query latency, throughput, lock/wait profile, peak concurrency, retention growth or restore time was returned. The 14-operation sample must not be extrapolated into monthly demand or a customer ceiling.

**Google Gemini usage evidence and limitations:**
- Source and environment metadata establish direct Google Gemini integration, not Vercel AI Gateway as the application integration path.
- The Vercel AI Gateway project query returned no rows for 2026-11-06 through 2026-12-07 UTC; this is not evidence of zero Gemini usage because the application source uses the Google GenAI SDK directly.
- No Google AI Studio/Cloud billing, quota, token, request, rate-limit or model-usage telemetry was available through the connected read-only tools. These remain UNKNOWN.
- Vercel project observability queries for request and function metrics returned HTTP 400 using the available query interface; therefore no request, invocation, duration or memory figures are claimed. Vercel team billing-charge lookup returned `costs_not_found`; Vercel platform charges remain UNKNOWN from that endpoint.

**Capacity disposition:** Database provider and plan are now identified, but current database usage is only a small dated snapshot. Google Gemini demand/cost and application traffic remain unmeasured. The current Free database allowance is a known plan constraint, not a declaration that it is the only or binding bottleneck. No sustainable organisation/MAU ceiling or 12-month target can yet be calculated. Next evidence requires authoritative Prisma Postgres storage/connection/performance metrics, Google AI usage/quota/cost reports, and working application observability. No secrets were read; no production or provider configuration was changed.

## 8. Decision method

1. Complete all mandatory gates with authoritative evidence.
2. Mark any unmet mandatory condition OPEN, BLOCKED or FAIL; do not calculate a winner while either candidate has a mandatory FAIL or unresolved blocker.
3. Obtain written legal/privacy acceptance of DPA, subprocessors, residency, retention/deletion and incident terms.
4. Obtain written operational acceptance of backup/restore, RPO/RTO, recovery ownership, support and SLA.
5. Complete bounded staging proof and preserve test evidence.
6. Only after eligibility, compare total cost, portability, operational burden, customer requirements, support and regional control.
7. Present the evidence and residual risks for an explicit provider-selection decision. Provider selection does not itself authorise integration or production use.

## 9. Current blockers and next action

| Blocker | WorkOS | Auth0 | Next evidence owner |
|---|---|---|---|
| D-021 A3 and SSO factor-specific proof | Hosted session evidence gap; passkey proof still needs server-side binding | Passkey detection signal exists; session/factor assurance and SSO semantics need proof | Provider + ContractLens security |
| D-014 end-to-end revocation | Local app enforcement/test outstanding | JWT access token remains valid until expiry; local app enforcement/test outstanding | ContractLens engineering |
| Residency and DPA | Public US East/US West posture known; applicable contract/customer acceptance outstanding | Public-cloud sub-region not selectable; exact placement and contract outstanding | Provider + privacy/legal |
| Backup/restore | Contractual schedule and restore responsibility/test outstanding | Public-cloud backup/restore is customer-administered; Private Cloud restoration is separate SKU | Provider + ContractLens operations |
| Exact Next.js/Vercel compatibility | Untested | Untested | ContractLens engineering |
| Like-for-like quote | Not received | Not received | Provider + product/finance |

**Next step:** Obtain separate authorisation before vendor outreach or staging connections. Until then, continue only with design review and internal assumption definition.

## 10. Official documentation reviewed

### WorkOS
- MFA: https://workos.com/docs/authkit/mfa
- Passkeys: https://workos.com/docs/authkit/passkeys
- Sessions: https://workos.com/docs/authkit/sessions
- Next.js SDK: https://workos.com/docs/sdks/authkit-nextjs
- Security review and data locations: https://workos.com/blog/workos-security-review
- Subprocessors: https://trust.workos.com/subprocessors
- Pricing: https://workos.com/pricing

### Auth0
- MFA learning path: https://learning.auth0.com/path/secure-auth0-applications-with-mfa
- Post-Login Action custom claims: https://support.auth0.com/center/s/article/Set-ID-token-claims-using-actions
- Passkey detection in Actions: https://support.auth0.com/center/s/article/detecting-passkey-usage-in-auth0-post-login-actions
- Public-cloud tenant sub-region: https://support.auth0.com/center/s/article/Tenant-Creation-in-a-Specific-Sub-region
- Public-cloud backup/restore: https://support.auth0.com/center/s/article/backup-and-restore-features-provided-by-auth0-for-tenants
- Access-token invalidation: https://support.auth0.com/center/s/article/Invalidate-the-API-token-after-user-logout
- Disaster recovery: https://support.auth0.com/center/s/article/Disaster-Recovery-Plan-for-Auth0-CIC-CICPU
- Pricing: https://auth0.com/pricing


### G. Verified correction and observability entitlement — 2026-12-06

**Correction to Section E / prior interim note:** The full Prisma Postgres resource response explicitly reports **2 GB total storage included** on the Free plan. Any earlier 500 MB storage figure is withdrawn and superseded. The same response confirms 100,000 monthly database operations, one linked ContractLens project, Preview and Production environment linkage, resource region `iad1`, and an active/available resource. The only returned usage item remains 14 operations on 2026-12-05 / 14 in the December billing period through the 2026-12-05 end-of-day snapshot.

**Vercel observability access:** The team-scoped Observability Plus configuration endpoint returned `404: Observability Plus is not enabled`. The available query endpoint returned HTTP 400 for the attempted request. Therefore the current connected Vercel reporting path does not provide verified request/function metrics. Do not upgrade the team or enable a paid feature as part of this work; access changes require separate approval.

**AI Gateway recheck:** A fresh project-scoped query for 2026-11-29 through 2026-12-07 UTC returned no rows or series. The application source uses the Google GenAI SDK directly, so this remains only an absence of Vercel AI Gateway records, not evidence of zero Gemini API calls or spend.

**Outstanding provider evidence:** The available connected tools expose no Prisma database query/metrics interface and no Google AI Studio / Google Cloud billing or quota interface. Consequently database size-used, connections, latency, throughput, backup/restore timings and Gemini requests/tokens/model/quota/cost remain UNKNOWN. Obtain these from authoritative provider reporting exports or an explicitly authorised provider read-only integration; never request or expose secret values. No plan upgrade, provider connection, setting change, source change or production operation is authorised.


### H. Application-side capacity telemetry inspection — 2026-12-06

Read-only source review against `Pedurabo/ContractLens` `main` (source commit `9d1e4a5ff300920fcd28cf28b838cab795c88c8f`) covered `lib/prisma.ts`, `lib/gemini.ts`, `package.json`, and the document upload, single-chat, multi-chat, comparison and research API handlers.

**Verified observations**
- `lib/prisma.ts` constructs `PrismaPg` using `DATABASE_URL` and does not set an explicit pool maximum, minimum, idle timeout or connection timeout in the inspected file. This does not establish the effective pool defaults or runtime connection count.
- The inspected routes do not emit structured request duration, database query duration, queue wait, concurrency, memory or workload-size measurements.
- The Gemini handlers use `generateContentStream` / `generateContent`; the inspected route code does not persist or aggregate Gemini `usageMetadata` token counts. Existing console output is principally error/warning handling and citation-verification messages, not a capacity telemetry system.
- Document upload, extraction, chunking and database persistence run synchronously inside the upload request handler. No durable background-job queue or worker was evidenced in the inspected upload route.
- `package.json` defines build, start, dev and lint scripts; it does not define a telemetry/metrics export or load-test command.

**Capacity consequence:** Current application source does not provide enough workload instrumentation to derive reliable request volume, p95/p99 route latency, concurrent generation, per-document processing time, database query/pool saturation or Gemini token/cost distributions. Provider dashboards alone will not fully supply the missing segment workload dimensions.

**Boundary:** This is an evidence finding, not authorisation to add telemetry, alter logging, change pooling, move extraction to workers, add a queue/dependency, or run load tests. A separate implementation proposal and explicit approval are required before source or runtime changes. For the present evidence phase, obtain non-secret provider exports and any already-existing Vercel aggregate usage reports available to the account owner.


### I. Provider dashboard evidence paths and Vercel plan distinction — 2026-12-06

**Prisma documentation cross-check:** Current public Prisma documentation describes the Free plan as 2 GB storage and 200,000 operations/month, while the live Vercel Marketplace resource billing metadata for this specific linked ContractLens resource reports 2 GB and 100,000 operations/month. Preserve the live resource-specific value as the observed linked-plan metadata, but mark the operations allowance as a **provider-plan discrepancy requiring confirmation in the linked resource's billing/usage dashboard**. Do not silently replace the live resource value with a general direct-Prisma plan statement; marketplace billing context may differ. Prisma Console documents database metrics including average response size, average query duration, total egress, total operations and cache utilization. Its current documentation places these at Console > Features > Database Metrics. [Prisma metrics documentation](https://www.prisma.io/docs/console/features/metrics) [Prisma Postgres overview](https://www.prisma.io/docs/postgres).

**Google Gemini evidence path:** Google AI Studio documents API usage at Dashboard > Usage; its usage/rate-limit and billing views can show requests, tokens, errors, model-level activity, RPM/TPM/RPD and costs depending on account/billing setup. The ContractLens direct-Gemini project and its reporting access have not been identified in those dashboards. [Google AI Studio usage guidance](https://aistudio.google.com/docs/get-started) [Google Gemini cost/usage dashboard announcement](https://blog.google/innovation-and-ai/technology/developers-tools/more-control-over-gemini-api-costs/).

**Vercel plan distinction correction:** Basic Vercel Observability is available on all plans. Observability Plus is an additional Pro/Enterprise feature; advanced metrics, query-engine access, longer retention and certain latency/path breakdowns require Plus. Therefore, the earlier note that Observability Plus is not enabled must not be read as saying that all Observability is unavailable. The team-scoped legacy query API attempt returned HTTP 400, and the connected runtime-log query for the latest 30 minutes returned no runtime log events for either Production or Preview. These runtime-log results are application log-event counts, not request totals, and do not establish zero traffic. Hobby runtime-log retention is limited to one hour. The next read-only evidence source is the project's standard Observability dashboard for its available top-level Function/External API/CDN insights; request/latency granularity and retention may be limited. [Vercel Observability overview](https://vercel.com/docs/observability).

**No action taken:** No dashboard setting was changed, no account was connected, no paid plan was enabled, and no credentials or secret values were accessed.

### J. Gemini usage and application resilience evidence — 2026-12-06

**Provider dashboard evidence supplied for the ContractLens project:**
- Reporting window: 28 days; tier shown: Free.
- Total API requests: 15.
- Input tokens: 9,842.
- Output tokens: 4,595.
- Combined input/output tokens: 14,437.
- Usage-per-model panels identify **Gemini 3.5 Flash Lite**.
- Total API Errors panel displayed “No data available”; this is an unavailable/empty error series, not evidence of zero errors.
- Dashboard notes usage data may take up to 15 minutes to update and distinguishes API-key usage from free AI Studio usage without an API key.

**Derived descriptive averages (not peak measurements):** approximately 0.54 requests/day over the 28-day window; 656 input tokens/request; 306 output tokens/request; 963 combined tokens/request. These are arithmetic averages of the supplied aggregate totals and must not be extrapolated into peak throughput, quota headroom, customer capacity or cost forecasts.

**Application source review:** A read-only keyword scan covered 22 tracked TypeScript/JavaScript source files in the user's local ContractLens checkout, followed by targeted inspection of lib/gemini.ts, single-chat, multi-chat, comparison and research handlers. No application references to usageMetadata, promptTokenCount, candidatesTokenCount or equivalent token accounting were found. No request-duration metric was found: the single Date.now() match is used to detect an assistant message created within a 15-second duplicate-generation window, not to measure latency. No structured metrics, counters or histograms were identified in the scan.

**Verified provider-call and resilience behaviour in the inspected code:**
- Single-document chat and multi-document chat use generateContentStream; comparison and research use generateContent.
- Single-chat model fallback recognises 429, 500, 502, 503 and 504; MAX_STREAM_ATTEMPTS is 1, and the next fallback is attempted immediately. This is model fallback, not repeated same-model retry/backoff.
- Multi-chat tries a configured model list and falls back for those same status codes; no backoff was visible in the inspected section.
- Research races each generation call against a 20-second timeout and tries fallback models for those status codes. Promise.race is used; cancellation of the underlying provider request was not evidenced.
- The inspected comparison generation call has no visible fallback or timeout wrapper.
- The source fallback in lib/gemini.ts is gemini-2.5-flash, while the dashboard reports Gemini 3.5 Flash Lite. The deployed Production GEMINI_MODEL value and actual model use across fallback paths remain unreconciled; the source fallback is not proof of the deployed setting.
- Errors and warnings are logged, but the inspected code does not produce structured per-request token, latency, retry, model-outcome or cost records.

**Streaming persistence observation:** Single-chat updates the pre-created assistant message with accumulated content or an interruption marker after a stream exception, unless the persisted stop flag indicates a user stop. Multi-chat sets isStopped after a stream exception and returns before its normal assistant-message update; the pre-created assistant message may therefore remain empty. This is a source-level reliability concern, not evidence of a production incident.

**Capacity disposition:** Direct Gemini consumption is now evidenced for the supplied 28-day period, resolving the previous absence of provider usage totals. Peak RPM/TPM/RPD usage and limits, error rate, latency percentiles, request/token distributions, deployed model configuration, provider billing/cost and application-level per-feature consumption remain UNKNOWN. Fifteen requests over 28 days do not establish a sustainable enterprise workload ceiling. Gemini capacity remains PARTIAL / UNVERIFIED.

**Next evidence:** Obtain authorised aggregate rate-limit and billing/cost evidence for the same project and reporting period, reconcile the deployed model configuration without retrieving secret values, and inspect existing standard Vercel Observability aggregates. If those existing surfaces cannot provide representative application workload and latency data, prepare a separate telemetry proposal for explicit approval.

**Boundary:** Read-only evidence consolidation only. No source or local checkout changes, instrumentation, dependencies, provider connections, settings, quotas, billing plans, load tests or deployments were changed or authorised.

### K. Existing Vercel observability evidence follow-up — 2026-12-06

The connected read-only Vercel observability query attempt for project request count returned HTTP 400 and supplied no metric results. The request used the project ID, metric vercel.request.count and a 28-day UTC window; the endpoint response did not establish whether the cause was query-schema/scope validation or entitlement. Do not interpret this as zero requests or as proof that standard Observability is unavailable.

A separate Production runtime-error query for the latest 24 hours returned one warning group: PostgreSQL pg-connection-string SSL-mode alias semantics, 12 occurrences across 4 users, routes /api/documents, first seen 2026-09-24T14:57:26Z and last seen 2026-12-05T22:37:13Z. The warning explains that prefer, require and verify-ca are currently treated as aliases for verify-full and that future major versions will change semantics. This is a compatibility/configuration warning, not a confirmed application failure. No connection-string values were inspected or changed.

Production and Preview runtime-log groupings for the latest 30 minutes returned no rows. These are bounded application-log results, not request counts, and do not establish zero traffic or complete logging coverage.

Vercel public documentation distinguishes standard Observability (available on all plans) from Observability Plus / Query capabilities, which provide additional query and metrics functionality. The available connected query attempt returned no usable result; no plan or entitlement change is authorised. [Vercel Observability](https://vercel.com/docs/observability) [Vercel Query](https://vercel.com/docs/query).

**Disposition:** Vercel application traffic, function duration/TTFB, external API duration and peak concurrency remain UNKNOWN from this evidence pass. Do not infer absent traffic from empty runtime-log results. No source, configuration, plan, account or deployment changes were made.

### L. Vercel Observability query entitlement confirmation — 2026-12-06

Follow-up corrected the earlier query-scope issue. The initial request returned HTTP 400 because the project scope was not in the required form. A subsequent request used the documented project scope `{ type: "project", ownerId: teamId, projectIds: [projectId] }` and valid project/team identifiers. Vercel then returned HTTP 402 `payment_required`, explicitly stating that Observability Plus is required to run the query for team `perdurabo` and is available on Pro and Enterprise plans. The entitlement gate, rather than an unresolved query-shape issue, therefore blocks this connected API query.

The corrected read-only query was attempted for Production request count, function invocation count by route, function duration p95, function TTFB p95, external API request count and external API duration p95 over 2026-11-08 through 2026-12-06 UTC. All six were rejected by the same 402 entitlement response; no metric values were returned. The earlier 400 should be retained only as the initial malformed-scope attempt, not the final blocker.

No upgrade, purchase, setting change, CLI installation, credential handling, drain creation, monitor creation, instrumentation or deployment is authorised. Do not recommend or initiate a paid plan change. Standard Observability's dashboard surfaces remain distinct from the Query API entitlement. The next evidence route is an existing standard-dashboard aggregate export supplied by an already-authorised project/team administrator, if available without changing plan or settings. Otherwise retain these metrics as UNKNOWN.

### M. Seven-day Vercel runtime-warning scope follow-up — 2026-12-06

A fresh read-only `get_runtime_errors` query for the latest seven days returned one warning group for the PostgreSQL `pg-connection-string` SSL-mode alias semantics: 23 occurrences, 5 affected users, routes `/api/chat`, `/api/chat/multi` and `/api/documents`. First seen `2026-09-24T14:57:26Z`; last seen `2026-12-05T22:37:13Z`. The warning concerns future major-version semantics for `prefer`, `require` and `verify-ca`; it is not evidence that database requests failed. No connection-string values were inspected or changed.

Fresh 30-minute runtime-log queries for Production and Preview returned no log rows. The bounded log results do not establish zero traffic, zero errors or complete logging coverage. This adds route/user scope to the previously recorded warning evidence but does not supply request volume, latency, concurrency or database saturation metrics.

### N. Production Functions dashboard evidence — 2026-12-06

User-provided Vercel Observability screenshot: Production → Functions, Last 12 hours, Compute Model Fluid. Displayed metrics: Active CPU P75 320 ms; Memory Usage average 242 MB / 2.05 GB; CPU Throttle P75 5.2%. Route search filter `/api/documents` returned one matching entry. A further 320 ms value appears in the route result, but the copied screen text does not reliably preserve its column heading; do not classify it as request duration or TTFB without a clearer capture. The screen text also includes `Cold Start % 100%`, but the metric/value layout is ambiguous; preserve as an unverified visual reading rather than a confirmed cold-start rate.

This is a route-filtered, 12-hour dashboard view, not a complete project-wide request inventory or load test. It does not establish total production requests, peak concurrency, latency percentiles across all routes, external API activity, or a sustainable customer ceiling. Observability Plus upgrade notice remains visible; no upgrade or settings change was made.

### O. `/api/documents` route-detail clarification — 2026-12-06

A clearer user-provided Vercel Production route-detail screenshot for `/api/documents` (Last 12 hours) resolves the earlier unlabeled 320 ms value: it is **Active CPU P75**, not request duration or TTFB. The same view displays average Memory Usage 242 MB / 2.05 GB; CPU Throttle P75 5.2%; Cold Start 100%; and a Time to First Byte P75 label with no numerical value visible. The screenshot's External APIs panel says `No data found` / `No results found for the selected time period`. This means no External APIs result is displayed for this route/window, not proof that the application makes no external API calls. The cold-start percentage is visibly associated with the metric, but sample size and precise interpretation are not shown. Do not infer them. A separate `9m` string appears in the capture without a reliable associated field label and is not classified.

This is one route's 12-hour view. It does not establish route request count, project-wide traffic, peak concurrency, request latency distribution, or sustainable capacity.

### P. Production CDN Requests dashboard evidence — 2026-12-06

User-provided Vercel Observability → CDN Requests screenshot, Production, Last 12 hours. The main chart area states `No data in this time range`, while the Routes/Paths table displays rows. Visible rows include `/favicon.ico` with `1` and `0%`; `/api/documents` with `1` and `0%`; and several `/_next/static/immutable/...` font/chunk/stylesheet assets with `1` and `100%`. The table indicates page 1 of 2. The copied text does not preserve the table's column headings, so the numeric count/percentage fields must not be assigned semantic labels (e.g. request count, cache-hit ratio, bot share) without a screenshot showing headings. Preserve the apparent chart/table discrepancy; do not infer total request volume from this partial route list.

This is CDN Requests data, not the unfiltered Functions overview. It does not establish Function invocations, application API request volume, peak concurrency, latency or external API usage. The Observability Plus upgrade prompt remains visible; no plan/settings change was made.


### Q. Vercel dashboard-navigation closure — 2026-12-06

The dashboard-navigation attempt is closed. Repeated attempts to return from the `/api/documents` route detail did not expose a usable unfiltered Functions overview; the user confirmed the page remained filtered and the interface provided no visible clear control. No further navigation or export chase is requested as part of this evidence task.

Retain the confirmed `/api/documents` route-detail readings for Production, Last 12 hours: Active CPU P75 320 ms; average Memory Usage 242 MB / 2.05 GB; CPU Throttle P75 5.2%; Cold Start 100% displayed; Time to First Byte P75 label with no visible numeric value; External APIs panel shows no data/results for the selected route/window. The 320 ms reading is Active CPU P75, not request duration or TTFB. The Cold Start sample size/interpretation is not available. The External APIs panel does not prove zero external API calls.

**Evidence boundary:** this is route-filtered evidence only. Project-wide Function request volume, peak concurrency, overall latency/TTFB, `/api/chat` and `/api/chat/multi` route performance, external API activity and sustainable customer capacity remain UNKNOWN / UNVERIFIED. Do not infer zero traffic or zero API activity. No application, source, instrumentation, deployment, plan, billing or account-setting changes were made.

### R. Capacity evidence synthesis and blocking gaps — 2026-12-06

This synthesis consolidates only evidence already supplied or obtained in the read-only review. It is not a load test, forecast, quota validation or capacity certification.

**Gemini / AI provider — PARTIAL.** The supplied 28-day Gemini API dashboard snapshot reports 15 requests, 9,842 input tokens and 4,595 output tokens, with Gemini 3.5 Flash Lite shown in the model panels. The API Errors panel displayed `No data available`, which is not a zero-error result. The 15-request observation is not representative of peak demand. Application source inspection found no application-side token accounting or structured request-latency telemetry in the inspected routes. Peak RPM/TPM/RPD, actual limits, deployed primary model, latency/error rates, per-feature usage and provider cost remain UNKNOWN.

**Database / Prisma Postgres — LOW OBSERVED USAGE, PERFORMANCE UNVERIFIED.** The supplied workspace billing view reports 382 database operations for Dec 1–31 against a 200,000-operation Free Plan allowance, 0.00 GiB displayed against 2.00 GiB, and zero displayed compute requests, memory, vCPU and outbound bandwidth. The project dashboard separately reports 382 operations, 0.27 MiB total egress, 0.72 KiB average response size, 0 ms average query duration and 0.00 ms average latency / 0.0 QPS with `Waiting for activity`. These dashboard values are not proof of zero latency or zero load. The Prisma Console and Vercel Marketplace operation allowances conflict (200,000 versus 100,000); retain the discrepancy. No latency percentiles, connection saturation, peak concurrency, precise storage usage or representative query profile is available.

**Vercel / application runtime — ROUTE-SPECIFIC PARTIAL, PROJECT-WIDE UNKNOWN.** The `/api/documents` Production route detail for Last 12 hours displays Active CPU P75 320 ms, average memory 242 MB / 2.05 GB, CPU Throttle P75 5.2%, Cold Start 100% displayed, and a TTFB P75 heading with no numeric value. External APIs shows no results for that route/window. The cold-start sample size/interpretation is unavailable; no External APIs results do not prove zero external calls. CDN Requests chart says no data in range while a partial Routes/Paths table shows rows; column headings were unavailable, so numeric columns are unclassified. The dashboard-navigation/export pursuit is closed. Project-wide requests, Function invocations, peak concurrency, all-route latency/TTFB and external API activity remain UNKNOWN.

**Operational and financial envelope — NOT ESTABLISHED.** No representative low/typical/peak workload profiles have been measured for small law firms, mid-sized organisations or large enterprises. Onboarding/support effort, storage growth, audit volume, backup/restore performance, service-level objectives, provider quotas/costs and mixed-segment bottlenecks are not sufficiently evidenced to calculate technical, operational or financial ceilings.

**Decision:** Do not set a numeric first-12-month acquisition target, customer/MAU ceiling or capacity promise yet. The objective remains to serve the greatest number that can be sustainably supported, but its numeric envelope must be derived from representative segment workloads, verified limits, measured bottlenecks, approved headroom, service commitments and unit economics. No production load test, paid upgrade, provider/account change, instrumentation or application change is authorised by this synthesis.

## S. D-021 MFA and enterprise SSO assurance evidence review — 2026-12-06

This review uses current official WorkOS documentation and Auth0 support/documentation. It is a design/evidence update only. No provider account, connection, source, configuration, secret, environment, deployment or production resource was changed.

### S.1 WorkOS AuthKit — verified behaviour and limits

1. Hosted AuthKit Required MFA enforces TOTP for password, email-code and social OAuth sign-ins. A user-verified passkey satisfies the MFA requirement without a separate TOTP challenge.
2. The environment-wide Required MFA setting does not apply to SSO users. An organisation's own MFA requirement is waived only when SSO is completed through that same organisation's own connection; SSO through a different or parent-organisation connection does not waive it.
3. AuthKit access tokens and SDK Session objects do not expose built-in `amr`, `acr` or MFA-completion evidence. `auth_time` is the most recent active authentication time, not a factor-verification timestamp. Enrollment state, `iat`, session timestamps and successful SSO are not proof of completed MFA.
4. The Authenticate API response documents an `authentication_method` value (including values such as `SSO`, `Password` and `Passkey`). Treat this as a potentially useful server-observed authentication-transaction indicator, not as proof of a second factor or upstream SSO assurance. Its exact correlation with the validated `sid`, reauthentication and step-up transaction must be verified before relying on it.
5. AuthKit passkeys require user verification and are currently available through Hosted AuthKit rather than the standalone MFA API. The documentation supports the user-verification property, but does not by itself establish a fresh A3 proof record for a protected ContractLens operation.
6. WorkOS documents a backend-controlled TOTP challenge path: list the authenticated user's factors, create a challenge and verify the submitted code, requiring `valid: true`. A successful fresh challenge can be recorded server-side and bound to the validated environment, internal user, provider session, ContractLens application session, tenant, factor and protected operation. The record must expire and be invalidated on session termination or factor reset.
7. WorkOS SSO supports SAML and OIDC and offers a Test Identity Provider for flow testing. These capabilities establish protocol/integration support, not the assurance level of an upstream factor. Per-connection assurance and trusted issuer/factor evidence remain mandatory.

**WorkOS disposition:** IDP-02 A2 remains PARTIAL; IDP-03 A3 remains PARTIAL; IDP-04 SSO assurance remains PARTIAL. No gate passes from public documentation alone.

### S.2 Auth0 — verified behaviour and limits

1. Auth0 Post-Login Actions expose authentication-method entries, including method name and timestamp; official support guidance documents detecting passkey use through `event.authentication.methods`.
2. There is a material first-login implementation caveat. When an Action triggers MFA using the older `api.multifactor.enable()` method, the MFA method may not appear in `event.authentication.methods` during that first login, even after the user completes MFA. Auth0 documents `api.authentication.challengeWith()` and `challengeWithAny()` as the newer challenge flow that makes the completed method available to subsequent Actions. Any proposed Auth0 design must use and test the correct flow rather than assume a generic `amr:mfa` claim is sufficient.
3. Auth0 can add custom claims to ID/access tokens from Post-Login Actions. Any assurance claim must be derived from the current, successfully completed authentication transaction; include or correlate a trusted factor and timestamp; be bound to the correct user, application, session and tenant; and be invalidated or cease to authorise after the D-021 freshness window. A static or stale custom claim is not proof.
4. For enterprise/social connections, upstream MFA policy is controlled by the external identity provider. Auth0 tenant-side MFA policy does not establish which upstream factors were used. For OIDC enterprise connections, upstream claims may require explicit claim mapping before an Action can inspect them. SAML assurance requires an explicitly trusted and mapped authentication context. Connection identity, issuer, audience, claim semantics and freshness must be validated per connection.
5. A generic `amr: mfa` value is not sufficient for A3. A3 requires evidence that the accepted factor was a phishing-resistant passkey, with required user verification and fresh transaction/session/action correlation.
6. Auth0's Action event and token-claim capabilities are promising implementation mechanisms, but do not establish that claims remain correctly scoped through refresh, session reuse, upstream SSO, factor reset, recovery or multiple application sessions. These are mandatory negative and lifecycle tests.

**Auth0 disposition:** IDP-02 A2 remains PARTIAL; IDP-03 A3 remains PARTIAL; IDP-04 SSO assurance remains PARTIAL. No gate passes from public documentation alone.

### S.3 Provider-neutral ContractLens assurance design direction

The provider must authenticate the person; ContractLens remains authoritative for whether a particular protected operation has sufficiently fresh assurance.

- Do not authorise A2/A3 from factor enrollment, a dashboard policy toggle, successful SSO, `auth_time`, token issuance time, a generic `amr:mfa` value or a client-supplied assertion.
- Normalise accepted provider/application evidence into a server-side, short-lived assurance record. At minimum bind it to the validated provider issuer, provider subject, provider session ID, ContractLens internal user ID, ContractLens application-session ID, tenant ID, protected operation/action, factor type, verification time, expiry and one-time-use/replay state.
- A2 must require fresh, server-verifiable step-up evidence no older than 10 minutes. A missing, stale, mismatched, replayed or invalidated record is denied.
- A3 must require a verified phishing-resistant passkey/WebAuthn event with user verification, bound to the same user, application session, tenant and operation, no older than five minutes. TOTP, generic MFA, SSO success and passkey enrollment are not A3.
- SSO assurance must be configured and evaluated per trusted connection. Maintain an allowlist of issuer/connection identity and accepted factor/assurance semantics. Missing, ambiguous, stale, untrusted or unsupported upstream assurance must fail closed for protected actions. Where upstream proof is insufficient, require a separate ContractLens-controlled step-up rather than infer MFA.
- Refreshing a token, reusing an IdP session, changing tenant/workspace, changing the protected operation, factor reset/removal, session termination, identity recovery or membership suspension must not extend or transfer an existing assurance record.
- Keep D-014 independent: provider session revocation does not replace ContractLens local session denial, five-second authorisation-cache limits, five-second active stream/download revalidation or the 30-second global denial bound.

This is a proposed provider-neutral architecture direction for review, not an approved implementation design. It does not select WorkOS or Auth0 and does not authorise a schema, source, dependency, account, provider, environment or deployment change.

### S.4 Additional D-021 acceptance cases

Add these cases to the existing staging acceptance suite for every supported provider and each supported SSO protocol:

| Case | Expected result |
|---|---|
| WorkOS password/email/social login with Required MFA completed | Authentication may complete; backend must not infer factor evidence from `auth_time`, enrollment or a generic session field |
| WorkOS Hosted AuthKit passkey login | Server-observed `authentication_method=Passkey` may be recorded as a candidate transaction signal only after validated code exchange and `sid` correlation; A3 remains denied until the fresh-operation proof path is verified |
| WorkOS TOTP backend challenge | Accept only a fresh successful challenge bound to the current user/session/tenant/action; reject invalid, expired, reused or mismatched challenge |
| WorkOS SSO through the organisation's own connection | Do not infer factor assurance from the connection policy; require trusted upstream evidence or separate step-up |
| WorkOS SSO through another or parent organisation's connection | Do not treat the organisation's Required MFA policy as satisfied; deny protected action without separate acceptable evidence |
| Auth0 first-login MFA using `api.multifactor.enable()` | Do not assume the current Action event contains the completed MFA method |
| Auth0 MFA using `api.authentication.challengeWith()` / `challengeWithAny()` | Verify subsequent Action sees the actual completed method and timestamp; reject absent or stale evidence |
| Auth0 native passkey | Accept for A3 only after method-specific event, user verification, freshness and full session/user/tenant/action correlation are proven |
| Auth0 upstream OIDC SSO with mapped AMR/ACR | Accept only explicitly trusted, mapped, semantically approved and fresh factor evidence; generic `mfa` is insufficient for A3 |
| Auth0 upstream SAML SSO | Accept only trusted, validated and explicitly mapped `AuthnContext` semantics; missing or ambiguous context is denied |
| SSO session reuse without a new authentication event | Do not refresh A2/A3 freshness |
| Token refresh after A2/A3 | Do not extend the original assurance expiry |
| Provider Action/custom claim replayed across user, session, tenant or operation | Deny |
| Factor reset, session revocation, membership suspension or identity recovery | Invalidate affected assurance evidence immediately |

### S.5 Decision impact and remaining evidence

The new evidence improves the technical comparison but does not close D-020:

- WorkOS offers a documented server-side TOTP challenge path and a potentially useful `authentication_method` transaction indicator for passkey sign-in. Its Hosted AuthKit session model still lacks a built-in session-bound factor claim, and SSO does not itself prove upstream MFA.
- Auth0 offers programmable method-specific Action evidence, including passkey detection, but its first-login MFA challenge sequencing and upstream SSO claim mapping require careful implementation and negative testing.
- Neither provider has supplied ContractLens-specific staging proof, written per-connection SSO assurance commitments, or a complete contractual/commercial evidence package.

**Updated gate states:** IDP-02 WorkOS PARTIAL / Auth0 PARTIAL; IDP-03 WorkOS PARTIAL / Auth0 PARTIAL; IDP-04 WorkOS PARTIAL / Auth0 PARTIAL. IDP-01, IDP-05 and IDP-10 remain OPEN pending exact token/session and ContractLens-stack tests. IDP-07 through IDP-13 retain their existing statuses and evidence requirements.

**Decision:** retain D-019's conditional WorkOS evaluation preference and Auth0 fallback for now. Do not select a provider or calculate weighted scores. Revisit the comparative recommendation only after the same end-to-end A2/A3/SSO acceptance suite and the outstanding residency, contractual, recovery, support and like-for-like commercial evidence are available.

**Official evidence reviewed:**
- WorkOS MFA and backend verification: https://workos.com/docs/authkit/mfa
- WorkOS sessions and token claims: https://workos.com/docs/authkit/sessions
- WorkOS passkeys and user verification: https://workos.com/docs/authkit/passkeys
- WorkOS SSO and organisation connection behaviour: https://workos.com/docs/authkit/sso
- WorkOS Authenticate API: https://workos.com/docs/reference/authkit/authentication
- WorkOS authentication actions: https://workos.com/docs/authkit/actions
- Auth0 passkey detection in Post-Login Actions: https://support.auth0.com/center/s/article/detecting-passkey-usage-in-auth0-post-login-actions
- Auth0 first-login MFA method timing caveat: https://support.auth0.com/center/s/article/using-actions-mfa-authentication-method-is-missing-on-first-login
- Auth0 upstream MFA ownership and SSO: https://support.auth0.com/center/s/article/End-users-forced-to-use-Microsoft-Authenticator-when-using-SSO-into-Azure
- Auth0 OIDC upstream claim-mapping discussion: https://community.auth0.com/t/access-amr-from-enterprise-connection-in-login-flow/195019
- Auth0 custom access-token claims with Actions: https://support.auth0.com/center/s/article/Set-access-token-claims-using-actions



## T. A1 token-validation evidence review — 2026-12-06

This review distinguishes the browser/client ID token from the API access token and records the provider-specific validation contracts. Public documentation is design evidence only; exact provider configuration, selected plan, key rotation and staging negative tests remain outstanding.

### T.1 WorkOS AuthKit access-token contract

- AuthKit access tokens are JWTs. Retrieve the environment's OpenID configuration from the documented User Management discovery endpoint and use its `jwks_uri` to obtain signing keys.
- In the default issuer mode, validate against the exact `issuer` published by discovery. WorkOS documents legacy and alternate issuer modes for which discovery may not reflect the configured issuer; use a separately configured expected issuer for that environment and keep issuer validation enabled. Never derive the trusted issuer from the unverified token.
- Validate the signature using the trusted JWKS, pin an explicit algorithm allowlist, reject `none`, and validate expiry and applicable time claims. Handle key rotation through the trusted JWKS/key ID mechanism; never follow a token-supplied key URL.
- AuthKit access tokens include `sub`, `sid`, `iss`, `client_id`, optional `org_id`/provider role/permissions, `exp`, `iat` and `auth_time`. The `client_id` must match the intended ContractLens application/environment. The default issuer can represent the environment's default Client ID and may differ from the application Client ID; do not incorrectly equate `iss` and `client_id`.
- AuthKit does not include `aud` by default. Either enforce WorkOS's documented `client_id` application binding exactly, or deliberately configure an explicit audience claim and validate it against trusted configuration. Do not claim that a default `aud` check exists.
- Treat `org_id`, provider `role` and `permissions` only as authentication/connection context. They do not establish ContractLens tenant membership or authorisation. Resolve internal user, tenant, workspace and permissions from ContractLens records.
- `auth_time` is not an MFA verification timestamp. It must not refresh D-021 A2/A3 freshness.

### T.2 Auth0 token contract

- Auth0 access tokens may be opaque or JWTs depending on the requested resource. ContractLens APIs must request a JWT access token for a registered custom API with a specific API identifier/audience. Do not assume every Auth0 access token is a JWT.
- Validate custom-API JWT access tokens using the trusted tenant discovery/JWKS configuration, exact issuer, expected API audience, signature, pinned allowed algorithm, expiry and applicable not-before/time claims. Validate required scopes/permissions as an additional API policy input, not as a replacement for ContractLens tenant/resource authorisation.
- Treat Auth0 Management API tokens as opaque credentials for their intended provider API; they are not ContractLens user access tokens.
- Validate OIDC ID tokens separately for the client application: signature, exact issuer, audience equal to the configured client ID, expiry and the request-bound nonce. An ID token proves authentication to the client; it must never be accepted as the ContractLens API access token.
- Keep authorization-code state, nonce and PKCE verifier bound to the initiating browser transaction, with one-time use and bounded expiry. Do not accept callback values or identity claims without validating the transaction.
- Any custom MFA/passkey claim must be namespaced, issued from trusted current-transaction evidence and bound to the intended API audience/token type. It must not be copied from mutable user metadata or treated as fresh after token refresh without a separate validated freshness record.

### T.3 Provider-neutral A1 validation and negative acceptance cases

For either provider, the ContractLens server-side identity boundary must:
1. Select the expected issuer, client/application and token purpose from trusted environment configuration before token validation.
2. Retrieve keys only from the configured trusted discovery/JWKS endpoint; validate key ID, signature and an explicit algorithm allowlist; handle legitimate key rotation without accepting unknown or attacker-supplied key sources.
3. Enforce exact issuer and application binding (`aud` where the provider/API contract supplies it; WorkOS's documented `client_id` binding where default AuthKit tokens omit `aud`).
4. Enforce token-purpose separation: ID token, access token, refresh token, management token, invitation token and session cookie are not interchangeable.
5. Validate expiry, not-before where present, issued-at sanity, nonce/state/PKCE transaction binding where applicable, and bounded clock tolerance.
6. Resolve `sub`/issuer to one stable internal user identity link; never accept user ID, organisation, workspace, role or permissions from client JSON as authoritative.
7. Keep provider organisation and role claims non-authoritative for ContractLens tenant/resource decisions.
8. Reject malformed tokens, unsigned tokens, disallowed algorithms, invalid signatures, unknown keys, wrong issuer, wrong application/client, wrong API audience, wrong token type/purpose, expired/not-yet-valid tokens, replayed callbacks, mismatched nonce/state/PKCE, cross-environment tokens and tokens with missing required claims.
9. Ensure refresh does not extend A2/A3 freshness, and provider logout/revocation does not replace ContractLens local session invalidation under D-014.

**Updated disposition:** IDP-01 remains OPEN for both providers. WorkOS's discovery/JWKS and client-binding contract is documented, including the default absence of `aud` and alternate issuer caveat. Auth0's custom-API audience and separate ID-token validation model is documented. Neither provider has passed ContractLens's exact selected-environment token validation or negative-test suite.

**Official evidence reviewed:**
- WorkOS Session tokens / JWKS / issuer / client binding: https://workos.com/docs/reference/authkit/session-tokens
- WorkOS AuthKit sessions and token claims: https://workos.com/docs/authkit/sessions
- WorkOS JWT security guidance: https://workos.com/blog/jwt-best-practices
- Auth0 Validate Access Tokens: https://github.com/auth0/docs/blob/master/articles/tokens/guides/validate-access-tokens.md
- Auth0 Validate JWTs: https://github.com/auth0/docs/blob/master/articles/tokens/guides/validate-jwts.md
- Auth0 OIDC and ID-token validation overview: https://auth0.com/intro-to-iam/what-is-openid-connect-oidc
- RFC 9068 JWT Profile for OAuth 2.0 Access Tokens: https://www.rfc-editor.org/rfc/rfc9068.pdf



## W. Public pricing, DPA, support and residency revalidation — 2026-12-06

This revalidation uses the current public vendor pricing and Trust & Compliance materials. It supersedes older headline-price assumptions where they conflict. It does not substitute for a written quote, executed DPA, selected deployment configuration or legal review.

### W.1 WorkOS AuthKit — current public commercial and contractual evidence

**Public pricing**
- AuthKit is listed at $0 up to 1 million monthly active users; each additional 1 million monthly active users is listed at $2,500/month.
- Enterprise SSO is listed at $125 per connection for connections 1–15, with published volume discounts for higher bands.
- Directory Sync is separately listed at $125 per connection for connections 1–15, with published volume discounts.
- Custom domain is listed at $99/month.
- Audit Logs are listed at no monthly charge on the page; log streaming is listed at $125/month per SIEM connection and event retention at $99/month per million events stored.
- Pay-as-you-go includes email and in-dashboard support. Scale describes video calls, private Slack, technical onboarding and guaranteed response SLAs. Enterprise describes a dedicated support account manager and 24x7x365 response SLAs. The annual-credit offer advertises a 99.99% uptime SLA and guaranteed support SLA.

**DPA and data handling**
- The publicly linked WorkOS DPA is dated 27 June 2023. It authorises subprocessors and provides a 14-calendar-day objection period following notice under the DPA's stated process.
- The DPA permits certain internal service-optimisation processing where permitted by applicable data-protection law. This clause is not, by itself, a sufficiently precise answer about the use of AuthKit data for model training or product-improvement purposes; obtain written clarification for the exact service and data categories.
- At termination, WorkOS states it will delete Subscriber Personal Data, excluding backup/archive copies that are deleted under its retention schedule, subject to legal retention.
- The current WorkOS security review identifies AuthKit data categories including user records, sessions (including IP address and user agent) and MFA factors. It describes US East (us-east-1) customer-data storage and US West (us-west-2) replicated backups. The review states SSO profiles and directory records persist while the corresponding connection/directory exists and are deleted when that connection/directory is deleted; backup/archive copies follow the retention schedule.
- The public DPA is not executed for ContractLens, and the exact current service-specific security, deletion, residency, subprocessor and support commitments remain unconfirmed contractually.

### W.2 Auth0 — current public commercial and contractual evidence

**Public pricing**
- The current Auth0 public pricing page presents a B2B/B2C use-case selector. Its visible pricing view lists Free at $0 up to 25,000 monthly active users, Essentials at $35/month up to 500 monthly active users, Professional at $240/month up to 500 monthly active users, and Enterprise as contact-sales/custom.
- The visible Free tier lists five Organizations, one Enterprise Connection, Community Support and other features. The feature comparison lists Account Linking as not included on Free and included on Essentials, Professional and Enterprise.
- Essentials lists Pro MFA, organisation RBAC, ten Organizations and Standard Support. Professional adds Enterprise MFA and enhanced attack protection. Enterprise lists custom user/SSO tiers, 99.99% SLA, enterprise rate limits and enterprise administration/support; Private Deployment is an add-on.
- The public comparison lists log retention of one day (Free), five days (Essentials), ten days (Professional) and thirty days (Enterprise).
- The public page states that paid Essentials/Professional customers must upgrade to B2B to continue using Enterprise Connections, Self-Service SSO and SCIM. Therefore, the headline B2C/self-service amounts are not a like-for-like B2B ContractLens quote. The B2B calculator view and written offer must be obtained before cost comparison.
- ContractLens should retain its own `issuer + subject` identity-link mapping and not depend on Auth0's native Account Linking feature as its authoritative identity model.

**DPA and data handling**
- Auth0's support guidance directs administrators to Okta Trust & Compliance documentation for the DPA and confirms that the Okta DPA applies to Auth0 Customer Identity Cloud.
- The current public Okta DPA is revision 011426 (14 January 2026). It is pre-signed by Okta but becomes binding only after the correct Customer entity completes and submits it under the stated process and has an applicable Agreement/Order Form.
- The DPA defines Okta as processor (unless the customer is itself a processor), limits processing to the Agreement, Order Form and documented instructions, authorises subprocessors under written protections, provides a subscription mechanism for subprocessor notices and a 30-business-day objection period after notice, sets security/incident obligations, and addresses return/deletion at termination by reference to the applicable Trust & Compliance procedures. Deletion certification under the SCCs is available upon written request.
- The current Okta subprocessor page is effective May 2026. It lists Auth0 public-cloud deployment regions as USA, Canada, United Kingdom, European Union, Japan and Australia. It also lists certain cross-region processing/failover components and a global CDN; the page says CDNs may process data in any country. These details mean a selected tenant region is not automatically proof that every support, security, CDN or subprocessor operation stays within that region.
- Auth0 public-cloud sub-regions are architecture-assigned rather than manually selectable. Private Cloud supports a broader customer-selected region set and is a separate deployment model/add-on.
- Auth0 does not provide backup/restore services for public-cloud tenants. Tenant owners/admins are responsible for exporting/backing up user data and tenant configuration; password-hash export has separate limitations. Private Cloud restoration is an additional SKU.
- No Auth0 DPA has been executed for ContractLens; no tenant region or Private Cloud option has been selected; no customer-specific support, residency, backup or contractual commitment has been obtained.

### W.3 Updated commercial and evidence comparison

| Area | WorkOS AuthKit | Auth0 |
|---|---|---|
| Core MAU headline | 1M monthly active users free; $2,500/month per additional million | Visible page: Free up to 25,000 MAU; paid tier prices are not a B2B quote |
| Enterprise SSO | $125/connection for first 15; volume discounts | B2B plan/connection terms require a B2B-specific quote; paid tier footnote requires B2B upgrade for continued SSO/SCIM/enterprise connections |
| Directory Sync / SCIM | Directory Sync separately $125/connection for first 15 | SCIM listed in feature matrix; plan/B2B entitlement and quote required |
| Account linking | ContractLens should own authoritative issuer+subject links | Native Account Linking is not listed on Free; listed on paid tiers, but ContractLens should still own authoritative links |
| Support | Included email/in-dashboard; Scale guaranteed response SLA; Enterprise dedicated manager and 24x7x365 response SLA | Community (Free), Standard (Essentials/Professional), Enterprise administration/support and 99.99% SLA |
| Public residency | AuthKit customer data US East; replicated backups US West | Public-cloud region selection across listed regions; sub-region assigned; global CDN and other subprocessor/support processing need review |
| Backup/restore | Public security review/DPA describes backup and archive retention; exact RPO/RTO and restore commitment still require written confirmation | No provider-managed public-cloud backup/restore; customer-managed export/backup; Private Cloud restoration add-on |
| DPA | Public DPA dated 2023; service-specific terms and written clarification required | Current Okta DPA Rev 011426 applies to Auth0; must be completed/executed for ContractLens |
| Quote status | No ContractLens quote | No ContractLens B2B quote |

### W.4 Decision implications

1. WorkOS remains more transparent on published B2B connection pricing and has a high free MAU allowance, but its published AuthKit data/backup geography is US-only in the reviewed security material. Its DPA is older and needs service-specific clarification, including service-optimisation use, deletion and backup/restore commitments.
2. Auth0 now has a broader public-cloud region-selection choice than the earlier summary implied: the customer selects a broad region, while the public-cloud sub-region is architecture-assigned. The global CDN and other cross-region subprocessor/support paths mean that regional selection is not equivalent to single-region processing. Public-cloud backup/restore remains customer-managed.
3. Auth0's current public B2C/self-service prices cannot be treated as ContractLens B2B prices. B2B plan entitlements, Enterprise Connections, SSO, SCIM, MFA, account-linking and support assumptions must be priced together.
4. Auth0's current DPA is available publicly through Okta Trust & Compliance, but it is not binding for ContractLens until correctly executed with the applicable agreement. WorkOS's published DPA also has not been accepted.
5. Neither provider's public materials close the contractual gate. Obtain written, service-specific answers and comparable 12-/36-month B2B quotes only after product-owner approval of the sizing assumptions and separate authorisation for vendor outreach.

**Updated dispositions:** IDP-07 residency remains PARTIAL for WorkOS and PARTIAL for Auth0 (Auth0 has selectable broad public-cloud regions, but sub-region, CDN and cross-region processing constraints remain). IDP-08 DPA/subprocessors remains PARTIAL for both (public terms available; neither ContractLens DPA is executed and service-specific review is incomplete). IDP-11 support/availability remains PARTIAL for both (public tier descriptions only; no applicable contractual SLA/response commitments). IDP-12 commercial fit remains OPEN for both (no comparable ContractLens B2B quotes). IDP-09 backup/restore remains OPEN for both pending written responsibility/RPO/RTO and restore evidence.

**Official evidence reviewed:**
- WorkOS pricing: https://workos.com/pricing
- WorkOS DPA: https://workos.com/legal/data-processing-addendum
- WorkOS security review: https://workos.com/blog/workos-security-review
- Auth0 pricing and feature matrix: https://auth0.com/pricing
- Auth0 instructions for obtaining the DPA: https://support.auth0.com/center/s/article/how-to-obtain-a-copy-of-the-auth0-data-processing-addendum-dpa
- Okta Trust & Compliance / DPA: https://www.okta.com/trustandcompliance/
- Okta DPA (Rev 011426): https://www.okta.com/content/dam/okta---digital/en_us/legal/data-processing-addendum-2026-01.pdf
- Okta subprocessor information (effective May 2026): https://www.okta.com/legal/trustandcompliance/subprocessors/
- Auth0 public-cloud sub-region policy: https://support.auth0.com/center/s/article/Tenant-Creation-in-a-Specific-Sub-region
- Auth0 public-cloud backup/restore policy: https://support.auth0.com/center/s/article/backup-and-restore-features-provided-by-auth0-for-tenants



## X. D-014 session revocation and Next.js 16 compatibility revalidation — 2026-12-06

This public-documentation review supplements the earlier S/T/W evidence. It does not constitute ContractLens staging verification, vendor assurance or provider selection.

### X.1 WorkOS AuthKit session revocation

Current official WorkOS documentation establishes:
- AuthKit exposes a Sessions API to list a user's active sessions and revoke an individual session; the Widgets API also documents current-user session listing and revoke-one/revoke-all operations.
- WorkOS emits a `session.revoked` event when an issued session is revoked. The event can be consumed through its Events API or webhooks.
- WorkOS's Next.js integration handles cookie/session refresh and documents that an access token is validated locally; the generic `session.authenticate()` operation unseals session data and does not itself make a network call.
- WorkOS documents that a revoked session is rejected when subsequently used against WorkOS; event delivery and application-side processing still require reliable handling, retries, idempotency and monitoring.
- The public documentation does not provide a ContractLens-specific end-to-end revocation latency commitment or prove that the D-014 five-second cache, five-second active stream/download revalidation and 30-second global denial bounds are met.

### X.2 Auth0 session and token revocation

Current official Auth0 support/documentation establishes:
- JWT access tokens cannot be revoked after issuance and remain valid until expiry. Refresh-token revocation does not invalidate an already-issued JWT access token.
- OIDC Back-Channel Logout can notify eligible registered applications to clear their local sessions; Auth0's public support material identifies this as an Enterprise-subscription alternative for OIDC regular web applications.
- Back-channel logout does not automatically revoke all refresh tokens. Auth0 support documents that refresh tokens may remain usable after a back-channel session-expiry event unless the application takes additional action.
- Auth0 refresh-token revocation operations are documented as asynchronous/eventually consistent. Therefore, they cannot be used as the sole immediate enforcement mechanism for D-014.
- ContractLens must retain a local deny/session-version mechanism, short-lived authorisation cache, active-stream/download revalidation and idempotent handling of delayed, duplicated or out-of-order provider events.

### X.3 Next.js 16 framework compatibility evidence

- WorkOS's current AuthKit Next.js SDK documentation explicitly identifies `proxy.ts` for Next.js 16+, documents automatic session refresh and security-sensitive internal-header handling, and describes no-store/cache protections on authenticated requests.
- Auth0's current Next.js SDK v4 guidance documents the Next.js 16 `proxy.ts` convention and server-side session access for Server Components, Server Actions and API routes.
- These establish that both vendors document a Next.js 16 integration path. They do not prove compatibility with ContractLens's exact Next.js 16.3.6 dependency graph, existing route handlers, Server Actions, streaming lifecycle, Vercel deployment topology, cookie propagation, caching and failure paths.

### X.4 Gate disposition and decision impact

| Gate | WorkOS | Auth0 | Reason |
|---|---|---|---|
| IDP-05 D-014 local session revocation | OPEN | OPEN | Public mechanisms documented; no ContractLens multi-instance/cache/stream latency tests or binding provider commitment |
| IDP-10 exact-stack compatibility | OPEN | OPEN | Next.js 16 integration path documented; exact ContractLens 16.3.6/Vercel staging test not performed |
| IDP-13 D-018 recovery compatibility | OPEN | OPEN | This pass did not establish complete provider-specific recovery/factor-reset flows or prove they cannot bypass ContractLens organisational ownership checks |

**Comparative finding:** WorkOS provides a more directly documented native session-revocation API/event path. Auth0's immutable-until-expiry JWT behaviour and eventually consistent refresh-token revocation make ContractLens local denial especially important; Enterprise back-channel logout is a supplemental signal, not a substitute. This is a technical comparison, not a pass or final recommendation.

**No status is promoted to PASS.** D-020 remains OPEN. No provider account, connection, contract, source, dependency, configuration, secret, environment, deployment or production system was changed.

**Official evidence reviewed**
- WorkOS Sessions API: https://workos.com/docs/reference/authkit/session
- WorkOS session events: https://workos.com/docs/events
- WorkOS AuthKit sessions: https://workos.com/docs/authkit/sessions
- WorkOS AuthKit Next.js SDK: https://workos.com/docs/sdks/authkit-nextjs
- Auth0 access-token invalidation after logout (updated 10 September 2025): https://support.auth0.com/center/s/article/Invalidate-the-API-token-after-user-logout
- Auth0 back-channel logout and refresh-token behaviour (updated 10 September 2025): https://support.auth0.com/center/s/article/Refresh-token-with-token-flow-oauth-token-still-works-after-Back-channel-logout-invalidates-session
- Auth0 refresh-token revocation: https://tus.auth0.com/docs/secure/tokens/refresh-tokens/revoke-refresh-tokens
- Auth0 Next.js 16 SDK v4 guidance (31 July 2026): https://auth0.com/blog/handling-auth-nextjs16-with-server-actions-middleware/


## 8. D-020 provider account and factor recovery evidence — 2026-12-06

### WorkOS AuthKit

- The AuthKit password-reset API creates a one-time reset token. WorkOS states that resetting a user's password revokes all of that user's active sessions. This is useful provider-side containment, but does not establish ContractLens application-session, access-token, active-stream or local authorization revocation latency; D-014 remains independently mandatory.
- Hosted AuthKit MFA documentation describes TOTP enrollment and verification. The public material reviewed does not establish a complete built-in end-user lost-factor recovery-code journey or recovery assurance equivalent to D-018. Absence of a documented recovery-code flow is not proof that no support or product-specific process exists; written clarification remains necessary.
- The Widgets API documents an authenticated-user `removeMfaFactor` operation that deletes all TOTP factors and requires an elevated access token. The standalone MFA API also exposes permanent factor deletion. The reviewed public references do not settle the elevated-token issuance, freshness, user-presence, recovery identity-proofing, notification, audit, or lockout semantics needed for ContractLens acceptance.
- Hosted AuthKit currently has no self-service screen to list, rename, add another, or remove passkeys after enrollment. WorkOS documents dashboard-side passkey deletion by an administrator; the user must then use another authentication method. This creates an operational recovery dependency that needs a documented, independently verified support/admin procedure.
- WorkOS password reset and factor/passkey administration are identity-provider account controls only. They must never grant, transfer, restore or infer ContractLens tenant ownership or membership.

### Auth0

- Auth0 supports MFA recovery codes when enabled. The reviewed support guidance states that a user who has lost the enrolled device can authenticate with the recovery code. Recovery-code availability is configuration-dependent; public guidance indicates recovery codes are not enabled by default in the described Universal Login flow.
- Auth0 documents regeneration of an MFA recovery code through the Management API. The API operation replaces the existing recovery code and returns a new one. The Management API must remain server-side and tightly privileged; no Management API credential or reset capability may be exposed to the browser.
- Auth0 support guidance says that when a tenant member has lost access to all authenticators and the recovery code, an MFA reset request is required; support verifies the requesting tenant administrator's identity before handling the reset. The support process differs by account tier. This is provider-account support recovery, not ContractLens organisation-ownership recovery.
- Auth0 documents Management API operations to delete all authentication methods/authenticators for a user as a full MFA reset. A recovery-code login does not automatically trigger MFA re-enrollment; Auth0 support says that automatic re-enrollment flow is not supported. ContractLens must not assume that a successful recovery-code login restores the intended factor posture.
- Auth0 password reset expires the Auth0 server-side session, but Auth0 support documentation warns that the application session can remain active unless the application clears it. Existing JWT access tokens and refresh-token behaviour must be treated under the separate D-014 evidence already recorded; provider password reset alone is not proof of immediate ContractLens revocation.
- Auth0 distinguishes Dashboard tenant-member accounts from application end-user accounts. Resetting the end-user account does not reset a Dashboard administrator's credentials or MFA. ContractLens must not conflate provider administrative identities with ContractLens customer identities.

### Provider-neutral ContractLens implications (proposed acceptance controls)

1. Keep provider credential recovery, provider MFA reset and ContractLens organisational ownership recovery as separate workflows and authorization domains.
2. A provider recovery event, password reset, recovery-code login, factor deletion, passkey deletion, support intervention or email-address change must not itself change ContractLens tenant membership, owner status, billing authority, legal authority or identity-link ownership.
3. Before any ContractLens-initiated factor reset or identity recovery action, require the independently approved ContractLens re-verification path, record the actor, subject, tenant, reason, evidence class and outcome, notify the affected user through an independently established channel, and preserve an audit trail without recording secrets or recovery codes. These are proposed controls for review, not implementation authorization or a new D-018 approval.
4. After a factor/identity recovery event, invalidate ContractLens A2/A3 assurance records and require fresh authentication and factor enrollment/verification before protected actions. Do not silently treat a recovery code or provider support ticket as phishing-resistant A3 evidence.
5. Test lost-factor, lost-recovery-code, recovery-code replay, administrator reset, stale local session, outstanding JWT, outstanding refresh token, duplicate/out-of-order recovery events, identity-link conflict and cross-tenant ownership substitution cases in an isolated staging environment before accepting either provider.
6. Obtain written provider answers for recovery identity proofing, factor-reset authorization, recovery-code lifecycle, event/webhook coverage, session/token invalidation, administrator auditability, notification, support escalation and service-tier restrictions.

### Gate disposition

| Gate | WorkOS | Auth0 | Reason |
|---|---|---|---|
| IDP-02 A2 assurance | PARTIAL | PARTIAL | Recovery and reset lifecycle is not yet proven against ContractLens session-bound freshness/invalidation requirements |
| IDP-03 A3 assurance | PARTIAL | PARTIAL | Passkey/recovery paths and factor reset require factor-specific, session-bound staging evidence; recovery code is not A3 proof |
| IDP-05 D-014 revocation | OPEN | OPEN | Provider password/session behaviour does not prove ContractLens local denial, cache, active-stream or 30-second global revocation acceptance |
| IDP-13 D-018 recovery compatibility | OPEN | OPEN | Public provider flows are documented, but no ContractLens bypass tests or written provider recovery assurances exist |

**Disposition:** This review improves public-documentation coverage but does not pass or close any mandatory gate. D-020 remains OPEN; neither provider is selected. Vendor outreach, provider connection, implementation, account/contract changes and staging tests remain unauthorised.

### Public evidence reviewed

- WorkOS Password Reset API: https://workos.com/docs/reference/authkit/password-reset
- WorkOS AuthKit MFA: https://workos.com/docs/authkit/mfa
- WorkOS Passkeys: https://workos.com/docs/authkit/passkeys
- WorkOS MFA Factor API: https://workos.com/docs/reference/mfa/factor
- WorkOS Widgets Authentication API: https://workos.com/docs/widgets-api/authentication
- Auth0 MFA recovery troubleshooting: https://support.auth0.com/center/s/article/troubleshoot-auth0-multi-factor-authentication-issues
- Auth0 MFA reset request process: https://support.auth0.com/center/s/article/Account-Locked-MFA-Resets-Requests
- Auth0 recovery-code regeneration API: https://auth0.com/docs/api/management/v2/users/post-recovery-code-regeneration
- Auth0 recovery-code removal guidance: https://support.auth0.com/center/s/article/How-to-remove-a-user-s-recovery-code
- Auth0 recovery-code re-enrollment limitation: https://support.auth0.com/center/s/article/Automatic-MFA-Re-Enrollment-if-User-Logs-in-with-Recovery-Code
- Auth0 password-reset/local-session behaviour: https://support.auth0.com/center/s/article/Users-Do-Not-Appear-to-be-Logged-Out-After-Password-Reset
- Auth0 dashboard administrator versus application end-user distinction: https://support.auth0.com/center/s/article/unable-to-log-in-to-the-auth0-dashboard-despite-changing-password


## 9. D-020 evidence closure register — vendor responses versus ContractLens validation

This register separates evidence that must come from the provider from evidence ContractLens must generate itself. Public documentation is useful background but cannot substitute for either written service-specific commitments or ContractLens acceptance tests.

| Gate | Written provider response / contractual evidence still required | ContractLens-owned evidence still required | Current closure blocker |
|---|---|---|---|
| IDP-01 A1 token validation | Confirm supported token profiles, issuer modes, key-rotation/retirement behaviour and any plan-specific constraints | Exact configured issuer/client or API audience; positive and negative token tests; cross-environment rejection | OPEN pending exact configuration and tests |
| IDP-02 A2 step-up | Clarify provider challenge/session semantics, factor-reset signals and supported SSO step-up paths | Same-user/session/tenant/action challenge binding, 10-minute freshness, replay and invalidation tests | PARTIAL; custom evidence path not proven |
| IDP-03 A3 phishing-resistant proof | Confirm passkey/WebAuthn user-verification evidence and SSO assurance semantics; document any unsupported paths | Verify factor-specific user verification, 5-minute freshness, same-session/action binding, downgrade/replay rejection | PARTIAL; passkey/SSO proof not proven end-to-end |
| IDP-04 SSO assurance | Written claim/attribute mapping support for OIDC and SAML, per-connection controls, upstream MFA semantics and limitations | Trust allowlist, issuer/connection mapping, claim validation and fail-closed tests for each supported SSO path | PARTIAL; upstream assurance and per-connection proof incomplete |
| IDP-05 D-014 revocation | Event/API delivery guarantees, retry/order behaviour, revocation semantics, documented latency/SLA and token/session effects | Multi-instance local deny, 5-second cache/stream revalidation, 30-second global denial, delayed/duplicate/missing-event tests | OPEN; provider behaviour does not prove local D-014 |
| IDP-06 Tenant/workspace isolation | Confirm organization/connection claim semantics, lifecycle behaviour and relevant org/SCIM limits | Authoritative internal membership mapping; cross-tenant/workspace substitution, stale claim, suspended membership and IDOR tests | OPEN; implementation mapping and negative tests absent |
| IDP-07 Residency | Written primary/replica/backup/DR/failover/CDN/support/subprocessor locations and contractual region commitments | Map every ContractLens data class and processing path to the committed region/transfer schedule | PARTIAL; public statements do not establish full service-specific footprint |
| IDP-08 DPA/subprocessors | Applicable executed DPA, current subprocessor list, processing purpose, AI/no-training position, transfer terms, incident/deletion obligations | Legal/privacy review and data-flow/retention control mapping | PARTIAL; execution and exact terms outstanding |
| IDP-09 Backup/restore/portability | Written backup responsibility, frequency, RPO/RTO, restore assistance, export scope, credential/hash portability and deletion behaviour | Export/re-import and restore rehearsal; prove recovery objectives and document responsibility boundaries | OPEN; service-specific commitments and witnessed recovery absent |
| IDP-10 Exact-stack compatibility | Written confirmation of supported SDK/runtime constraints where public docs are ambiguous | Bounded isolated test on Next.js 16.3.6/Vercel covering proxy, routes, Server Actions, cookies, streaming, previews, caching and failures | OPEN; exact topology untested |
| IDP-11 Availability/support | Applicable SLA, support tier, incident severity response, escalation, maintenance and continuity terms | Operational runbook, alert routing, escalation rehearsal and service-dependency review | PARTIAL; no applicable written commitment |
| IDP-12 Commercial fit | Like-for-like 12/36-month B2B quote including connections, MAU, MFA, logs, regions, support, add-ons and overages | Cost model against approved segment/workload assumptions and capacity envelope | OPEN; comparable quote and validated usage assumptions absent |
| IDP-13 D-018 recovery compatibility | Written recovery identity-proofing, factor-reset authority, notification/audit, support escalation, recovery-event and plan limitations | Negative D-018 bypass, identity-link, owner-transfer and cross-tenant recovery tests | OPEN; provider recovery assurances and ContractLens tests absent |

### Vendor-only questions to obtain in writing if outreach is later authorised

1. **Assurance and SSO:** Which exact OIDC `amr`/assurance claims and SAML AuthnContext/attributes can be mapped, preserved and trusted per connection? What are the documented semantics for upstream MFA and phishing-resistant user verification, and which configurations are unsupported?
2. **Recovery:** What identity proofing is required for factor reset, passkey deletion, recovery-code regeneration and support-assisted recovery? Which actions are self-service versus administrator/support-only, what events are emitted, and what notification/audit records are available?
3. **Revocation:** What are the exact API/event delivery guarantees, retry semantics, ordering, latency commitments and behaviour for already-issued access/refresh tokens after password reset, factor reset, user disablement and session revocation?
4. **Data location and processing:** Provide the exact service-specific locations for primary data, replicas, backups, DR/failover, CDN, telemetry, support access and each subprocessor, plus the contractual mechanism for location changes and transfers.
5. **Backup and portability:** State backup frequency, retention, RPO/RTO, restore responsibility and assistance, exportable user/configuration fields, password-hash portability restrictions and deletion from replicas/backups.
6. **Legal/security:** Supply the applicable DPA and subprocessor schedule; clarify AI/model-training use, support access, incident notification, deletion certification, retention exceptions and transfer mechanisms.
7. **Service and commercial terms:** Supply the exact SLA/support tier, incident response commitments, availability exclusions, escalation route, and comparable 12-/36-month B2B pricing for the approved workload assumptions.
8. **Plan/region restrictions:** Identify any feature, MFA/SSO, recovery, log, region, retention or support capability that changes by plan, deployment type or selected region.

### Internal-only validation that cannot be delegated to a vendor

ContractLens must independently prove token validation; assurance-record binding and freshness; tenant/workspace authorization; local revocation and stream/cache denial; D-018 separation; identity-link uniqueness; audit integrity; exact-stack behaviour; restore/export procedures; and operational readiness. A provider statement that a feature exists is not proof that ContractLens uses it safely.

**Outreach boundary:** No vendor outreach is authorised by this register. It is a prepared question set only. Do not send questionnaires, emails, support tickets, sales requests or procurement enquiries without explicit user authorization. No staging tests or provider/account changes are authorised. D-020 remains OPEN.


## 10. IDP-06 source traceability and tenant-isolation acceptance matrix

### Current source baseline

Read-only inspection of `Pedurabo/ContractLens` `main`, baseline commit `9d1e4a5ff300920fcd28cf28b838cab795c88c8f`, found that `prisma/schema.prisma` contains only Document, DocumentChunk, Chat, Message and Citation. There is no identity, organisation, workspace, membership, role/permission, ShareGrant, audit or service-principal model in that schema. The eight route handlers below contain no visible principal/session/membership/tenant/permission enforcement calls. This is source evidence only, not a deployed exposure finding or penetration test.

| Route / schema | Current source evidence | Required target control | Test evidence required |
|---|---|---|---|
| Prisma `Document` | No tenant/workspace/creator association | Persist authoritative tenant, applicable workspace and creator provenance | Cross-tenant create/read/update/delete and relationship constraint tests |
| Prisma `Chat` / `Message` | Chat belongs to one document; message belongs to chat; no tenant key or verified request context | Enforce chat/document scope and derive message scope through authorized parent | Mismatched document/chat and cross-tenant message tests |
| Prisma `Citation` | Independent message/document foreign keys; no composite source-context invariant | Citation source must be an authorized source in the same analysis context | Cross-document citation substitution, unrelated-source and cross-tenant tests |
| `GET/POST /api/documents` | Unscoped list and upload; new document has no owner/tenant fields | Require principal/context; list only authorized scope; stamp tenant/workspace/creator server-side | Unauthenticated, no-membership, cross-tenant list and upload tests |
| `GET/DELETE /api/documents/[id]` | Lookup/delete by ID only | Scope lookup/mutation by authorized tenant and permission | Guessed/foreign ID read/delete and revoked membership tests |
| `GET /api/documents/[id]/chats` | Document and chat history resolved by ID/document ID | Authorize document and every returned chat/message/citation | Foreign document ID and parent-child substitution tests |
| `POST /api/chat` | Document and optional chat fetched independently; supplied chat is not explicitly checked against document | Verify same authorized document, tenant and workspace before retrieval/write/stream | Chat A + Document B substitution; foreign chat; membership revocation during stream |
| `POST /api/chat/multi` | Fetches all IDs and checks existence/status, then loads content | Authorize all documents before content access/provider call; require common scope | Mixed-tenant/workspace, one unauthorized ID among valid IDs, duplicates and stale membership |
| `POST /api/chat/stop` | Message fetched and updated by message ID; client content accepted | Authorize message→chat→document→tenant chain; define server-authoritative stop/persistence semantics | Foreign message ID, wrong tenant, already completed stream, tampered content and revocation tests |
| `POST /api/compare` | Two documents fetched independently by ID | Authorize both in common permitted scope before comparison | Cross-tenant pair, cross-workspace pair, one inaccessible document and existence-leakage tests |
| `POST /api/research` | Document and chunks fetched by document ID | Authorize before retrieval; every research tool and output remains inside the same scope | Foreign document, stale membership, tool-scope escape and stream-revocation tests |

### Mandatory acceptance matrix

| Case | Expected result |
|---|---|
| No authenticated principal | Deny every private tenant resource and mutation |
| Authenticated principal with no active membership | Deny; do not infer membership from provider organisation claims |
| Tenant A principal substitutes a valid Tenant B document/chat/message/citation ID | Deny without revealing protected metadata |
| User selects an organisation they do not belong to or whose membership is suspended/revoked | Deny before protected lookup |
| User selects a workspace outside their effective workspace scope | Deny; no implicit organisation-wide inheritance unless expressly approved and represented in policy |
| User changes tenant/workspace ID in body, query, path or header | Treat as selector only; independently verify membership and resource scope |
| User requests list, search, count, export or analytics | Return only authorized tenant/workspace scope; no cross-tenant aggregate leakage |
| Chat references a different document from the selected authorized document | Deny before content retrieval or message write |
| Citation message and cited document do not belong to the same authorized analysis/source context | Reject creation and deny read |
| Multi-document request contains one inaccessible or differently scoped document | Reject the entire request before any content is loaded or provider is called |
| Comparison contains documents outside one permitted common scope | Deny before comparison content is loaded |
| Research tool attempts another document, tenant or workspace | Deny; preserve original authorized scope for every tool call |
| Stop request references another user's/tenant's message | Deny without modifying message content or stop state |
| External collaborator has a grant for one document only | Permit only the exact grant actions; deny library listing, unrelated chat, search, citations and other resources unless separately granted |
| Provider token contains an organisation, role or permission claim that conflicts with internal membership | Internal ContractLens membership/policy wins; deny conflicting or stale context |
| Provider session is valid but ContractLens membership is revoked/suspended | Deny under D-014 within the approved propagation bound |
| Background job has missing/invalid tenant context | Fail closed; no global fallback |
| Ordinary tenant request uses an elevated/global database role | Reject architecture/test; cross-tenant access is not permitted |
| Tenant-scoped cache/object/signed URL is reused by another tenant | Deny; authorization precedes cache/object access and URL issuance |
| Tenant context is reused on a pooled database connection | Prove transaction-local context or reliable reset and cross-request isolation; otherwise fail the test |
| Platform support access lacks approved ticket, purpose, operator, tenant/resource scope or expiry | Deny and audit |

### Required implementation evidence before PASS

- A route-by-route positive and negative integration suite covering all current and future protected endpoints.
- Database integrity evidence for tenant ownership and parent-child consistency, including citation source-context constraints.
- Multi-instance tests for membership suspension/revocation and stale sessions/cache/streams.
- Cache, storage, search, exports, signed URLs and any background processing isolation evidence.
- Evidence that provider organisation/role claims cannot override ContractLens's authoritative membership and permission model.
- Explicit workspace membership/inheritance decision and a verified active-workspace selection contract.
- A review of ordinary and privileged database roles, any RLS configuration and connection-pool context reset behaviour.

**Status:** IDP-06 remains OPEN for WorkOS and Auth0. These are ContractLens-owned controls and tests; public provider documentation cannot pass them. No tests have been run and no implementation is authorised. Source evidence and exact file blob SHAs are recorded in architecture Section 17.21.


## 11. D-025 role/action consistency and resource-access acceptance matrix

This section traces approved D-025 against D-007–D-018 and D-021–D-023 and architecture Sections 4, 6–9, 20–22. It records design gaps and required tests; it does not amend approved decisions or authorise implementation.

| Area | Approved baseline | Consistency finding / unresolved detail | Required acceptance evidence |
|---|---|---|---|
| Admin membership | Admin may manage internal membership within organisation policy; no Owner transfer/final-Owner removal | D-015 says membership creation is not implied. Enumerate allowed existing-member actions; default-deny creation/invitation and privilege elevation until separately decided | Admin create/invite, role elevation, Owner transfer, final-Owner removal and self-delegation denied unless separately authorised |
| Admin delegated capabilities | External invite, ShareGrant create/modify/revoke, contract export and audit:read are separate Owner delegations; audit export remains Owner-only | Common delegation schema/lifecycle, expiry/review, exact scope and non-transitivity need specification | Capability substitution, scope escalation, expired/revoked delegation, onward delegation and audit-export attempts denied |
| Workspace membership | D-007: one default workspace per organisation initially; future multiple workspaces separate release | Section 4.3 says WorkspaceMembership is optional while D-025 requires workspace context; define automatic default-workspace association for initial release and future explicit membership policy | Stale/foreign workspace selection, suspended membership and cross-workspace resource access denied |
| Internal document visibility | Owner/Admin manage access within policy; Member only links/shares with already-authorised colleague | Decide whether workspace membership grants baseline document read or only eligibility for per-document grants; define precedence and revocation | Test default visibility, explicit grant/deny, recipient eligibility, removal, membership suspension and revocation propagation |
| External collaborator | Exact recipient-bound active ShareGrant only; no membership or onward share | Exact document:read content envelope is undefined; distinguish metadata/rendered text/chunks from original-file download/export | Guessed IDs, tenant discovery, chat/message/citation/history, binary download and export without exact action grant denied |
| Derived artifacts | D-023: derived access intersects parent and every required source; separate derived grant required | Must explicitly apply to external collaborator and support paths; document grant is not a derived-artifact grant | Derived artifact denied after any source loss/revocation; separate grant and current source authorization required |
| Platform support | D-017: separate platform principal, ticket-bound, dual control, max 60 minutes; content read-only after Owner and second platform approval | Support grant lifecycle and customer audit view need detailed design; exceptional legal/incident procedure is not approved | No standing access/impersonation; missing ticket/approver/Owner approval/resource scope/expiry denies; expiry and revocation terminate access |
| Audit | Owner read/export; Admin only separately delegated audit:read; export Owner-only; support events audited | Ensure support and delegated access events appear in tenant audit view without exposing platform secrets or other tenants | Cross-tenant audit isolation, audit-read scope, export separation, audit-of-audit and support event integrity tests |

### Required capability-separation register

The policy implementation must treat the following as distinct capability keys; none implies another:

- Internal membership administration versus membership creation/invitation.
- External-counterparty invitation.
- External ShareGrant creation.
- External ShareGrant modification.
- External ShareGrant revocation.
- Contract-data export.
- Tenant audit read.
- Tenant audit export (Owner-only under D-016).
- Platform support metadata access.
- Platform support customer-content access.
- Customer ownership recovery (D-018; not support authority).

Every Owner delegation should identify exact capability, grantee, tenant and optional workspace/resource scope, reason, effective/expiry or review time, revocation status and audit record. Delegations are non-transitive and cannot be self-issued. This is a proposed common record, not an approved schema.

### External collaborator action envelope

A current ShareGrant must be checked against recipient identity, exact document/artifact, requested action, expiry and revocation state on every access. document:read must be clarified to distinguish document metadata, rendered contract content, extracted text/chunks, original-file access, download and export. Document-only grants do not expose chat history, messages, citations, comparison, research, tool execution, derived artifacts, other documents, tenant audit or membership. D-023 requires a separate derived-artifact grant and current access to every required source. Until RA-04 is approved, no original-file download/export or derived access may be inferred from document read.

### Platform support access envelope

A support access grant must bind named operator, separate platform approver, verified ticket, purpose, exact tenant/resources/actions, required Owner approval, start and expiry no later than 60 minutes. Default access is operational metadata only. Customer-confidential content requires Owner approval and second platform approval, is read-only by default and excludes download/export/mutation/deletion/sharing/membership/policy changes. Support cannot impersonate a customer or use support access to perform customer-only actions. Derived artifacts require D-023 source-lineage and exact-resource authorization. Exceptional legal/incident access is not operational until its separate procedure is approved.

### Open clarification register

- RA-01 Admin membership action boundary and whether membership invitation/creation may ever be delegated separately.
- RA-02 one-default-workspace membership rule and future multi-workspace membership.
- RA-03 default document visibility and workspace/document ACL precedence.
- RA-04 exact external document-read content envelope.
- RA-05 common delegation lifecycle and non-transitivity.
- RA-06 support grant lifecycle, audit visibility and derived-artifact treatment.
- RA-07 exceptional legal/incident support procedure.

**Status:** D-025 remains approved; these clarifications remain OPEN. They must be resolved before final Design 1.0 approval. No tests or implementation were performed.

## 12. Approved RA-01–RA-07 resolutions and consolidated authorization acceptance

**Status:** APPROVED by explicit product-owner approval on 2026-12-06. D-025 remains the approved role/action baseline; this section records its approved enforcement clarifications without authorising implementation.

| ID | Proposed resolution | Controlling constraints |
|---|---|---|
| RA-01 Admin membership | Admin may view and suspend/revoke existing non-Owner memberships within assigned organisation scope. No membership creation/invitation, role/privilege elevation, Owner appointment/removal, self-grant or onward delegation by default. | D-008, D-015, D-021, D-025 |
| RA-02 Workspace membership | In the D-007 initial release, each active organisation membership resolves to exactly one server-controlled default workspace. Client IDs are selectors only. Suspension/revocation removes workspace eligibility. Multi-workspace is future scope. | D-007, D-014, D-025 |
| RA-03 Document visibility | Workspace membership is an eligibility/isolation boundary, not blanket document read. Proposed initial access: Owner within tenant/workspace, creator for own document, other Members/Admins only through exact internal resource grant, Reviewers through exact assignment, External Collaborators through exact ShareGrant. | D-015, D-025 |
| RA-04 External document read | document:read means in-app rendered document viewing, metadata required for identification and rendered text/chunks. No original binary download, export, print-to-file, chat, citation, analysis, research or derived artifact. | D-023, D-025 |
| RA-05 Delegation | Owner-only, exact capability/grantee/tenant/workspace/resource, purpose, mandatory expiry, A2, audit, immediate revocation; non-transitive and rechecked at use. No capability implies another. | D-008, D-016, D-021, D-025 |
| RA-06 Support grant | Separate JIT platform principal/grant, named operator plus different platform approver, ticket, purpose, exact scope, max 60 minutes and A3 phishing-resistant operator step-up. Customer content additionally requires Owner approval; read-only. Tenant audit view exposes scoped support events without platform secrets. | D-017, D-022, D-023 |
| RA-07 Exceptional support | Only documented legal compulsion or active security incident; two distinct platform approvers separate from operator, exact necessity/scope, A3 phishing-resistant operator step-up, max 60 minutes, audit, prompt Owner notification when permissible and independent post-event review. | D-017, D-018, D-022 |

### Consolidated enforcement invariant

Allow only when the verified principal, active tenant membership or exact special grant, server-resolved workspace, resource relationship, operation permission, grant/delegation status, retention/legal-hold state, D-023 source lineage, D-021 assurance and D-014 revocation checks all pass. A provider role claim, client-supplied ID, cached result, support ticket or prior generated output is not an authorization grant.

### Required verification evidence before implementation acceptance

- Route-by-route positive/negative authorization matrix for every API route, server action, background job, stream, export, citation, search/cache and file access path.
- Admin membership/delegation tests, including no self-grant, no transitivity and capability separation.
- Default-workspace derivation and cross-organisation selector rejection.
- Explicit document ACL and reviewer assignment tests; no blanket workspace read.
- External ShareGrant content-envelope tests, including raw binary/download and derived-resource denial.
- D-023 complete-source lineage and source-revocation invalidation tests.
- Support routine and exceptional grant lifecycle, dual control, Owner approval, expiry, notification and audit tests.
- D-014 five-second cache/stream revalidation and 30-second global denial evidence.
- D-021 A2/A3 freshness, binding and invalidation evidence.
- D-016/D-022 audit access, export separation, integrity and tenant isolation tests.

**Disposition:** RA-01–RA-07 are approved policy and normative for the P1-A design baseline. D-020 remains OPEN; no staging tests, vendor outreach or implementation are authorised.

## 13. Consolidated authorization model — final consistency review

**Status:** Final authorization-policy consistency review completed after explicit approval of RA-01–RA-07. This is not complete P1-A approval or implementation evidence.

The consolidated request decision is the intersection of:
1. Verified session and immutable provider identity binding to an internal ContractLens principal.
2. Active organisation membership or exact, separate ShareGrant/SupportAccessGrant principal path.
3. Server-resolved default workspace for the active organisation.
4. Tenant/workspace-scoped resource lookup and validated parent-child relationships.
5. Role operation permission plus any exact resource grant or Owner delegation.
6. Resource state, grant/delegation status, expiry and revocation.
7. Retention and legal-hold restrictions.
8. D-023 parent and all-required-source lineage for derived resources.
9. D-021 A2/A3 freshness and action/resource binding.
10. D-014 session, permission, cache and active-stream revocation.
11. D-017 support grant and audit controls for platform support; no customer-role fallback.

The approved RA package defines Admin's bounded membership administration; one server-resolved default workspace; explicit document visibility rather than blanket workspace read; the exact external in-app document-read envelope; non-transitive Owner delegations; routine JIT support with Owner approval for customer content, A3 operator step-up and a 60-minute maximum; and exceptional legal/incident access with two platform approvers, A3, audit and notification/review.

**Consistency result:** No direct policy contradiction remains between the approved authorization model and D-007, D-008, D-014–D-018, D-021–D-023 and D-025. D-020 provider selection and evidence gates remain OPEN. Exact route-level tests, exact-stack compatibility and implementation evidence remain outstanding. No tests or implementation were performed.


## 14. RA-01–RA-07 approval and Design 1.0 disposition — 2026-12-06

The product owner explicitly approved all seven authorization clarifications. Sections 12–13 now record the approved RA package and the final authorization-policy consistency review. D-025 remains the approved role/action matrix; the RA decisions add deterministic resource-level, delegation and privileged-support enforcement semantics.

**Design status:** Consolidated Design 1.0 baseline ready for complete-design review. Complete P1-A approval remains pending D-020 provider selection/evidence closure or explicit acceptance of a documented bounded provider limitation and revised provider decision. No provider is selected. No vendor outreach, staging tests, implementation or production changes are authorised.

## 15. D-020 consolidated provider-evidence closure register — 2026-12-06

### 15.1 Purpose, evidence classes and decision rule

This is the controlling gate-by-gate D-020 closure register. It reconciles the original IDP-01–IDP-13 eligibility matrix, provider-specific public-documentation reviews in Sections S–X, the recovery review in Section 8, the vendor-versus-ContractLens ownership register in Section 9, and the IDP-06 source review in Section 10.

**Status convention:** OPEN means mandatory evidence is absent; PARTIAL means some relevant public capability or terms are documented but the acceptance condition is not met; PASS may be assigned only after the full gate-specific exit evidence is reviewed and accepted. Neither candidate has any PASS gate recorded in this register. WorkOS/Auth0 status pairs below are not an overall provider score.

**Evidence classes**
- **PUB:** public provider documentation/pricing/terms already reviewed. Public statements establish documented product behaviour only; they are not a provider commitment, ContractLens acceptance test or proof of configured behaviour.
- **WRITTEN:** provider-specific, service/plan/region applicable written commitment, executed contract/DPA, or written answer. Requires authorised vendor outreach; none is authorised at this time.
- **INTERNAL:** ContractLens-owned architecture, source, configuration, integration, operational procedure or acceptance evidence. Some require source changes, provider connections or tests; none are authorised by this register.
- **OWNER:** explicit product-owner decision or acceptance of residual risk/assumptions.

### 15.2 Controlling 13-gate register

| Gate | WorkOS | Auth0 | Evidence already established | Missing exit evidence / closure condition | Evidence owner | Current permissible next step |
|---|---|---|---|---|---|---|
| IDP-01 A1 token validation | OPEN | OPEN | PUB: WorkOS discovery/JWKS, issuer and client_id binding (default AuthKit token has no aud); Auth0 custom API audience and separate ID-token validation model. | WRITTEN: exact supported token/issuer modes and key-rotation constraints if ambiguous. INTERNAL: selected-environment issuer/client or API audience configuration, trusted JWKS, token-purpose separation, algorithm allowlist, clock rules and complete positive/negative validation tests, including cross-environment and callback replay. | Provider for token contract; ContractLens security for implementation/tests. | Preserve provider-neutral contract and negative-test specification. Tests/configuration require separate approval. |
| IDP-02 A2 step-up | PARTIAL | PARTIAL | PUB: WorkOS backend TOTP challenge/verify path and AuthKit passkey transaction signal; Auth0 Post-Login Action authentication methods and newer challengeWith flow. | WRITTEN: provider-specific factor/reset/SSO semantics and plan limitations. INTERNAL: fresh server-verifiable A2 record bound to internal user, provider/app session, tenant, action and factor; <=10-minute freshness, single use, replay/mismatch/reset/recovery invalidation tests. | Provider + ContractLens security. | Maintain common assurance contract; no factor or session integration until separately authorised. |
| IDP-03 A3 phishing-resistant proof | PARTIAL | PARTIAL | PUB: passkey/WebAuthn capability and documented user-verification properties; Auth0 method-specific Action evidence. | WRITTEN: precise passkey/user-verification and SSO assurance semantics. INTERNAL: fresh phishing-resistant event bound to user/session/tenant/action within five minutes; user verification, factor identity, downgrade, replay, session reuse and recovery/reset negative tests. Generic MFA/AMR is insufficient. | Provider + ContractLens security. | Keep A3 fail-closed; no claim of A3 support acceptance. |
| IDP-04 Enterprise SSO assurance | PARTIAL | PARTIAL | PUB: SAML/OIDC SSO support; WorkOS MFA gaps for SSO; Auth0 OIDC claim mapping/SAML AuthnContext and Action mechanisms. | WRITTEN: per-connection upstream assurance semantics, trusted claim mapping, freshness, unsupported configurations and plan limits. INTERNAL: issuer/connection allowlist, OIDC AMR/ACR and SAML AuthnContext mapping, factor-specific trust and missing/ambiguous/stale claim denial tests for every supported SSO path. | Provider + ContractLens security. | Keep SSO assurance unsupported for protected A2/A3 actions unless independently proven; no new SSO path. |
| IDP-05 D-014 local session revocation | OPEN | OPEN | PUB: WorkOS list/revoke session APIs and session.revoked event path; Auth0 JWT access tokens remain valid until expiry, refresh revocation is eventually consistent, and eligible OIDC back-channel logout is supplemental. | WRITTEN: event/API delivery, retry/order, latency, token/session and password/factor-reset semantics, applicable service commitment. INTERNAL: local deny/session-version, multi-instance propagation, <=5-second auth cache, active stream/download revalidation <=5 seconds, global denial <=30 seconds after commit, delayed/duplicate/out-of-order/missing event tests. | Provider for event contract; ContractLens engineering/operations for D-014 proof. | Preserve local-deny architecture and test plan; no provider event connection or tests. |
| IDP-06 Tenant/workspace isolation | OPEN | OPEN | INTERNAL source review: baseline schema has no identity/org/workspace/membership/role/ShareGrant/audit model; inspected routes show no visible principal/membership/tenant authorization. Target isolation and negative matrix are recorded in Section 10. | INTERNAL: approved implementation with authoritative ContractLens membership/workspace mapping, tenant-scoped parent-child integrity, all-route positive/negative tests, cross-tenant/workspace substitution, stale/suspended membership, background job/cache/storage/signed URL and database-role/RLS/pool-context evidence. Provider org claims remain non-authoritative. | ContractLens architecture, engineering and security. | Source review and target invariants are recorded; no code/schema changes or tests. This is not a production exposure finding. |
| IDP-07 Data residency | PARTIAL | PARTIAL | PUB: WorkOS reviewed primary/backup regions (US East/US West); Auth0 public-cloud broad region options and known global CDN/support/subprocessor processing caveats. | WRITTEN: exact service-specific primary, replica, backup, DR/failover, CDN, telemetry, support and subprocessor locations; contractual region/transfer commitments and change notice. INTERNAL/OWNER: map each ContractLens data class and flow to customer requirements and accept or reject residual transfers. | Provider; ContractLens privacy/legal and product owner. | Existing public footprint may be compared; no region selection or data transfer configuration. |
| IDP-08 DPA and subprocessors | PARTIAL | PARTIAL | PUB: WorkOS public DPA/subprocessor materials; Auth0/Okta DPA Rev 011426 and subprocessor list reviewed, including processing/deletion/objection provisions. | WRITTEN: applicable executed ContractLens DPA/order terms, current service-specific subprocessor schedule, AI/model-training/no-training position, processing purpose, transfer mechanism, incident notice, deletion/retention and audit terms. OWNER: privacy/legal acceptance and data-flow mapping against Section 25. | Provider; ContractLens privacy/legal and product owner. | Public-term comparison only; no DPA execution, vendor contact or legal certification. |
| IDP-09 Backup, restore and portability | OPEN | OPEN | PUB: WorkOS data/session APIs and Auth0 public-cloud backup/restore responsibility constraints and export limitations reviewed; Auth0 public-cloud backup/restore is customer-managed, and password hashes are not included in ordinary user export. | WRITTEN: backup frequency/retention, RPO/RTO, restore responsibility/assistance, export scope, credential/hash portability and deletion from backups/replicas. INTERNAL: export/re-import and restore rehearsal, reconciliation, recovery evidence and approved objectives. | Provider + ContractLens operations/security. | Maintain responsibility matrix and recovery design; no exports, restore tests or provider-side backup assumptions. |
| IDP-10 Exact-stack compatibility | OPEN | OPEN | PUB: both SDKs document a Next.js 16 integration path using proxy.ts; not proof for ContractLens's exact stack. | INTERNAL: separately authorised isolated staging test on Next.js 16.3.6 and actual Vercel topology: proxy, route handlers, Server Actions, cookies/headers, streaming, preview domains, cache/no-store, revocation and failure paths. WRITTEN only if provider support/runtime ambiguity remains. | ContractLens engineering; provider only for unresolved support questions. | Preserve exact-stack test plan; no staging connection or test. |
| IDP-11 Availability and support | PARTIAL | PARTIAL | PUB: WorkOS published support tiers and conditional SLA offer; Auth0 published tier/support and Enterprise SLA descriptions. | WRITTEN: applicable SKU/order-form SLA, uptime definition/exclusions, severity response and resolution commitments, support hours, escalation, maintenance, continuity and service-specific remedies. OWNER: accept operational fit and costs. | Provider; ContractLens operations/product. | Public tier comparison only; no tier purchase or SLA assumption. |
| IDP-12 Commercial fit | OPEN | OPEN | PUB: WorkOS official public list prices: AuthKit up to 1M MAU free; first 1–15 SSO connections $125/connection/month; first 1–15 Directory Sync connections $125/connection/month; optional custom domain $99/month, log streaming $125/month/SIEM connection, event retention $99/million stored events/month. Auth0 official 2026 public material: B2B Essentials starts $150/month up to 500 MAU and includes 3 Enterprise SSO connections; Free plan lists 5 customer organisations, one Enterprise Connection and SCIM. OWNER APPROVED 2026-12-06: 12-month base-case new-customer cohort of 7 organisations (2 small firms, 4 mid-sized, 1 enterprise), 506 provisioned human identities, 279 ContractLens-defined MAU, 3 provisional SSO-enabled organisations/connections and 2 provisional SCIM-enabled organisations/connections. Read-only list-price arithmetic is recorded in numeric schedule Section 15: WorkOS $625/month ($7,500 annualised; $22,500 over 36 months) for the 3 SSO + 2 Directory Sync connections; Auth0 B2B Essentials $150/month starting-price reference ($1,800 annualised; $5,400 over 36 months), with SCIM billing and complete entitlements unresolved. ContractLens, WorkOS and Auth0 MAU definitions are not equivalent. | WRITTEN: like-for-like 12/36-month B2B quote with provider-specific billable-MAU treatment, SSO/SCIM connection definitions, MFA, logs/retention, regions, support, add-ons, overages, implementation and renewal assumptions. INTERNAL: confirm Auth0 SCIM connection/billing treatment, exact B2B SKU/organisation entitlements, WorkOS applicable plan/annual-credit terms and all unpriced requirements. | Product owner/finance for assumptions; provider for written quote; product/engineering for workload definitions. | Approved base-case volume input and read-only public list-price baseline are available. They are not comparable quotes or a cost winner. Written quote collection still requires separate explicit vendor-outreach authorisation. |
| IDP-13 D-018 recovery compatibility | OPEN | OPEN | PUB: WorkOS password-reset session revocation, MFA factor removal and passkey admin limits; Auth0 recovery codes, MFA reset and support-mediated recovery behaviours. | WRITTEN: identity proofing, factor reset/deletion authority, recovery-code regeneration, support escalation, events, notifications, audit and plan limits. INTERNAL: negative tests proving provider recovery cannot bypass ContractLens D-018, transfer Owner authority, link an identity to another user or cross tenant; invalidate A2/A3 and notify. | Provider + ContractLens security. | Keep ContractLens D-018 independent; no recovery or support reset operation. |

### 15.3 Consolidated status and evidence ownership

| Status | WorkOS | Auth0 | Meaning |
|---|---:|---:|---|
| PASS | 0 | 0 | No gate has met its complete acceptance condition |
| PARTIAL | 6 | 6 | IDP-02, IDP-03, IDP-04, IDP-07, IDP-08, IDP-11 |
| OPEN | 7 | 7 | IDP-01, IDP-05, IDP-06, IDP-09, IDP-10, IDP-12, IDP-13 |

**Provider comparison is not a selection:** WorkOS retains the conditional D-019 evaluation preference and Auth0 remains the fallback comparison candidate. Neither is selected, and no weighted score may be calculated while mandatory gates are OPEN/PARTIAL.

### 15.4 Closure sequence and authorisation dependencies

1. **Public-evidence reconciliation (permitted, read-only):** maintain exact source URLs, document dates, service/plan/region applicability, and contradictions in Sections S–X and this register. Public documentation cannot close WRITTEN or INTERNAL requirements.
2. **Internal design closure (permitted, no-write to product systems):** maintain provider-neutral token, assurance, tenant-isolation, revocation, recovery, residency, data-processing, backup and operational contracts. Define the representative workload assumptions needed for a comparable quote; do not invent customer volumes or budgets.
3. **Owner decision / outreach boundary:** representative base-case workload/segment assumptions were approved on 2026-12-06 and are recorded in the numeric schedule. This satisfies the workload-approval input for IDP-12. Vendor outreach remains a separate decision: until explicitly authorised, no questionnaires, emails, sales/support tickets, quote requests or contract discussions.
4. **Separate test authorisation required:** define an isolated non-production environment, test data, provider account/connection, test cases, access and cleanup/rollback plan. No staging test, provider connection, test account or integration is authorised by this register.
5. **Implementation authorisation required separately:** source/schema/dependency/secret/environment/deployment changes and production use require explicit approval after the design/provider decision.
6. **Final D-020 decision:** after all mandatory evidence is available, record each gate PASS, FAIL or explicitly accepted bounded exception with owner, rationale, expiry/review date and compensating control. A weighted score cannot override a failed mandatory security, privacy, recovery or tenant-isolation requirement. Product owner then makes an explicit provider decision and approves or revises D-019/D-020.

### 15.5 Current closure disposition

**D-020 remains OPEN. No provider is selected.** The public-documentation review is substantially consolidated, but none of the 13 gates is PASS for either provider. IDP-06 source findings are limited to the inspected baseline and routes; they are not a penetration test or proof of live production exposure.

The next authorised work is limited to read-only public-evidence reconciliation and internal design/assumption preparation. Written provider commitments require explicit vendor-outreach authorisation. ContractLens integration/acceptance tests require separate staging/test authorisation. Implementation and production changes remain unauthorised. P0 remains frozen.

## 16. Internal no-numbers provider commercial workload assumptions baseline — 2026-12-06

The standalone controlling qualitative baseline is `docs/product-vision/P1_A_PROVIDER_COMMERCIAL_WORKLOAD_ASSUMPTIONS.md`, approved by the product owner on 2026-12-06. It defines a common WorkOS/Auth0 comparison across small law firms (secondary), mid-sized organisations (primary) and large enterprises (primary), with no numeric workload quantities, budget, forecast or capacity claim.

The baseline covers tenant and identity population definitions; authentication/session events; SAML/OIDC connection topology; Directory Sync/SCIM; MFA/passkey/A2/A3 assurance; custom domains and environments; audit/logging; residency and data processing; support/SLA; backup/recovery/portability; qualitative routine and peak event patterns; quote-normalisation rules; unknowns and approval boundaries.

**Important separation:** the existing P0 capacity workload profiles and sensitivity analysis contain synthetic numeric scenarios. Those values remain unvalidated planning inputs and are not adopted as approved commercial quantities, customer forecasts or provider quote assumptions by this P1-A baseline. The P1-A no-numbers baseline is the stable qualitative reference. The blank separately versioned input template is `docs/product-vision/P1_A_PROVIDER_COMMERCIAL_NUMERIC_ASSUMPTIONS_SCHEDULE.md`. Any numeric entry requires evidence provenance and separate explicit product-owner approval.

**Approval scope:** Qualitative baseline approved; numeric quantities, forecasts and budgets remain unapproved. The separate numeric schedule is blank and controlled.

**Current disposition:** IDP-12 remains OPEN for both candidates. No comparable quote, cost model, budget, provider score or provider selection is produced. This internal documentation does not authorise vendor outreach, quote requests, provider connections, staging tests, implementation or production activity. D-020 remains OPEN; P0 remains frozen.


## 17. Product-owner approval and numeric schedule control — 2026-12-06

The product owner approved the qualitative workload baseline referenced in Section 16. The approved document is `P1_A_PROVIDER_COMMERCIAL_WORKLOAD_ASSUMPTIONS.md`. A separate blank input template, `P1_A_PROVIDER_COMMERCIAL_NUMERIC_ASSUMPTIONS_SCHEDULE.md`, has been created to preserve evidence provenance and approval history for any future numeric values.

No numeric quantities have been entered or approved. Existing synthetic P0 capacity scenarios remain separate and unvalidated. Numeric assumptions require an identified source, unit/measurement definition, calculation where relevant, limitations, named owner and explicit approval. Provider-specific quote fields remain NOT REQUESTED until separate outreach authorisation.

**Disposition:** IDP-12 remains OPEN for WorkOS and Auth0; no comparable quote, score or selection. This approval authorises neither vendor outreach nor quote requests, provider connections, staging tests, procurement, implementation or production activity. D-020 remains OPEN; P0 remains frozen.


## 18. Product-owner approval of numeric commercial input schedule — 2026-12-06

The product owner explicitly approved the blank numeric assumptions schedule `P1_A_PROVIDER_COMMERCIAL_NUMERIC_ASSUMPTIONS_SCHEDULE.md` as the controlled structure for future evidence-backed entries. This is approval of the template and its provenance/normalisation rules only; it is not approval of any quantity, forecast, budget, price or capacity assumption.

All numeric fields remain TBD, quote fields remain NOT REQUESTED, and cost totals remain NOT CALCULATED. Synthetic P0 capacity scenarios remain excluded. Numeric values require authorised source evidence or explicit owner-supplied values, defined units/windows, provenance, limitations and separate owner approval. No P0 evidence work, customer-data extraction, vendor outreach, quote request, provider connection, staging test or implementation is authorised.

**Disposition:** template structure APPROVED; numeric inputs NOT APPROVED; IDP-12 remains OPEN for both candidates; D-020 remains OPEN; P0 remains frozen.


## 19. Product-owner approval — numeric evidence-intake framework — 2026-12-06

The product owner approved the evidence-intake and validation framework for future numeric commercial assumptions. Each proposed value must have an exact definition, unit and measurement period, segment applicability, evidence source/date, calculation method where derived, limitations/confidence, named owner and separate explicit approval. Conflicting evidence must be reconciled; absent values remain TBD rather than zero.

Approval is limited to this process. No numeric quantities or forecasts are approved, no customer data may be extracted under this decision, and the synthetic P0 capacity scenarios remain excluded. No vendor outreach, quote request, provider connection, staging test, implementation or production activity is authorised.

**Disposition:** evidence-intake framework APPROVED; numeric values NOT APPROVED; IDP-12 remains OPEN for both candidates; D-020 remains OPEN; P0 remains frozen.


## 20. IDP-12 approved customer and identity forecast input — 2026-12-06

The product owner explicitly approved the generated 12-month base-case customer and identity-population forecast on 2026-12-06. This supersedes the earlier Section 16–19 statements that no numeric quantities or forecasts had been approved and that the numeric schedule remained blank. Those earlier entries accurately record the historical state before the forecast approval; they are not the current disposition.

**Approved common ContractLens planning inputs for IDP-12:**

- 7 new customer organisations over 12 months: 2 small law firms, 4 mid-sized organisations and 1 large enterprise.
- Month-12 new-customer cohort: 506 provisioned human identities and 279 ContractLens-defined MAU.
- Provisional feature attachment: 3 SSO-enabled organisations/production connections and 2 SCIM-enabled organisations/production connections.
- LOW / UNVALIDATED confidence; generated assumptions, not measured customer facts, signed commitments, qualified pipeline or provider-billable units.
- Existing opening customer/identity population remains UNKNOWN, not zero. Sustainable customer capacity remains NOT ESTABLISHED.

The complete segment-level calculations, definitions, phasing, limitations and approval record are in `P1_A_CUSTOMER_AND_IDENTITY_POPULATION_FORECAST_DRAFT.md` and `P1_A_PROVIDER_COMMERCIAL_NUMERIC_ASSUMPTIONS_SCHEDULE.md`.

**IDP-12 status:** OPEN for WorkOS and Auth0. The owner-approved workload input is now available, but neither provider has a comparable written 12/36-month B2B quote. Provider-specific MAU treatment, SSO/SCIM billable units, plan entitlements, MFA, logs/retention, region, support, add-ons, overages, implementation and renewal terms still require reconciliation. No provider score or selection is permitted.

No vendor outreach or quote request is authorised by this update. Public evidence review and internal modelling only; provider connections, staging tests, procurement, implementation and production activity remain unauthorised. P0 remains frozen and its synthetic values remain excluded.

**Disposition:** IDP-12 workload-approval input SATISFIED; provider commercial comparison OPEN; D-020 OPEN; no provider selected.


## 21. Public list-price reconciliation for approved base case — 2026-12-06

The read-only public-price baseline is recorded in Section 15 of `P1_A_PROVIDER_COMMERCIAL_NUMERIC_ASSUMPTIONS_SCHEDULE.md`. Official sources reviewed on 2026-12-06:

- WorkOS Pricing: https://workos.com/pricing
- Auth0 B2B pricing guidance, 25 August 2026: https://auth0.com/blog/whatever-you-are-building-auth0-has-a-plan/
- Auth0 B2B plan changes, 12 February 2026: https://auth0.com/blog/auth0-b2b-plans-upgraded/
- Auth0 Pricing: https://auth0.com/pricing
- Auth0 MAU counting definition, updated 2 September 2026: https://support.auth0.com/center/s/article/What-is-counted-in-Monthly-Active-Users-MAU

For the approved base-case cohort, public WorkOS arithmetic is $625/month for three SSO connections and two Directory Sync connections at the currently published $125/month per connection for each product. AuthKit user management is publicly listed as free up to one million MAU. Optional custom domain, log streaming, event retention and annual-credit terms are excluded.

Auth0's official 25 August 2026 guidance states B2B Essentials starts at $150/month for up to 500 MAU and includes three Enterprise SSO connections. The Free plan includes five customer organisations, one Enterprise Connection and SCIM according to the current public materials. Seven forecast customer organisations exceed the Free-plan organisation allowance. The $150 amount is only a starting-price reference; exact B2B SKU entitlement, the SCIM connection/billing model, MAU reconciliation and optional enterprise features remain to be confirmed.

The ContractLens MAU planning definition is not interchangeable with either provider's billable-MAU definition. WorkOS counts calendar-month user actions such as sign-up, sign-in or profile update; Auth0 counts unique user IDs that issue tokens under specified activity events. The 279 ContractLens MAU must not be treated as a guaranteed provider billable quantity.

**Disposition:** read-only public price comparison prepared; WorkOS $625/month and Auth0 $150/month are non-equivalent indicative list-price references only. No like-for-like cost winner, weighted score, budget, TCO, quote or provider selection. IDP-12 and D-020 remain OPEN. No vendor outreach, quote request, provider connection, staging test, procurement, implementation or production activity authorised. P0 remains frozen.


## 22. Product-owner free-only identity decision — 2026-12-06

The product owner directed that only free packages/services may be used. Paid identity-provider plans, per-connection charges, paid infrastructure add-ons and upgrades are excluded. If a capability cannot be delivered safely without payment, defer it and continue product development without it.

### 22.1 WorkOS/Auth0 managed-service disposition

- **WorkOS:** AuthKit user management is free within the published MAU allowance and all staging connections are free. Production SSO and Directory Sync connections are billed per connection. The approved base case assumes three SSO-enabled organisations/connections and two SCIM-enabled organisations/connections; WorkOS therefore does not meet the free-only production requirement for the complete planned scope.
- **Auth0:** the current Free plan lists 25,000 MAU, five organisations, one Enterprise Connection and SCIM. The approved base case contains seven organisations and three SSO connections. Auth0 Free is therefore not a complete fit for the approved cohort.
- **Disposition:** neither WorkOS nor Auth0 managed production plan is selected. Their prior public pricing entries are retained as historical research only. No vendor outreach, quote request, account, paid plan, connection or upgrade is authorised.

### 22.2 Free self-hosted alternative

The free-only implementation path uses MIT-licensed open-source packages:

| Package | Intended role | Evidence |
|---|---|---|
| `better-auth` | Core authentication, accounts and sessions | MIT package/repository |
| `@better-auth/sso` | Self-managed OIDC/SAML 2.0 enterprise SSO | MIT npm package |
| `@better-auth/scim` | Inbound SCIM 2.0 user/group provisioning | MIT npm package |
| Better Auth Organization plugin | Organisation/membership primitives, subject to ContractLens policy mapping | Official plugin documentation |

Sources: https://github.com/better-auth/better-auth ; https://www.npmjs.com/package/@better-auth/sso ; https://www.npmjs.com/package/@better-auth/scim ; https://better-auth.com/docs/plugins/sso ; https://better-auth.com/docs/plugins/scim ; https://better-auth.com/docs/adapters/prisma .

This is a self-hosted library stack, not a managed identity provider. The SSO plugin supports operator-registered OIDC/SAML connections; SCIM supports multiple isolated provisioning connections. Self-service SSO onboarding and managed directory-sync services are excluded because Better Auth places self-service onboarding/managed features under its paid Better Auth Infrastructure offering. No Better Auth Infrastructure package/service may be used.

### 22.3 Mandatory limitations and acceptance controls

1. No paid plan or service is introduced. Package MIT licences do not eliminate hosting, database, email, support, backup or operations costs.
2. Customer SSO connections are operator-managed only; self-service SSO setup is deferred.
3. SCIM user/group provisioning never grants ContractLens access or role by itself. Membership, role projection, deprovisioning and session invalidation remain application-controlled.
4. SCIM requires native interactive database transactions. Prove compatibility with the exact Prisma 7.10/PostgreSQL adapter before enabling the plugin.
5. Better Auth's user/session/organisation model must be mapped to the approved ContractLens principal, tenant, membership and default-workspace design; do not let plugin defaults supersede RA-01–RA-07 or D-007–D-025.
6. Revalidate issuer+subject identity binding, A1/A2/A3 evidence, SSO trust, D-014 revocation, D-018 recovery, D-022 audit, D-023 lineage and all tenant/resource isolation tests.
7. If an enterprise customer's IdP or directory requires a paid plan on their side, that connection is deferred; ContractLens does not purchase it.

### 22.4 Revised gate disposition

D-020's WorkOS/Auth0 managed-provider selection is CLOSED FOR CURRENT RELEASE SCOPE AS DEFERRED / NO MANAGED PROVIDER SELECTED. This is not a PASS for any historical IDP-01–IDP-13 gate. The prior WorkOS/Auth0 gate matrix is retained as historical evidence, not as the active implementation acceptance matrix.

The active next step is the read-only F0 compatibility preflight in `P1_A_FREE_ONLY_AUTHENTICATION_IMPLEMENTATION_PLAN.md`. No package installation, schema/migration, source change, test execution, provider connection, paid service, environment/secret change, deployment or production activity is claimed complete. P1-A revised complete-design approval remains outstanding; P0 remains frozen.

**Disposition:** free-only Better Auth open-source path selected for detailed design/preflight; managed WorkOS/Auth0 not selected; Better Auth Infrastructure excluded; self-service SSO deferred.
