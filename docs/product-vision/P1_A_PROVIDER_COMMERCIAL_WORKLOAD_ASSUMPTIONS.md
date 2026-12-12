# ContractLens — P1-A Provider Commercial Workload Assumptions Baseline

**Status:** Qualitative baseline APPROVED by product owner on 2026-12-06; no numeric workload values approved  
**Date:** 2026-12-06  
**Project:** ContractLens  
**Decision context:** D-020 / IDP-12 Commercial Fit  
**Branch:** `product/enterprise-platform-vision`  
**Classification:** INTERNAL_PLANNING_ASSUMPTIONS  
**Authority:** Planning and quote-normalisation only. This document does not authorise vendor outreach, quote requests, procurement, provider accounts/connections, staging tests, implementation, infrastructure changes or production activity.

## 1. Purpose

Establish one consistent, provider-neutral description of the customer and identity workload ContractLens intends to support, so WorkOS and Auth0 can eventually be compared against the same requirements and commercial assumptions.

This is deliberately a **no-numbers baseline**. It defines customer segments, workload characteristics, capabilities, cost drivers, comparison definitions and unknown inputs. It does not assign customer counts, MAU, connection counts, event volumes, percentages, token budgets, prices, forecasts, budgets, capacity ceilings or staffing levels.

The baseline is not a sales forecast, customer commitment, measured workload, market benchmark, capacity certification or provider selection.

## 2. Authority and governing constraints

Apply this baseline together with the approved P1-A decisions and policies:

- Mid-sized organisations and large enterprises are the primary commercial/planning segments. Small law firms remain in scope as a secondary segment.
- D-007 initial release uses one server-controlled default workspace per organisation. Department/business-unit distinctions do not imply multiple workspaces are already available.
- The organisation is the tenant security boundary. Provider organisation, connection, group or role claims do not replace ContractLens membership and authorization.
- The approved role/action matrix and RA-01–RA-07 resource, delegation and support boundaries remain mandatory.
- D-014 revocation, D-018 recovery, D-021 A2/A3 assurance, D-022 audit integrity/retention and D-023 source lineage are non-compensable requirements.
- Customer content follows approved Section 25 classification and lifecycle policy. Identity-provider selection does not relax ContractLens content protection or no-training-by-default requirements.
- D-020 remains OPEN. WorkOS remains only the conditional D-019 evaluation preference; Auth0 remains the fallback comparison candidate. Neither provider is selected.
- The existing P0 capacity workload profiles contain synthetic numeric planning scenarios. Those values are not adopted, copied or treated as approved commercial quote quantities by this no-numbers identity-provider baseline.

Where a commercial feature conflicts with a security, privacy, recovery, tenant-isolation or audit requirement, the security/privacy requirement prevails. A lower quote cannot compensate for a failed mandatory gate.

## 3. Customer segment assumptions

These are qualitative hypotheses for a common comparison, not claims about actual customers. They must be validated through authorised customer evidence before being converted into quantities or contractual commitments.

### 3.1 Small law firms — secondary segment

**Operating shape**
- A legal practice using ContractLens for contract and matter-centred work.
- A relatively concentrated user community with a small administrative function.
- Work may be deadline-driven, with bursts around contract review, negotiation and client matters.
- Guided onboarding and accessible support may be important where dedicated IT capacity is limited.

**Identity and commercial implications**
- Standard customer account authentication and secure session management are required.
- MFA and passkey availability must be evaluated without assuming every user or customer adopts the same factor.
- Enterprise SSO may be optional or customer-specific; do not price it as universally required or assume it is unnecessary.
- Directory provisioning may not be required for every firm, but the provider comparison must show its availability, prerequisites and incremental cost if later requested.
- Custom-domain, branding, audit, support and recovery options must be identified as separate entitlements or cost drivers.
- Customer-specific confidentiality, access revocation, account recovery and audit requirements remain mandatory regardless of segment size.

