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
| IDP-03 | A3 phishing-resistant proof | WebAuthn/passkey factor semantics, user-verification result, authenticator properties, action/session correlation, replay/downgrade negative tests | Provider + ContractLens security | Security reviewer | OPEN | OPEN | Fresh phishing-resistant proof bound to the same user/session/org/action within D-021's 5-minute window; generic MFA claim or enrolment state is insufficient |
| IDP-04 | Enterprise SSO assurance | Supported upstream assurance claims, issuer trust, factor semantics, freshness, per-connection configuration and fail-closed behaviour | Provider + ContractLens security | Security reviewer | OPEN | OPEN | SSO path proves required factor and freshness; missing, ambiguous or untrusted assurance is denied for protected actions |
| IDP-05 | D-014 local session revocation | Session event/API behaviour, latency/retries/order, local session invalidation, stale access-token handling, cache and active-stream tests | ContractLens engineering + provider | Security reviewer | OPEN | OPEN | Max 5-second authorisation cache; active streams/downloads revalidate at least every 5 seconds; global denial within 30 seconds after committed revocation |
| IDP-06 | Tenant/workspace isolation | Claims and server-side mapping design; cross-tenant and cross-workspace substitution tests | ContractLens engineering | Security reviewer | OPEN | OPEN | Provider organisation context is mapped to ContractLens tenant membership; provider claims alone never authorise application resources |
| IDP-07 | Data residency | Written primary, replica, backup, DR and failover locations; region selection constraints; transfer paths | Provider | Privacy/legal reviewer | PARTIAL | OPEN | Every processing and backup location is known, contractually committed and accepted for the target customer requirements |
| IDP-08 | DPA and subprocessors | Applicable DPA, subprocessor list, locations, processing purpose, deletion/retention, incident notice, transfer mechanisms and change notice | Provider | Privacy/legal reviewer | PARTIAL | OPEN | Applicable terms are reviewed and accepted before production data processing |
| IDP-09 | Backup, restore and portability | Responsibility matrix; user/config export; password-hash portability; frequency; RPO/RTO; restore support and witnessed restore test | Provider + ContractLens operations | Operations/security reviewer | OPEN | PARTIAL | Recovery ownership is explicit and tested; required RPO/RTO are achievable; no undocumented provider backup assumption |
| IDP-10 | Exact-stack compatibility | Bounded staging test on Next.js 16.3.6 and actual Vercel topology: proxy.ts, route handlers, Server Actions, cookies/headers, streaming, preview domains and caching | ContractLens engineering | Technical reviewer | OPEN | OPEN | No authentication bypass, session confusion, cache leakage or stream breakage; all failure paths fail closed |
| IDP-11 | Availability and support | Applicable SLA, support tier, incident severity response, escalation path, service status and continuity commitments | Provider | Operations/product reviewer | OPEN | OPEN | Written commitments match the service tier and operational needs |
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