### 3.2 Mid-sized organisations — primary segment

**Operating shape**
- Multiple business functions use a common ContractLens tenant under central organisational governance.
- Legal teams collaborate with procurement, compliance, finance, operations and other authorised stakeholders.
- Document activity may include recurring intake, review, comparison, research, access review and reporting.
- Administrators need controlled membership and access administration without receiving implicit access to every customer document.

**Identity and commercial implications**
- Organisation-level membership lifecycle and administrative controls are central requirements.
- Enterprise SSO is likely to be a material evaluation dimension; supported protocols, connection model, domain handling and assurance semantics must be established.
- Directory Sync/SCIM should be priced as a distinct capability and connection/usage dimension, not assumed to be included in base authentication.
- MFA/passkey options, recovery, factor reset and session revocation must work with ContractLens A2/A3 and D-014 requirements.
- Audit/event retention, export, support escalation, data-processing terms and regional options are material procurement considerations.
- One default workspace per organisation remains the initial product model. A department is not automatically a separately billable or independently secured workspace.

### 3.3 Large enterprises — primary segment

**Operating shape**
- Complex organisational structures may include business units, legal entities, geographies, delegated administrators and established identity governance.
- Formal security, privacy, legal, procurement, audit, continuity and service-management review is likely.
- Migration, identity federation, directory lifecycle, audit and support expectations may be more demanding.
- Enterprise-wide events may create correlated activity, including onboarding, directory changes, access reviews, migrations and incident response.

**Identity and commercial implications**
- SAML/OIDC federation, per-connection configuration, upstream MFA assurance and connection lifecycle are critical evaluation areas.
- Directory Sync/SCIM, group/attribute mapping and lifecycle semantics require explicit plan and connection pricing.
- Multiple domains, identity sources or legal entities may be requested; their actual connection topology and billable treatment must be confirmed rather than inferred.
- Strong authentication, phishing-resistant A3, recovery proofing, privileged support and global session revocation are mandatory design considerations.
- Data residency, subprocessor footprint, DPA, deletion, backup/restore, export/portability, contractual SLA and support escalation are material decision inputs.
- Any need for private deployment, dedicated tenancy, regional isolation or special contractual controls must be separately identified and priced; none is assumed to be part of a standard public-cloud plan.

## 4. Common provider-neutral workload model

Both candidates must be evaluated against the same definitions. The values for every dimension below remain **TBD / not approved** until supported by product-owner input, customer evidence, measured data or an authorised provider quote.

### 4.1 Customer and tenant structure

Record:
- Customer organisations and the distinction between a ContractLens customer tenant and any provider-side organisation.
- Legal entities, business units and domains relevant to identity administration.
- ContractLens membership lifecycle and role distribution.
- Default workspace model and any future multi-workspace requirement.
- External collaborators and exact ShareGrant use; they are not ordinary provider-managed tenant members by default.
- Customer administrators, delegated capabilities and Owner governance.
- Whether separate environments, subsidiaries or identity sources require separate provider configurations.

Do not assume one provider organisation equals one ContractLens tenant, or that provider organisation membership grants ContractLens access.

### 4.2 Identity population and billable-user definitions

Record separately:
- Provisioned identities.
- Monthly active users as defined by the provider.
- Users invited but not activated.
- Dormant, suspended, deleted and recovered users.
- Users with memberships in more than one ContractLens customer organisation.
- External collaborators, test identities, service identities and platform operators.
- Human users versus non-human/service accounts.
- Identity records retained for audit or legal purposes after access ends.

For each candidate, obtain the exact billable-MAU definition, activity window, treatment of SSO users, invited/dormant/deleted users, multi-tenant users, test environments, service accounts, external collaborators, and any minimum commitment or reconciliation rules. Do not assume the candidates count users in the same way.

### 4.3 Authentication and session activity

Describe the expected mix of:
- Initial sign-in and returning sign-in.
- Password-based authentication where enabled.
- Passkey/WebAuthn authentication and user verification.
- TOTP or other supported MFA challenges.
- Step-up authentication for A2 and phishing-resistant A3.
- Session refresh, expiry, termination and global sign-out.
- Password reset, lost-factor recovery and factor replacement.
- Identity linking and unlinking under the approved account-linking policy.
- Suspicious activity, lockout, rate limiting and abuse protection.
- User lifecycle changes and their effect on sessions and assurance records.

Obtain provider definitions and applicable pricing/limits for authentication transactions, MFA factors, passkeys, SMS/email delivery if proposed, session management, recovery operations, risk features and overages. No particular factor adoption or transaction volume is assumed.

### 4.4 Enterprise federation and connection topology

Record:
- Whether SAML, OIDC or both are required by the customer.
- Whether federation is customer-managed or provider-managed.
- The number and type of identity connections needed by the customer.
- Domain verification, domain discovery and connection routing requirements.
- IdP-initiated and service-provider-initiated flows, where supported.
- JIT provisioning, account linking and immutable issuer/subject mapping.
- Upstream MFA claims, AuthnContext/AMR/ACR semantics and trust configuration.
- Connection administration, certificate/key rotation and failure handling.
- Sandbox/test IdP and production IdP separation.

For both candidates, obtain the billable definition of an SSO connection, whether pricing varies by protocol, customer, domain, environment or deployment, whether test connections are billable, and what happens when connections are added, removed, transferred or suspended.

### 4.5 Directory provisioning and lifecycle

Record whether the customer requires:
- SCIM provisioning and deprovisioning.
- Group and attribute synchronisation.
- Role or group mapping into ContractLens's own authorization model.
- Joiner/mover/leaver workflows.
- Suspension, reactivation and deletion semantics.
- Reconciliation, retry, rate limiting and event delivery.
- Directory size and sync activity characteristics.
- Audit evidence and notification requirements for lifecycle changes.

Do not equate provider groups or roles with ContractLens permissions. Obtain distinct pricing and limits for Directory Sync/SCIM connections, synced identities, event throughput, group/attribute mapping and support.

### 4.6 MFA, passkeys and assurance

Record:
- Supported factors and enrolment options.
- Passkey/WebAuthn availability and required user-verification behaviour.
- Whether A2 and A3 can be proven to ContractLens's provider-neutral assurance contract.
- Freshness, session binding, tenant/action binding and replay protection.
- SSO upstream assurance mapping and unsupported combinations.
- Factor reset/removal, recovery codes, lost-device handling and user notifications.
- Administrative reset authority and support escalation.
- Feature availability by plan, region and deployment type.

A generic MFA flag or generic assurance claim does not establish A3. Pricing comparison must not obscure whether the required assurance semantics are actually supported.

### 4.7 Custom domains, branding and environments

Record:
- Customer-facing authentication domain requirements.
- Branding and organisation-specific login experience.
- Email sender/domain requirements, if applicable.
- Development, test, staging and production tenant/connection separation.
- Preview/development callback and allowed-origin requirements.
- Domain verification, certificate lifecycle and operational ownership.
- Whether environment separation consumes additional connections, tenants, domains or subscriptions.

Obtain exact entitlements and recurring or one-time charges. Do not assume a custom domain is included or that a preview environment can safely share production identity configuration.

### 4.8 Audit, logs and security operations

Record:
- Authentication, MFA, session, identity-link and recovery events.
- Organisation membership, role, delegation and sharing events.
- Provider-side administrative and connection changes.
- Event delivery, log streaming, export and query requirements.
- Retention, immutability, integrity and access control.
- Monitoring, alerting, incident investigation and evidence preservation.
- ContractLens D-022 audit policy and separation from customer-content retention.

Obtain included event retention, billable stored-event definitions, ingestion/export charges, streaming/SIEM charges, API limits and any plan restrictions. Provider logs supplement but do not replace ContractLens's authoritative audit ledger.

### 4.9 Data processing, residency and lifecycle

Record:
- Identity profile attributes and sensitive authentication data handled by the provider.
- Primary, replica, backup, disaster-recovery and failover locations.
- CDN, telemetry, support and subprocessor processing locations.
- DPA, transfer mechanisms, subprocessors and change notifications.
- AI/model-training position and permitted processing purposes.
- Data export, deletion, backup expiry and termination behaviour.
- Legal hold and statutory/contractual retention constraints.

Map provider-held identity data separately from ContractLens customer contract content. Do not assume that selecting a broad region guarantees all processing remains there.

### 4.10 Availability, support and operating model

Record:
- Required support channels and support hours.
- Severity definitions, response and resolution commitments.
- Escalation, incident communication and named account support.
- Availability/SLA definitions, exclusions, service credits and maintenance.
- Customer onboarding and migration responsibilities.
- Security questionnaire and assurance support.
- Recovery, continuity and operational dependency ownership.
- ContractLens's own support and incident responsibilities.

Obtain the exact SKU/order-form commitments. Public tier descriptions are not a substitute for applicable contractual terms. Do not invent staffing levels, response objectives or service availability.

### 4.11 Backup, recovery and portability

Record:
- Provider backup responsibility and scope.
- Backup frequency, retention and restore options.
- RPO/RTO commitments, if any.
- Exportable users, identities, metadata, connections, configuration and logs.
- Credential/password-hash portability limitations.
- Recovery assistance and termination transition.
- Deletion from replicas, archives and backups.
- ContractLens re-linking and recovery procedures after provider migration.

Provider backup does not replace ContractLens backups of its own database and customer content. Portability must not assume that passwords, MFA secrets or passkeys can be exported.

## 5. Qualitative workload patterns to compare

Use these patterns as a shared narrative for provider capability and plan evaluation. They intentionally contain no traffic quantities, user counts, percentages or timing assumptions.

| Workload pattern | Small law firm | Mid-sized organisation | Large enterprise |
|---|---|---|---|
| Routine access | Matter-focused user sign-in and document review | Recurring access across business functions | Federated access across governed business units |
| Authentication peak | Deadline-driven review activity | Procurement, reporting or project activity | Enterprise-wide review, migration or business-cycle activity |
| User lifecycle | Occasional invitations, role changes and departures | Regular joiner/mover/leaver administration | Coordinated directory and identity lifecycle processes |
| Federation | Customer-specific; may be optional | Material requirement to evaluate | Core enterprise requirement to evaluate |
| Provisioning | May be manually administered | Directory sync may be requested | SCIM and governed group/attribute lifecycle likely material |
| MFA/step-up | Secure MFA and account recovery | Consistent MFA and sensitive-action step-up | Phishing-resistant assurance and controlled recovery are material |
| Governance | Matter confidentiality, access review and audit | Central access administration, sharing and audit | Formal delegated governance, audit evidence and privileged-access review |
| Support | Guided onboarding and accessible support | Operational escalation and administration support | Contracted enterprise escalation and service governance |
| Data location | Customer-specific legal/privacy requirements | Formal processor and transfer review | Explicit regional, subprocessor and contractual review |

### Cross-segment event patterns

The comparison must consider, without assigning numeric rates:
- Customer onboarding and initial identity/domain configuration.
- Coordinated user invitations and first sign-in.
- SSO connection setup, certificate rotation and federation failure.
- Directory import, synchronisation, reconciliation and deprovisioning.
- MFA/passkey enrolment and factor recovery campaigns.
- Access reviews, role changes and membership suspension.
- Global session revocation following security events.
- Audit search/export and incident investigation.
- Provider outage, degraded authentication and recovery.
- Customer termination, identity export, deletion and provider migration.

## 6. Like-for-like commercial comparison template

Populate the same fields for WorkOS and Auth0 only after explicit vendor-outreach authorisation. Until then, provider quote fields remain **NOT REQUESTED**.

| Commercial input | ContractLens assumption | WorkOS evidence/quote | Auth0 evidence/quote |
|---|---|---|---|
| Billable identity / MAU definition | TBD; owner approval required | NOT REQUESTED | NOT REQUESTED |
| Customer tenant and organisation model | One ContractLens tenant per customer organisation; provider mapping to be confirmed | NOT REQUESTED | NOT REQUESTED |
| SSO protocol and connection topology | Segment-specific requirement to be validated; no quantity assumed | NOT REQUESTED | NOT REQUESTED |
| Directory Sync / SCIM | Optionality and segment requirement to be validated | NOT REQUESTED | NOT REQUESTED |
| MFA/passkey/A2/A3 requirements | Approved ContractLens assurance policy; provider proof outstanding | NOT REQUESTED | NOT REQUESTED |
| Domains and branding | Customer-specific requirement to be validated | NOT REQUESTED | NOT REQUESTED |
| Environments and test separation | Environment topology to be confirmed; no billable-count assumption | NOT REQUESTED | NOT REQUESTED |
| Audit/log retention and export | D-022 policy and required integration to be mapped | NOT REQUESTED | NOT REQUESTED |
| Residency and deployment | Customer requirements and provider footprint to be reconciled | NOT REQUESTED | NOT REQUESTED |
| Support and SLA | Required service model to be approved; no service level invented | NOT REQUESTED | NOT REQUESTED |
| Recovery and portability | D-018 and provider migration requirements | NOT REQUESTED | NOT REQUESTED |
| Base subscription / minimum commitment | No budget or quantity assumed | NOT REQUESTED | NOT REQUESTED |
| Variable identity/connection/usage fees | All billable units and thresholds to be itemised | NOT REQUESTED | NOT REQUESTED |
| Add-ons and optional capabilities | Custom domain, logs, retention, SCIM, support, regional/private options | NOT REQUESTED | NOT REQUESTED |
| One-time onboarding/implementation fees | Scope to be established | NOT REQUESTED | NOT REQUESTED |
| Overages, uplift and renewal | Contract terms to be reviewed | NOT REQUESTED | NOT REQUESTED |
| Exit, export and termination fees | Portability and deletion obligations to be reviewed | NOT REQUESTED | NOT REQUESTED |
| Comparable total cost | Calculate only after approved quantities and written quotes | NOT REQUESTED | NOT REQUESTED |

## 7. Quote-normalisation rules

When outreach is later authorised:

- Give both providers the same approved segment mix, identity definitions, federation requirements, environments, retention expectations, support requirements and deployment constraints.
- Ask each provider to identify the billable unit and the measurement rule for every line item. Do not compare headline MAU prices if billable-MAU definitions differ.
- Separate base subscription, active-user charges, connection charges, directory/provisioning charges, factor/MFA charges, domains, event ingestion, log retention, support, regional/private deployment, overages and professional services.
- Distinguish mandatory capabilities from optional add-ons. A capability required by an approved security or customer requirement cannot be treated as optional merely to reduce the quote.
- Record minimum commitments, included allowances, tier thresholds, volume discounts, overage rates, annual uplift, taxes, currency, payment terms, renewal, cancellation and termination.
- Distinguish recurring cost from one-time onboarding, migration and implementation cost.
- Compare the applicable contract term and renewal assumptions consistently. Do not treat public list prices as a quote or contractual entitlement.
- Record quote date, expiry, currency, provider legal entity, SKU, region, plan, deployment model and assumptions.
- Model a sensitivity range only after approved quantities and written prices exist. Do not invent a base case or extrapolate synthetic capacity inputs into provider usage.
- Do not calculate a weighted provider score until mandatory security, privacy, recovery, tenant-isolation and operational gates are passed or a bounded exception is explicitly accepted by the product owner.

## 8. Unknowns that must remain explicit

The following are intentionally unresolved:
- Customer and tenant quantities by segment.
- Provisioned users, billable MAU and active-user distribution.
- SSO connections, domains, protocols and environment-specific connection topology.
- Directory Sync/SCIM adoption, directory size and lifecycle-event profile.
- MFA/passkey adoption and factor distribution.
- Authentication, refresh, recovery and revocation event volumes.
- Audit event volume, storage and export activity.
- Required regions, deployment model and private deployment needs.
- Support coverage, staffing, response objectives and onboarding effort.
- Customer-specific retention, DPA and subprocessor requirements.
- Budget, currency, procurement constraints and commercial term.
- Actual provider quotas, contracted rates, discounts and overage rules.

Unknown does not mean zero, not required or included in a base plan. Record the evidence source and decision owner when each item is later resolved.

## 9. Evidence and approval workflow

1. **Internal review:** Product owner reviews the qualitative segment and capability assumptions. This step requires no vendor contact or system changes.
2. **Customer evidence:** If available through authorised channels, validate the segment hypotheses and required identity capabilities. Do not treat unverified market assumptions as customer evidence.
3. **Quantity baseline:** Only after explicit product-owner approval, populate numeric workload and commercial quantities using evidence-backed values. Keep those quantities in a separately versioned assumptions schedule so this no-numbers baseline remains the stable qualitative reference.
4. **Vendor outreach:** Obtain separate explicit authorisation before sending any questionnaire, email, sales/support ticket, quote request or DPA question.
5. **Quote normalisation:** Populate the comparison template with written, plan-specific and region-specific quotes and assumptions.
6. **D-020 gate closure:** Evaluate commercial fit alongside token validation, A2/A3, SSO, revocation, tenant isolation, residency, DPA, backup/restore, exact-stack compatibility, SLA/support and recovery.
7. **Provider decision:** Present the evidence, unresolved limitations, costs, contractual risks and recommendation for explicit product-owner decision. No provider is selected by this baseline.

## 10. Current disposition and authorisation boundary

**Baseline status:** Qualitative assumptions approved by product owner on 2026-12-06. No numeric workload values have been assigned or approved.

**D-020 / IDP-12:** OPEN for both WorkOS and Auth0. No comparable quote exists. No commercial score, total-cost estimate, budget, forecast or provider selection is produced.

**Permitted by this task:** Internal qualitative planning and documentation only.

**Not authorised:** Vendor outreach, quote requests, provider accounts/connections, staging tests, customer data collection outside existing authorised channels, procurement, contract negotiation/execution, source/schema/dependency changes, telemetry implementation, infrastructure or environment changes, deployment or production operations.

P0 remains frozen. The existing synthetic numeric P0 capacity model remains separate and unvalidated; it is not silently adopted as a commercial forecast or provider quote input.


## 11. Product-owner approval — 2026-12-06

The product owner explicitly approved the qualitative workload assumptions baseline. Approval confirms the segment priorities, qualitative workload patterns, shared identity/provider comparison dimensions, unknowns discipline and quote-normalisation rules recorded in this document.

**Approval scope limitation:** This approval does not approve any numeric customer counts, MAU, SSO/SCIM connection counts, event volumes, adoption rates, budgets, prices, forecasts, capacity ceilings or staffing assumptions. It does not approve vendor outreach, quote requests, provider connections, staging tests, procurement, implementation or production changes.

The blank controlled input schedule is maintained separately at `docs/product-vision/P1_A_PROVIDER_COMMERCIAL_NUMERIC_ASSUMPTIONS_SCHEDULE.md`. Numeric entries require evidence provenance and separate explicit product-owner approval. D-020 and IDP-12 remain OPEN; no provider is selected. P0 remains frozen.
