# ContractLens Product Decision Log

This log records durable product and programme decisions. Add new entries rather than silently rewriting historical decisions.

## D-001 — Expand ContractLens into an enterprise platform

**Date:** 2026-12-05  
**Status:** Agreed

**Decision:** The product direction is to expand ContractLens into a full enterprise Contract Intelligence and Legal Operations Platform, even if substantial additional development is required.

**Consequences:**
- The target scope is broader than a standalone AI contract-analysis tool.
- Delivery will be phased and dependency-aware.
- Existing functionality must be preserved and assessed before expansion.
- The roadmap and progress tracker are the durable programme reference.

## D-002 — Establish a verified baseline before implementation expansion

**Date:** 2026-12-05  
**Status:** Agreed programme rule

**Decision:** Start with read-only discovery and a source-backed baseline. Do not assume README claims, plans or previous conversation summaries prove current implementation.

**Consequences:**
- Classify features using the agreed status vocabulary.
- Verify data, security, tests and deployment constraints.
- Avoid duplicate implementation of existing capabilities.

## D-003 — Twelve connected capability domains

**Date:** 2026-12-05  
**Status:** Agreed target structure; detailed scope remains subject to validation

**Decision:** Organise the target platform around the twelve domains CL-01 through CL-12 in the Module Catalogue.

**Consequences:**
- Modules share common enterprise services.
- Anna is an interaction/orchestration layer, not a separate source of truth.
- Module boundaries and sequencing may be refined through architecture discovery.

## D-004 — Keep CovenantEvidenceDesk out of this programme

**Date:** 2026-12-05  
**Status:** Explicit scope boundary

**Decision:** CovenantEvidenceDesk is a separate project being worked on simultaneously and must not be treated as the ContractLens repository, merged into this roadmap, or used as the target for ContractLens planning work.

**Consequences:**
- ContractLens planning and implementation remain isolated from CovenantEvidenceDesk.
- Similar concepts or specifications in the other project do not automatically become ContractLens requirements.
- Any future cross-project reuse requires an explicit decision.

## D-005 — No implied production or destructive authorisation

**Date:** 2026-12-05  
**Status:** Agreed programme rule

**Decision:** Approval of the product vision and roadmap does not authorise production deployment, environment changes, database migrations, destructive changes or broad refactors.

**Consequences:**
- Such actions require separate explicit authorisation.
- Implementation tasks must define scope, tests and recovery considerations.


## D-006 — Include governed external-counterparty access in the initial enterprise release

**Date:** 2026-12-06  
**Status:** Agreed product-scope direction; detailed design pending approval

**Decision:** External counterparties are included in the initial enterprise release. They must not be excluded from the initial release or treated as ordinary members of the inviting organisation. Access is granted through verified, explicit, resource-scoped sharing.

**Consequences:**
- P1-A must define external identity, recipient-bound invitations, least-privilege document share grants, expiry, revocation, session/cache invalidation and audit events.
- External users receive no organisation/workspace membership or tenant-wide discovery by default.
- Access to chats, messages, citations, downloads, exports and derived analysis must be separately authorised; the default is controlled viewing of the specifically shared document only.
- Full negotiation, redlining, approval routing and counterparty lifecycle collaboration remain in P3; P1 supplies the secure access-control foundation.
- This is a product-scope decision, not implementation or production authorisation. P0 remains in progress.

## D-007 — One default workspace per organisation at initial release

**Date:** 2026-12-06  
**Status:** Agreed product decision

**Decision:** The initial enterprise release will provide one default workspace per organisation. The underlying tenancy and authorisation architecture must support an organisation having multiple workspaces later, with workspace-aware resource scoping designed from the beginning. Multi-workspace creation is not part of the initial release.

**Consequences:**
- Organisation remains the security tenant boundary; a workspace is an administrative/collaboration partition within that tenant.
- The initial user experience and administration model can assume one default workspace, but data ownership and authorisation must not hard-code a permanent one-workspace limit.
- Enabling multiple workspaces later is a separate future release decision and requires its own acceptance and rollout planning.
- This decision approves product scope only; it does not authorise schema changes, implementation, migrations or production changes.

## D-008 — Owner-controlled delegation of external-counterparty invitations

**Date:** 2026-12-06  
**Status:** Agreed product decision

**Decision:** An organisation Owner may invite external counterparties. An Admin may invite external counterparties only after an Owner explicitly grants the Admin a separate external-invitation permission. Members and Reviewers have no external-invitation authority by default.

**Consequences:**
- The delegation must be explicit, separately represented from the Admin role, revocable by an authorised Owner and auditable.
- Granting invitation authority does not automatically grant authority to broaden, alter or revoke the resource/action scope of an existing external share.
- External counterparties remain non-members and receive only verified, explicit, resource-scoped access.
- The broader role/action matrix, including internal sharing and resource-level share administration, remains subject to review.
- This is a product/authorization-design decision only; it does not authorise implementation, schema changes, migrations or production changes.

## D-010 — Owner-controlled creation of external document-sharing grants

**Date:** 2026-12-06  
**Status:** Agreed product decision

**Decision:** An Owner may create an external document-sharing grant. An Admin may create such a grant only after an Owner explicitly grants a separate external-share-creation permission. This permission is distinct from external-counterparty invitation authority. Members, Reviewers and External Collaborators cannot create external document-sharing grants by default.

**Consequences:**
- Each grant must be bound to a verified recipient, a specific document and explicitly permitted actions. Expiry must be supported and governed by the approved policy.
- A grant exposes only the specified document and permitted actions. Chats, messages, citations, other documents, downloads, exports and derived analysis remain denied unless separately authorised.
- The Admin delegation must be explicit, separately represented, revocable by an Owner and auditable. It does not permit self-elevation or unilateral expansion of an existing grant's resource/action scope.
- Owners retain ultimate authority to revoke external access.
- The detailed authority to modify grant scope/expiry and the complete revocation matrix remain open for design review.
- This is a product/authorization-design decision only; it does not authorise implementation, schema changes, migrations or production changes.

## D-009 — Member internal sharing within the authorised workspace

**Date:** 2026-12-06  
**Status:** Agreed product decision

**Decision:** Members may share documents with colleagues who are already authorised to access them within the same workspace.

**Consequences:**
- A Member's share action must not grant a recipient access they do not already have, extend access outside the Member's workspace, bypass resource-level authorisation or elevate the Member's own rights.
- Owners and Admins may manage internal sharing within organisation policy.
- Reviewers and External Collaborators have no onward-sharing authority by default.
- This decision concerns internal sharing only. It does not grant Members authority to invite external counterparties or create external share grants.
- This is a product/authorization-design decision only; it does not authorise implementation, schema changes, migrations or production changes.

## D-011 — Owner-controlled modification of external document-sharing grants

**Date:** 2026-12-06  
**Status:** Agreed product decision

**Decision:** An Owner may modify any external document-sharing grant's permitted actions and expiry. An Admin may modify an existing external grant only after an Owner explicitly grants a separate external-share-modification permission, and only within the scope of that delegation. This permission is distinct from external-counterparty invitation and external-share-creation permissions.

**Consequences:**
- The Admin permission must be separately represented, explicitly granted, revocable by an Owner and auditable. An Admin cannot grant this permission to themselves or another Admin.
- Modifications must preserve verified recipient identity, the specific document boundary and least privilege. They must not silently expose chats, messages, citations, other documents, downloads, exports or derived analysis.
- Changes to permitted actions or expiry must be recorded in the audit trail with actor, target grant, prior/new values, outcome and timestamp, without logging document contents or secrets.
- Owners retain ultimate authority to revoke external access. Whether an Admin may revoke grants under a separate delegated permission, and the detailed revocation matrix for other roles, remain open for review.
- This is a product/authorization-design decision only; it does not authorise implementation, schema changes, migrations or production changes.

## D-012 — Owner-controlled revocation of external document-sharing grants

**Date:** 2026-12-06  
**Status:** Agreed product decision

**Decision:** An Owner may revoke any external document-sharing grant at any time. An Admin may revoke external grants only after an Owner explicitly grants a separate external-share-revocation permission, and only within the scope of that delegation. This permission is distinct from external-counterparty invitation, external-share-creation and external-share-modification permissions. Members, Reviewers and External Collaborators cannot revoke external grants by default.

**Consequences:**
- The Admin permission must be separately represented, explicitly granted, revocable by an Owner and auditable. An Admin cannot grant this permission to themselves or another Admin.
- Revocation must invalidate access promptly, including relevant active sessions, cached access and outstanding download/view links where technically applicable.
- Record the actor, target grant, outcome, timestamp and correlation context without logging document contents, credentials or secrets.
- Owners retain unconditional authority to revoke any external grant.
- This is a product/authorization-design decision only; it does not authorise implementation, schema changes, migrations or production changes.

## Decision-log clarification — 2026-12-06

The statements in D-010 that grant modification and the complete revocation matrix remained open, and in D-011 that Admin revocation remained open, described the position when those decisions were first recorded. They were subsequently resolved by D-011 (grant modification) and D-012 (grant revocation). The current governing rules are the latest agreed decisions and the consolidated P1-A external-sharing lifecycle section. The invitation, grant-creation, grant-modification and grant-revocation permissions remain separate capabilities.

## D-013 — Invitation references a pre-authorised pending external share grant

**Date:** 2026-12-06  
**Status:** Agreed product decision

**Decision:** An external invitation may reference a pre-authorised pending ShareGrant. The authorised grantor must create the pending grant before the invitation is issued. The invitation references that exact grant and does not itself create, broaden or activate access. No document access is available while the grant is pending. Access activates only after the intended recipient completes authenticated acceptance, the authenticated identity matches the grant's recipient binding, and both invitation and grant remain valid and unrevoked.

**Consequences:**
- The pending grant is bound to the inviting organisation, verified/intended recipient identity, one specifically identified document, explicitly permitted actions, grantor, creation time, expiry and lifecycle status.
- Acceptance activates only the exact pre-authorised document/action scope. It cannot authorise additional documents, actions, downloads, exports, chats, messages, citations or derived analysis.
- A recipient mismatch, expired or revoked invitation/grant, cancellation, failed verification or other invalid state prevents activation and fails closed.
- Any scope change before or after acceptance must use the normal grant-modification authority, be auditable and cannot be inferred from invitation acceptance.
- Invitation permission and grant-creation permission remain distinct. The actor must hold the appropriate permissions for each action; Admin delegation remains separate and Owner-controlled.
- This is a product/authorization-design decision only; it does not authorise implementation, schema changes, migrations or production changes.

## D-014 — Approved external-share revocation propagation limits

**Date:** 2026-12-06  
**Status:** Approved product security requirement

**Decision:** External-share revocation must achieve global access denial across all relevant access paths within a maximum of **30 seconds** from the successful revocation commit.

**Required behaviour:**
- New requests must be denied on the next authoritative authorisation check after the revocation is visible.
- Cached authorisation decisions must have a maximum lifetime of **5 seconds**. Active cache invalidation must be used where available; it does not replace the maximum lifetime.
- Long-running streams and active downloads must revalidate grant authority at least every **5 seconds** and terminate when revocation is detected.
- Every outstanding view/download link must resolve current server-side grant state. Long-lived bearer URLs must not bypass revocation.
- The 30-second maximum applies across pre-existing sessions, all application instances/regions, caches, outstanding links and in-flight operations. A still-open authenticated session must not preserve access after its grant is revoked.
- Expiry must produce equivalent fail-closed denial without requiring a manual revocation event.

**Verification requirements:** Timestamped integration and concurrency tests must measure from successful revocation commit to denial/termination across fresh requests, existing sessions, every cache node/region, previously issued links and in-flight streams/downloads. Evidence must include commit time, first-denial time, last-byte/last-event time, instance/region and relevant retry/cache conditions. Tests must cover delayed invalidation events, cache-node failure and recovery.

**Scope and qualification:** This is an approved product security requirement and release acceptance target. It does not assert that the current application already complies and is not, by itself, an externally published contractual SLA. Compliance must be demonstrated before release. This decision does not authorise implementation, schema changes, migrations, database, environment or production changes.

## D-015 — Approved internal document-sharing boundaries

**Date:** 2026-12-06  
**Status:** Approved product/authorisation requirement

**Decision:**
- Owners may grant or remove internal document access for verified members of the same organisation, within organisation workspace policy. Internal sharing cannot cross organisation boundaries.
- Admins may manage internal document access only within organisation and workspace scope assigned by organisation policy. This does not imply membership creation, ownership transfer, external sharing or unrestricted policy authority.
- Members may share a document only with colleagues who already possess access to that document in the same workspace. A Member share action may notify or link existing authorised colleagues; it must not create a permission, membership or workspace entitlement.
- Reviewers and External Collaborators have no onward-sharing or access-grant authority by default.
- Owner/Admin access-grant changes must be authorised, resource-scoped and audited. The recipient must independently satisfy organisation membership, workspace and resource policy. Sharing cannot override those checks.

**Scope:** Clarifies the previously approved D-009 Member-sharing baseline and completes the specific Owner/Admin/Member/Reviewer/External Collaborator internal-sharing boundaries. It does not authorise implementation, schema changes, migrations or production changes.

## D-016 — Approved tenant audit-log access and export boundaries

**Date:** 2026-12-06  
**Status:** Approved product/authorisation requirement

**Decision:**
- The Owner has organisation-wide read access to the tenant's security and administrative audit events.
- Admins have no audit-log access by default. An Owner may separately delegate `audit:read`; the delegation must define scope, be time-bounded or periodically reviewed, revocable by an Owner and audited. It cannot be self-granted or delegated onward by the Admin.
- Members, Reviewers and External Collaborators have no audit-log access by default.
- Audit export is a separate permission from audit reading. In the initial release, audit export is reserved to the Owner, subject to audit-export policy and audit trail. Admin `audit:read` delegation does not include export.
- Audit queries and exports must themselves generate audit events. Tenant audit views must not expose other tenants' events or platform-internal secrets.

**Scope:** Defines initial-release customer-facing audit visibility and export authority. Audit event catalogue, retention periods, legal holds and related legal/customer obligations remain separate open decisions. This does not authorise implementation, schema changes, migrations or production changes.

## D-017 — Approved privileged platform-support access boundaries

**Date:** 2026-12-06  
**Status:** Approved product/security governance requirement

**Decision:**
- Platform support is a separate platform-controlled principal and permission domain, never an organisation role or implicit extension of Owner/Admin.
- No standing tenant access, silent impersonation, shared support accounts or unrestricted support browsing is permitted.
- Support access is just-in-time and bound to a verified support ticket, documented purpose, named operator, exact tenant and minimum necessary resources. It expires automatically after at most **60 minutes**. Renewal requires fresh approval and a new audit event.
- Default support access is limited to operational metadata and diagnostics excluding contract contents, credentials, tokens and unnecessary personal data.
- Access to document contents or other customer-confidential material requires explicit, recorded approval from an authorised organisation Owner for the named ticket, operator, resources and purpose. It is read-only by default and excludes download, export, modification, deletion, sharing, membership administration and policy changes.
- Every support access request requires approval by a second authorised platform staff member. The support operator cannot approve their own access. Customer Owner approval and platform dual-control approval are separate requirements.
- Exceptional access without prior customer approval is prohibited except under a separately approved legal or active-security-incident procedure. Such access requires two-person platform approval, documented necessity and scope, prompt Owner notification when legally and operationally permissible, and mandatory post-event review. It must not become a routine support path.
- Every request, approval, denial, access start/stop, resource touched, expiry, renewal and exceptional use must be tamper-evidently audited. Revocation or expiry terminates support access and invalidates its sessions within the approved access-revocation control framework.
- Support personnel must not act as the customer, change customer permissions or bypass normal tenant authorisation. Required customer actions must be performed by an authorised customer principal.

**Scope:** Establishes product/security governance requirements, not current operational capability or legal emergency authority. The exceptional legal/incident procedure must be separately documented and approved before it is operationalised. This decision does not authorise implementation, source changes, schema changes, migrations, environment changes, deployment or production access.


## D-018 — Approved sole-Owner account recovery and ownership continuity

**Date:** 2026-12-06  
**Status:** Approved product/security governance requirement

**Decision:**
- Every organisation must retain at least one active Owner. Organisations may operate with one Owner; a second Owner is encouraged for continuity but is not mandatory.
- Normal recovery must use the identity provider's documented account-recovery process and restore the same verified identity. Recovery must not create a different identity that automatically inherits organisation ownership.
- Exceptional sole-Owner recovery may be considered only when normal identity-provider recovery has failed or is unavailable and the claimant's authority to represent the organisation can be independently verified against an authoritative organisational source. Email possession, document contents, filenames, usage history or uncorroborated claimant statements are insufficient on their own.
- Exceptional recovery requires a documented case, evidence record, two-person review by authorised recovery personnel, a recorded decision and audit trail. Where available, notify previously registered organisational contact channels and allow a **48-hour notification and challenge period** before ownership transfer.
- Any exceptional emergency route that cannot observe the 48-hour period must be separately governed and approved before operational use; it requires documented urgency, two-person approval, notification as soon as legally and operationally permissible and mandatory post-event review. It must not become a routine bypass.
- Recovery must establish a new verified Owner identity through a controlled ownership-recovery action, preserve organisation resources/history, revoke obsolete sessions and recovery credentials, and record the actor, reviewers, evidence references, outcome, timestamps and affected organisation.
- Recovery authority does not grant platform support access to contract contents. Support access remains governed independently by D-017; no silent impersonation, standing access or authorisation bypass is permitted.
- If organisational authority cannot be independently established, recovery is denied and the organisation's data remains protected. No ownership may be inferred from document contents, filenames or usage history.

**Scope:** Approves product/security policy only. The evidence standard, authoritative registries/sources, recovery operator roles, emergency procedure and applicable legal/contractual requirements must be operationally documented before use. This decision does not authorise implementation, identity-provider selection, schema changes, migrations, database changes, environment changes, deployment or production access.


## D-019 — Preferred identity-provider candidate for due diligence

**Date:** 2026-12-06  
**Status:** Approved candidate preference; provider selection remains OPEN

**Decision:** WorkOS AuthKit is the preferred candidate for the next bounded due-diligence stage. Auth0 remains the fallback candidate for comparative evaluation. This records a preference for investigation only; it is not a final identity-provider selection, procurement decision, account connection or implementation approval.

**Rationale:** WorkOS provides a documented Next.js integration, organisation invitation and membership lifecycle, MFA capabilities, and APIs to list and revoke user sessions. Its organisation-membership deactivation documentation states that active sessions are revoked. These capabilities align with ContractLens's B2B identity and session requirements and make it a suitable first candidate to investigate.

**Conditions and limitations to resolve before any final selection:**
- AuthKit access tokens do not include built-in `amr`, `acr` or a session-bound MFA-completion claim. The documented Hosted AuthKit MFA requirement is not, by itself, a backend-verifiable record of the factor completed by a particular session. If ContractLens requires session-bound MFA evidence, the design must include a backend-controlled verification record or an appropriately controlled custom MFA flow.
- AuthKit access tokens do not include an `aud` claim by default. The integration must follow WorkOS's documented client binding/issuer validation requirements or explicitly configure and validate an audience claim. Issuer configuration must come from trusted discovery/configuration, never from an unverified token.
- The WorkOS Next.js SDK documents a `proxy.ts` integration for Next.js 16. Compatibility with the current ContractLens deployment, routing and caching behaviour must be validated before adoption.
- Provider session revocation does not replace ContractLens's own server-side session state, tenant membership checks, resource authorisation or D-014's maximum five-second decision-cache and 30-second revocation requirements. End-to-end revocation behaviour must be proven rather than inferred from provider API availability.
- WorkOS organisation invitations and membership are not ContractLens ShareInvitations or ShareGrants. D-013 recipient binding and grant activation rules remain exclusively application-governed.
- Confirm contractual data-processing terms, data location/backup regions, support commitments, service availability, MFA assurance, account recovery, pricing and applicable enterprise terms directly with the provider.
- D-018 sole-Owner recovery remains a ContractLens governance process. Provider recovery must restore the same verified identity and must not independently transfer organisational ownership.

**Fallback:** Auth0 remains the alternative for due diligence, particularly its documented Next.js custom session-store support. Its separate identity-provider and application-session lifecycles require explicit synchronization and revocation analysis.

**Scope:** This decision authorises documentation and further read-only due diligence only. It does not select a provider, authorise vendor account creation/connection, procurement, paid plans, source or dependency changes, schema/migrations, environment/secret changes, deployment or production access.

**Reference documentation reviewed:**
- WorkOS AuthKit sessions and token claims: https://workos.com/docs/authkit/sessions
- WorkOS session list/revocation API: https://workos.com/docs/reference/authkit/session
- WorkOS MFA limitations and backend verification: https://workos.com/docs/authkit/mfa
- WorkOS Next.js SDK / Next.js 16 proxy integration: https://workos.com/docs/sdks/authkit-nextjs
- WorkOS invitation flow: https://workos.com/docs/authkit/invitations
- WorkOS pricing: https://workos.com/pricing
- Auth0 Next.js custom session store: https://support.auth0.com/center/s/article/Next-js-SDK-cookie-size-is-too-high
- Auth0 Next.js application/tenant session synchronization: https://support.auth0.com/center/s/article/Sync-session-with-Auth0-when-using-Next-js


## D-020 — WorkOS/Auth0 identity-provider due-diligence assessment

**Date:** 2026-12-06  
**Status:** Assessment recorded; provider selection remains OPEN

**Purpose:** Record the completed bounded comparison authorised under D-019. This assessment does not supersede the approved WorkOS candidate preference and does not constitute final provider selection.

**WorkOS AuthKit — findings**
- **MFA assurance:** Hosted AuthKit supports TOTP MFA and user-verified passkeys. Its environment-wide Required MFA setting does not apply to SSO sessions generally; organisation-specific requirements depend on the organisation's own SSO connection. AuthKit does not expose built-in `amr`, `acr` or a session-bound MFA-completion field in the access token/session object. `auth_time`, `iat`, factor enrollment and session timestamps are not proof that a particular session completed MFA. A ContractLens backend-controlled step-up challenge and short-lived verification record would be needed wherever session-bound MFA evidence is required. The record must bind to the validated environment, internal user, provider session ID, organisation and factor; it must expire and be invalidated on session termination or factor reset.
- **Token validation:** Access tokens carry `iss`, `client_id` and `sid`, but no `aud` by default. Validate signatures, allowed algorithms, expiry and the exact preconfigured issuer; bind to the intended application by checking `client_id`, or configure and validate an explicit audience claim. Obtain issuer expectations from trusted environment configuration/provider discovery, never from an unverified token.
- **Next.js 16/Vercel:** The current SDK documentation supports a root-level `proxy.ts` for Next.js 16 and provides composable proxy helpers. It also documents forwarding/cache protections for authenticated requests. This is positive compatibility evidence, not proof against ContractLens's exact Next.js 16.3.6, Vercel routing, API-handler, Server Action, preview-domain or CDN configuration. A staging compatibility and cache-isolation test remains mandatory.
- **Provider revocation:** WorkOS exposes APIs to list active sessions and revoke an individual session; its documentation says a revoked session is rejected when it next makes an API request and also describes session-revoked events. This is useful but does not prove instantaneous invalidation of an already-issued token, a local application session, a cached authorisation result or an in-flight stream. ContractLens must keep authoritative server-side session state and independently meet D-014: authorisation cache no longer than five seconds, in-flight stream/download revalidation at least every five seconds, and global denial within 30 seconds after successful revocation commit.
- **Recovery:** Hosted AuthKit provides password-reset and email-verification flows; administrators can reset a user's MFA enrollment. These are identity-provider account-recovery controls, not proof of authority to recover a ContractLens organisation or transfer Owner rights. D-018 remains application-governed and must restore the same verified identity; exceptional ownership recovery still requires independently verified organisational authority, two-person review, audit and the approved notification/challenge process.
- **Data processing and location:** WorkOS's published security review states that AuthKit stores user records, sessions (including IP address/user agent) and MFA factors. It identifies AWS US East (us-east-1) as the customer-data region and US West (us-west-2) for replicated backups. The published DPA addresses subprocessors, cross-border transfers, security measures, incident notice and deletion; backup/archive deletion follows WorkOS's retention schedule. This is a material data-residency constraint for customers requiring non-US processing or backup. Obtain and review the executed DPA, current subprocessor list, SOC 2 Type II report, exact retention/deletion terms and any customer-specific commitments before selection.
- **Support and availability:** Public WorkOS pricing distinguishes standard email/in-dashboard support, Scale support with guaranteed response SLAs and private Slack/video support, and Enterprise support with a dedicated account manager and 24x7x365 response SLAs. The annual-credit offer advertises a 99.99% uptime SLA. These public statements are not the negotiated contract. Obtain the applicable SLA, response/severity definitions, support hours, escalation, service credits, exclusions and incident-notification commitments in writing.
- **Cost:** Public pricing states AuthKit is free up to 1 million monthly active users, then $2,500/month per additional million. Enterprise SSO and Directory Sync are priced per connection (published starting rate $125/connection/month for the first 15, with volume discounts); custom domain is published at $99/month. Audit Logs are listed at no monthly charge, while log streaming and event retention have separate charges. Production activation requires billing details; staging is free. These are indicative public prices and may change; quote and confirm scope, currency, taxes, billing unit and enterprise terms.

**Auth0 — fallback findings**
- **MFA evidence:** Auth0's MFA guidance describes checking the ID token's `amr` claim for `mfa` after successful MFA, and its Actions can add namespaced custom claims to ID and access tokens. This is a stronger documented starting point for session authentication-method evidence than AuthKit's hosted-token defaults. It is not yet proof that ContractLens APIs can rely on an appropriate access-token claim across every factor, SSO connection, refresh and step-up path. The selected flow must be tested; any access-token claim must be namespaced, derived only from trusted post-login/step-up state, bound to the same session and protected against inappropriate persistence on refresh.
- **Next.js 16/Vercel:** Auth0 Next.js SDK v4 has documented Next.js 16 `proxy.ts` support and server-side session access. This makes Auth0 a technically plausible fallback for the current framework, subject to the same staging, route, cache and deployment compatibility tests.
- **Revocation/session state:** Auth0's SDK exposes refresh-token revocation, which invalidates access tokens issued under the same authorization grant; the local application session cookie is not itself cleared by that call. ContractLens would still need to delete/revoke its own server-side session and meet D-014 independently, including stream/cache revalidation.
- **Recovery:** Auth0 documents MFA recovery codes, administrator MFA reset and support-assisted reset paths. These recover an identity-provider account/factor; they do not determine organisational authority or replace D-018. Recovery must preserve the same verified identity and application ownership controls.
- **Data location:** Auth0 offers public-cloud regional tenancy and private-cloud deployment options. Public-cloud subregion placement is not customer-selectable; private-cloud deployments provide more specific regional choice. The actual region, failover, backup, subprocessors and processing locations must be confirmed for the proposed tenant and commercial tier.
- **Support, SLA and cost:** Auth0's public pricing page advertises a 99.99% SLA and enterprise administration/support for Enterprise, with custom pricing. Lower tiers have different MFA, organisation, support and feature limits; public pricing currently lists Free, Essentials and Professional tiers, but the exact B2B, MFA, enterprise-connection, log-retention and deployment requirements need a quote. Do not compare headline prices without matching active users, organisations, enterprise connections, MFA, regions, support and audit/log needs.

**Comparative assessment and recommendation**
- Retain WorkOS as the preferred candidate for the next stage because its AuthKit/B2B feature fit, Next.js integration, session APIs and published entry pricing are attractive. This is a **conditional recommendation to continue evaluation**, not a recommendation to select it unconditionally.
- The key WorkOS condition is an explicitly designed and tested ContractLens-controlled session-bound MFA evidence mechanism, including SSO assurance handling. If that mechanism is unacceptable or cannot be implemented without undermining the desired hosted-auth model, Auth0 should be reassessed as the leading alternative because its documented `amr`/Actions capabilities provide a stronger starting point for token-carried MFA evidence.
- Neither provider is yet approved for selection. Final selection requires: (1) agreement on the MFA assurance model; (2) written confirmation of required data/backup regions and contractual processing terms; (3) a complete cost/support/SLA quote for realistic customer scenarios; (4) staging proof of issuer/client/audience validation, Next.js 16.3.6/Vercel compatibility and cache isolation; and (5) an end-to-end revocation test meeting D-014.
- ContractLens remains authoritative for internal identity mapping, tenant/workspace membership, authorisation, local sessions, external ShareGrants, audit and D-018 ownership recovery.

**Scope:** Read-only vendor/documentation due diligence and planning-record updates only. No vendor account, connection, procurement, paid plan, application source/dependency, schema/migration, secret/environment, deployment or production change is authorised.

**References reviewed:**
- WorkOS MFA: https://workos.com/docs/authkit/mfa
- WorkOS sessions and token claims: https://workos.com/docs/authkit/sessions
- WorkOS session list/revocation API: https://workos.com/docs/reference/authkit/session
- WorkOS Next.js SDK: https://workos.com/docs/sdks/authkit-nextjs
- WorkOS Hosted UI recovery flows: https://workos.com/docs/authkit/hosted-ui
- WorkOS MFA reset/member lifecycle: https://workos.com/docs/dashboard/members-and-roles
- WorkOS security review/data location: https://workos.com/blog/workos-security-review
- WorkOS DPA: https://workos.com/legal/data-processing-addendum
- WorkOS pricing/support: https://workos.com/pricing
- WorkOS staging/production separation: https://workos.com/docs/authkit/environments
- Auth0 Next.js 16 SDK guidance: https://auth0.com/blog/handling-auth-nextjs16-with-server-actions-middleware/
- Auth0 MFA and `amr` guidance: https://learning.auth0.com/path/secure-auth0-applications-with-mfa
- Auth0 custom token claims: https://support.auth0.com/center/s/article/adding-custom-claims-to-tokens
- Auth0 refresh-token revocation: https://auth0.github.io/nextjs-auth0/classes/server.Auth0Client.html
- Auth0 recovery and MFA reset: https://support.auth0.com/center/s/article/troubleshoot-auth0-multi-factor-authentication-issues
- Auth0 data residency: https://support.auth0.com/center/s/article/Tenant-Creation-in-a-Specific-Sub-region
- Auth0 pricing: https://auth0.com/pricing

## D-021 — Approved MFA assurance policy

**Date:** 2026-12-06  
**Status:** Approved product/security policy; implementation not authorised

**Decision:** Approve the ContractLens MFA assurance policy as drafted in P1-A Section 18, including the following requirements:

1. **Assurance tiers:** A1 for ordinary authenticated access; A2 for sensitive actions; A3 for privileged actions. These are ContractLens policy tiers and must not be represented as NIST AAL designations or certifications.
2. **MFA for human accounts:** require MFA for human ContractLens accounts. Prefer phishing-resistant passkeys using a correctly validated WebAuthn ceremony with user verification. Permit TOTP as an alternative for standard MFA and step-up where phishing-resistant authentication is unavailable. Enrolment alone is not proof of factor use. Email verification, remembered browsers and timestamps alone are insufficient.
3. **Sensitive-action step-up (A2):** require fresh session-bound MFA, normally within 10 minutes, for external ShareGrant creation/modification/revocation, membership and delegated-permission changes, bulk extraction/export, material resource deletion, audit access where elevated assurance is required, and organisation security/retention/access-setting changes.
4. **Privileged-action step-up (A3):** require fresh phishing-resistant verification where supported, normally within 5 minutes, for ownership transfer/recovery, another user's MFA reset/removal, high-impact security authority changes, exceptional account recovery and platform-support access. Existing Owner approvals, delegated authority, dual review and D-017 support controls remain independently mandatory.
5. **SSO:** do not infer MFA from SSO success or an organisation's general MFA policy. Accept upstream assurance only from a specifically trusted configured connection, with verified signature, issuer, audience/recipient and validity, documented factor/authentication-context semantics, freshness and binding to the same ContractLens user, session and organisation. If acceptable assurance cannot be established, deny the protected action until a supported step-up is completed.
6. **Session-bound evidence:** create a server-controlled, short-lived record only after successful server-side verification. Bind it to internal user, validated issuer/subject, provider session ID, environment, organisation, verified factor, assurance tier, challenge and timestamp, expiry, and action/resource scope where applicable. Protect against replay and client alteration; make high-impact challenges single-use and bind them to the intended operation and relevant parameters. Never store submitted OTP values as evidence.
7. **Freshness and session limits:** adopt the proposed 12-hour absolute authenticated-session lifetime, one-hour inactivity timeout, 10-minute A2 freshness and 5-minute A3 freshness. Token refresh must not reset authentication or step-up freshness. These are ContractLens policy values, not NIST AAL labels.
8. **Invalidation:** invalidate step-up evidence on application/provider session termination or revocation, factor reset/removal/compromise, account recovery or identity-link change, suspension/material change of membership or authority, and security-driven session invalidation. MFA reset itself is A3-controlled.
9. **Recovery and governance:** D-018 remains controlling for sole-Owner recovery; MFA and provider recovery do not establish organisational authority. D-014 revocation, D-016 audit access, and D-017 platform-support boundaries remain independently mandatory. MFA does not grant tenant membership, resource permission, ShareGrant scope or support authority.
10. **Audit and denial:** audit challenge/verification outcomes, step-up requests, factor changes/resets, recovery events, SSO assurance decisions and privileged-action outcomes. Capture actor, organisation, session reference, assurance method, action, result, timestamp and approval references without OTPs, authenticator secrets or unnecessary payloads. Fail closed when evidence is absent, invalid, stale or ambiguous; never silently downgrade assurance.

**Scope and exclusions:** This approves product/security policy only. It does not select WorkOS, Auth0 or another provider; authorise provider accounts/connections, procurement, paid plans, source/dependency changes, schemas/migrations, secrets/environments, deployment, production access or implementation. P1-A remains a draft until its remaining architecture decisions and full design approval are complete. P0 remains in progress.

**Provider-selection implication:** WorkOS remains the preferred candidate for further evaluation and Auth0 remains the fallback, subject to proving acceptable SSO assurance and the approved session-bound MFA policy. If WorkOS cannot satisfy those requirements, reassess Auth0 or another provider. Provider selection remains OPEN.

**Reference basis:** NIST SP 800-63B-4 was used as a design reference for phishing resistance, multi-factor authentication and reauthentication concepts. The ContractLens A1/A2/A3 tiers and their freshness windows are application policy choices, not NIST assurance-level claims.

## D-022 — Approved audit-event catalogue, integrity and retention policy

**Date:** 2026-12-06  
**Status:** Approved product/security policy; implementation not authorised

**Purpose:** Define a provider-neutral audit architecture consistent with D-016 (tenant audit access/export), D-017 (privileged platform support), D-018 (sole-Owner recovery), D-021 (MFA/step-up) and the P1-A route/resource authorisation model.

**Proposed event coverage:** identity and authentication; MFA and step-up; session lifecycle; SSO assurance; authorisation and access denials; organisation/workspace membership and role/delegation changes; document and derived-workflow lifecycle; internal and external sharing; audit queries/exports; platform-support access; ownership/account recovery; security-policy and retention/legal-hold changes; audit integrity and key-management events.

**Required event envelope:** immutable event identifier; event schema version; occurred-at and recorded-at UTC timestamps; tenant and optional workspace; actor principal type and stable internal identifier; effective actor only where a separately governed delegation exists; action and outcome; target resource type and stable identifier; reason/result code; request/correlation identifiers; application session reference; authentication assurance tier/method where relevant; approval and support-ticket references; minimal client context; redacted, allow-listed change summary; integrity sequence and cryptographic integrity metadata.

**Integrity proposal:** append-only audit ledger; no in-place edits or deletion; corrections through linked compensating events; separately controlled writer, reader and exporter; tenant-scoped sequence and hash chaining over canonical event serialization; periodically signed integrity checkpoints; independent verification and alerting; key rotation with retained verification history. Exact storage technology and transaction/outbox mechanics remain open pending architecture and implementation authorisation.

**Access proposal:** Owner may read all tenant security/administrative events. Admin requires separately delegated, scoped, reviewable and revocable audit:read; it does not include export. Export remains Owner-only for the initial release. Members, Reviewers and External Collaborators have no default audit access. Audit query, view and export actions must themselves be recorded. Platform support remains a separate principal domain and must not gain tenant audit access by implication.

**Retention proposal for review (not adopted):**
- Tenant administrative, access-control, sharing, resource-governance and audit-access/export events: proposed seven years from event time.
- Authentication, MFA, session and security-decision events: proposed two years from event time.
- Platform-support and ownership-recovery events: proposed seven years from case closure or event time, whichever is later.
- Operational diagnostics and application telemetry that are not part of the authoritative audit ledger: proposed 90 days.
- Legal hold suspends scheduled deletion for the scoped records. Deletion must be authorised, recorded and verifiable; expired records must not remain indefinitely in replicas or searchable indexes beyond the approved backup-expiry process.

**Approval:** The user explicitly approved this catalogue, integrity model, access boundaries and the four retention periods on 2026-12-06. The periods are adopted as ContractLens default product policy, not represented as statutory minima or maxima. Before implementation and customer rollout, legal/privacy and customer-contract review must identify any applicable requirement that supersedes a default; any deviation must be documented, scoped, approved and auditable. Retention must be configurable by approved policy where lawful contractual or sector requirements differ; no customer or operator may silently shorten a mandatory period or extend it without an approved purpose. Backup expiry, export-artifact expiry, tenant termination, legal holds, deletion verification and exceptions must be specified in the implementation design.

**Operational rules:** security-critical state changes (role/delegation changes, ShareGrant changes, factor resets, recovery decisions, support approvals/access and retention/legal-hold changes) must not be reported successful until their required audit event is durably committed with the state change or through a proven transactional-outbox equivalent. If the required audit write cannot be secured, fail closed for the protected change. Audit-read/export actions must record actor, scope, filters/time range, outcome, record count and export artifact reference without copying event payloads or secrets into general logs. Integrity failures, gaps, chain mismatches and unexpected deletion attempts must alert the security/operations owners.

**Privacy and minimisation:** never record passwords, OTPs, authenticator seeds, private keys, access/refresh tokens, session cookies, document contents, full prompts/responses or unnecessary personal data. Store stable resource references and allow-listed metadata instead. IP address and user-agent collection must be purpose-limited, access-restricted and covered by the retention/privacy review.

**Scope:** This is an approved product/security design policy only. D-016 remains controlling for access rights. Approval does not select database/schema/storage technology or authorise source changes, dependencies, migrations, key provisioning, environments, vendor services, deployment, production changes or implementation. P1-A remains a draft pending its remaining design decisions and full design approval.


## D-023 — Resource lineage and derived-analysis access policy

**Date:** 2026-12-06  
**Status:** Approved product/security policy; implementation not authorised.

**Decision:** Derived artifacts must never become an alternate path to source resources. Access to a complete derived artifact requires current authorisation to its parent artifact and every required source resource, plus permission for the requested operation. Effective access is the intersection of these requirements. A derived artifact never grants broader access than its sources.

**Lineage requirements:** Every derived artifact must retain stable, explicit provenance to its parent context and all substantively used source resources. This includes multi-document chat answers, comparison outputs, research results and tool outputs, citations, exports, reports and generated artifacts. Document chunks link to their parent document; messages link to their chat and analysis context; citations link to the message, source document and verified passage. Mentioning a resource identifier in generated text is not lineage. Source membership and relationship integrity must be validated server-side.

**Workflow rules:** Each multi-document source is independently authorised and must belong to a permitted common organisation/workspace context. Comparison requires permission to both documents. Research and subsequent tool rounds remain within the authorised source scope and record each source/tool invocation. Citation opening and source highlighting perform fresh authorisation and must not reveal restricted surrounding content. A previously generated quotation is not continuing permission to view its source.

**Revocation/default denial:** If any required source becomes inaccessible, deny access to the complete dependent artifact by default; do not attempt partial redaction or recomputation without a separately approved and verified design. Re-evaluate affected chats, messages, comparisons, research outputs, citations, caches, exports and active streams after source permission, membership, suspension, deletion or ShareGrant changes. Preserve D-014: authorisation caches no longer than five seconds, in-flight streams/downloads revalidate at least every five seconds, and global denial within 30 seconds after successful revocation commit. Previously generated content in memory or history is not exempt.

**Sharing:** Source ShareGrants do not automatically authorise sharing derived artifacts. Derived artifacts are private to their authorised tenant/workspace by default. Sharing requires a separately scoped grant identifying the recipient, artifact, permitted actions and expiry, and current access to all required sources. Revocation of the derived-artifact grant independently removes recipient access. No tenant/workspace membership, unrelated chat, document, citation, comparison, research or administrative permission is implied.

**Deletion and export:** Source deletion triggers dependency evaluation. Export creation requires current authorisation to the artifact and all relevant sources; download artifacts/links must be scoped, access-controlled, short-lived and revocable where supported. The policy acknowledges that previously downloaded copies cannot reliably be recalled. Caches, temporary research data and generated exports must not become alternate access paths. Audit retention must preserve appropriate event references without retaining unnecessary source content.

**Audit:** Record analysis creation/access, source selection, comparison/research execution, tool invocations, citation access/source-opening attempts, derived-artifact sharing/revocation, source-driven denial/invalidation, export creation/download/expiry, background cancellation/invalidation and lineage/scope changes. Capture stable resource references and outcomes; do not copy contract contents, full prompts/responses, credentials or tokens into the audit ledger. Apply D-022.

**Acceptance criteria:** RL-01 no cross-tenant source enters analysis; RL-02 every multi-document source independently authorised; RL-03 comparison requires access to both documents; RL-04 research execution remains in authorised scope; RL-05 citations revalidate on open; RL-06 source revocation invalidates dependent artifacts; RL-07 caches and active streams cannot bypass revocation; RL-08 derived sharing requires explicit permission; RL-09 exports cannot outlive the authorised access window; RL-10 security-relevant lineage/access decisions are auditable.

**Existing decisions preserved:** D-006–D-014 sharing and revocation controls; D-016 audit access/export separation; D-017 platform support; D-018 sole-Owner recovery; D-021 MFA/step-up; D-022 audit-event catalogue, integrity and retention. Where applicable, D-014's five-second/30-second revocation bounds remain controlling.

**Scope:** Design approval only. No source changes, schema/migration, database, storage, dependency, provider, key, environment, deployment, production change or implementation is authorised. P1-A remains a draft pending remaining architecture decisions and full design approval; P0 remains in progress.


## D-024 — Legacy-record ownership, tenant/workspace mapping and reconciliation policy

**Date:** 2026-12-06  
**Status:** Approved product/security policy; implementation not authorised

**Decision:** Existing ContractLens records must not become tenant-accessible until their organisation/workspace ownership and resource relationships have been established from sufficient, independently verifiable evidence. Preserve original identity and provenance; do not infer ownership from filenames, email text or possession, document contents, usage patterns or unsupported user assertions.

**Evidence classification:**
- **E1 — Verified:** authoritative, independently verified account and organisation ownership evidence; eligible for controlled mapping.
- **E2 — Corroborated:** multiple consistent records independently reviewed against an authoritative source; eligible only after approval.
- **E3 — Indicative:** filenames, email text, timestamps, document contents and usage patterns; investigation only, never sufficient ownership proof.
- **E4 — Unknown/conflicting:** missing, ambiguous or contradictory evidence; quarantine and deny customer access pending resolution.

**Mapping rules:** Documents map to one verified organisation and authorised ownership context. Chunks inherit only their verified parent document context. Chats inherit only verified parent-document context. Messages inherit their verified chat context. Citations require independent validation of message-to-chat, citation-to-document and authorised source-set relationships. Child records cannot independently establish or change ownership.

**Quarantine:** Unowned, ambiguous, conflicting, orphaned or inconsistent records and dependent records are quarantined without destructive deletion or silent reassignment. Conflicting ownership claims require investigation and authorised review. No automatic repair of inconsistent relationships.

**Reconciliation governance:** Inventory read-only; collect evidence; classify E1–E4; prepare record-to-tenant/workspace mappings with evidence references; independently review and approve mappings; perform a separately authorised dry run; and undertake any production migration only under separate explicit authorisation. Preserve original identifiers, timestamps and provenance. Require referential-integrity checks, duplicate/orphan/conflict detection, idempotency, source/destination counts and checksums, audit history, backups, recovery and rollback criteria.

**Acceptance criteria:** LM-01 through LM-12 as recorded in P1-A Section 21: verified ownership for accessible documents; no weak-evidence ownership inference; correct inherited child context; validated citation lineage; quarantine of orphaned/conflicting records; preservation of identity/provenance; reviewable mapping approvals; independently verifiable reconciliation/rollback; no access before approval; and continued D-023/D-014 enforcement.

**Existing decisions preserved:** D-006–D-014, D-016–D-018 and D-021–D-023. This policy does not relax resource-level authorisation, derived-artifact lineage, revocation or audit requirements.

**Scope:** Design/policy approval only. No application source, schema, migration, database, data, storage, dependency, provider, key, environment, deployment, production or account changes are authorised. P1-A remains a draft pending remaining architecture decisions and full design approval; P0 remains in progress.


## D-025 — Initial enterprise role/action matrix and route-level enforcement boundaries

**Date:** 2026-12-06  
**Status:** Approved product/security policy; implementation not authorised

**Decision:** The initial enterprise role/action matrix and five outstanding rules presented for approval are approved. Permissions remain tenant-, workspace-, resource- and operation-scoped; a role never bypasses object-level authorisation, tenant isolation, workspace membership, ShareGrant scope, retention/legal-hold controls, D-014 revocation, D-021 step-up or D-023 derived-artifact lineage.

**Approved role/action baseline:**
- **Owner:** may read authorised tenant/workspace resources; create documents; update document metadata; delete subject to retention/legal-hold and audit controls; generate Q&A, multi-document analysis, comparisons and research for authorised sources; manage internal sharing, membership, workspace and organisation policy; invite external counterparties; create, modify and revoke external ShareGrants; read and export tenant audit records; and export contract data subject to current source authorisation and A2 step-up.
- **Admin:** may read authorised resources; create documents; update metadata; delete only subject to retention/legal-hold and audit controls; generate Q&A, multi-document analysis, comparisons and research within authorised scope; manage membership and workspace configuration within organisation policy, but cannot transfer ownership or remove the final Owner; manage internal sharing within delegated policy; and perform external invitation, grant creation, grant modification or grant revocation only under separate, explicit, revocable and audited Owner delegations for each capability. Admin contract-data export requires separate explicit Owner delegation; audit export remains Owner-only under D-016.
- **Member:** may read permitted workspace resources; create/upload documents; generate Q&A, multi-document analysis, comparisons and research only from authorised workspace sources; and share a document only with colleagues already authorised for that exact document in the same workspace. Members cannot grant new access, update document metadata by default, delete, export, manage membership/policy or exercise external-share capabilities.
- **Reviewer:** read/review only within explicitly assigned review scope. No upload, metadata update, deletion, message generation, share-grant change, audit access or onward sharing by default.
- **External Collaborator:** access only the exact resources and actions in a current, recipient-bound, active ShareGrant. No tenant/workspace discovery, membership, onward sharing, chat/message/citation/derived-analysis, download or export access by implication. Any such capability requires explicit separately authorised scope and D-023 lineage checks.

**Five resolved rules:**
1. **RM-01:** Members may create/upload documents within their authorised workspace; server context supplies tenant, workspace and creator.
2. **RM-02:** Members may generate Q&A, comparison and research outputs within their authorised workspace, with every source independently authorised and derived artifacts governed by D-023.
3. **RM-03:** Contract-data export is Owner-controlled by default. Admin export requires separate explicit, revocable and audited Owner delegation; A2 step-up and D-023 source checks apply. Audit export remains Owner-only under D-016.
4. **RM-04:** Reviewers may inspect explicitly assigned review material only; they cannot generate their own Q&A/research/analysis outputs under the initial baseline.
5. **RM-05:** Only the initiating user may stop their own active generation by default. A broader administrative cancellation capability is not included in the initial baseline and would require a separately approved policy.

**Route enforcement:** Apply the approved permissions to the ten inspected handlers across eight API route files: document listing/upload/read/delete; document chat history; single-document chat; multi-document chat; generation stop; comparison; and research. Enforce verified principal, tenant/workspace context and operation permission at the service/data-access boundary. Validate parent-child relationships for chat/document and message/chat. Multi-document requests must authorise every source before content retrieval or provider invocation. Citations revalidate on access. Streams, downloads, caches and grants must preserve D-014's five-second revalidation/cache limits and 30-second global denial bound. Derived artifacts remain subject to D-023. External document-only grants do not confer access to chat history, messages, citations or analysis.

**Security constraints:** Role membership does not override tenant/workspace/resource checks, legal holds, retention, audit, MFA/step-up, support-access separation or source-lineage requirements. No implied export, sharing, analysis or external access. No role may self-elevate or infer delegated permissions.

**Existing decisions preserved:** D-006–D-018, D-021–D-024, including D-014 revocation, D-016 audit read/export separation, D-017 privileged support, D-018 owner recovery, D-021 MFA, D-022 audit, D-023 derived lineage and D-024 legacy ownership.

**Scope:** Design/policy approval only. No source, schema, migration, database, data, storage, dependency, provider, key, environment, deployment, production, account or implementation change is authorised. P1-A remains a draft pending remaining architecture decisions and full design approval; P0 remains in progress.


### D-020 evidence revalidation addendum — 2026-12-06

The provider documentation and public commercial pages were rechecked against current vendor-published material. This addendum refines the comparison; it does not select a provider or replace the outstanding contractual and staging gates.

**WorkOS AuthKit — current documentation**
- The current MFA guide states that Hosted AuthKit's built-in MFA uses TOTP; a user-verified passkey can satisfy the MFA requirement without a separate TOTP challenge. It explicitly confirms that the backend receives no built-in amr, acr or MFA-completion claim/field identifying the factor completed by a particular session. auth_time, iat, session timestamps and factor enrolment are not proof of a completed MFA event.
- The environment-wide Required MFA setting does not apply generally to SSO. The organisation's own connection and upstream policy matter. A backend-controlled challenge can create session-bound proof for a fresh TOTP challenge, but this does not by itself establish A3 phishing-resistant verification. A trusted upstream SSO assurance assertion or verifiable passkey event must be demonstrated for the relevant session and action.
- Current session documentation confirms sid, org_id, client_id and auth_time; aud is absent by default. Validation must use trusted issuer configuration and the intended application client_id, or an explicitly configured and validated audience.
- Current session references document listing and revoking AuthKit sessions. WorkOS emits session.revoked events. These controls support revocation propagation but do not prove immediate invalidation of ContractLens local sessions, cached decisions or active streams.
- Current Next.js SDK documentation explicitly uses proxy.ts for Next.js 16 and documents sensitive internal session-header handling and no-store behaviour when cookies are present. This is useful compatibility evidence, not an exact ContractLens/Vercel test.
- Current public pricing lists AuthKit free up to 1 million monthly active users and $2,500/month per additional million; SSO and Directory Sync are priced per connection (published first-tier rate $125/connection/month); custom domain is $99/month; log streaming is $125/month per SIEM connection and event retention $99 per million events stored. Scale/Enterprise support commitments differ. Confirm current scope, currency, tax and negotiated terms in writing.
- WorkOS's current security review still identifies customer data in AWS us-east-1 and replicated backups in us-west-2. This remains a material constraint for customers requiring non-US processing or backup.

**Auth0 — current documentation**
- Current Auth0 MFA guidance describes checking amr for mfa in the ID token after successful MFA. Post-login Actions can add namespaced claims to ID and access tokens. This is a stronger documented starting point for recording successful MFA than WorkOS Hosted AuthKit's default token/session contract, but it is not yet a complete D-021 proof: the exact factor (especially phishing-resistant A3), SSO path, freshness, same-session binding, token type and refresh persistence must be tested. Do not use an ID token as an API access token.
- The current Auth0 Next.js SDK v4 guidance documents proxy.ts for Next.js 16 and server-side session access. An Auth0 support article dated 2026-02-20 confirms that the Next.js application session and Auth0 tenant session are distinct and are not automatically synchronised by the SDK; explicit expiry/revocation coordination is required.
- Current public pricing distinguishes Free, Essentials, Professional and Enterprise tiers, with B2B feature selection and plan limits. The public page lists Enterprise SLA at 99.99% and enterprise support; private deployment is an add-on. Pricing varies by plan, MAU, B2B/SSO/MFA entitlements and commercial terms. The public page is not a ContractLens quote.
- Auth0 public-cloud and private-deployment options exist, but the actual proposed tenant region, primary/backup/DR placement, subprocessors and contractual residency commitments remain unverified.

**Updated comparative disposition**
- WorkOS remains the preferred candidate for continued evaluation under D-019 because of its organisation-oriented AuthKit/SSO/Directory Sync capabilities, documented Next.js 16 integration, session APIs/events and comparatively transparent public pricing.
- Auth0 is a credible, materially stronger alternative for the MFA-evidence design because its documented post-MFA amr ID-token path and Actions can provide a basis for server-verifiable evidence. It is not selected: factor-level A3 proof, token/session binding, SSO behaviour, refresh behaviour, exact Next.js/Vercel compatibility, local-session revocation and a written B2B quote remain unproven.
- Neither candidate has passed the D-021 A3 gate or D-014 end-to-end revocation gate. Neither candidate's applicable executed DPA, precise primary/backup/DR locations, retention/deletion terms or customer-specific commitments have been accepted.
- No vendor account, connection, contract, paid plan, SDK, dependency, environment, secret, schema, application source, deployment or production setting was changed.

**Official evidence reviewed**
- WorkOS MFA: https://workos.com/docs/authkit/mfa
- WorkOS sessions: https://workos.com/docs/authkit/sessions
- WorkOS session API: https://workos.com/docs/reference/authkit/session
- WorkOS events: https://workos.com/docs/events
- WorkOS Next.js SDK: https://workos.com/docs/sdks/authkit-nextjs
- WorkOS security review: https://workos.com/blog/workos-security-review
- WorkOS pricing: https://workos.com/pricing
- Auth0 MFA guidance: https://learning.auth0.com/path/secure-auth0-applications-with-mfa
- Auth0 Actions custom claims: https://support.auth0.com/center/s/article/Set-ID-token-claims-using-actions
- Auth0 Next.js 16 guidance: https://auth0.com/blog/handling-auth-nextjs16-with-server-actions-middleware/
- Auth0 Next.js session synchronisation: https://support.auth0.com/center/s/article/Sync-session-with-Auth0-when-using-Next-js
- Auth0 pricing: https://auth0.com/pricing



### D-020 material Auth0 regional-resilience and MFA-factor findings — 2026-12-06

A further review of current official Auth0 support documentation identifies two material qualifications that must be included in the provider comparison:

1. **Public-cloud tenant locality:** Auth0 states that a public-cloud tenant's sub-region is assigned by its architecture and cannot be manually selected. Private Cloud allows a region to be selected from its supported list. A general regional endpoint or a high-availability statement is not proof of a customer-selectable primary, backup or disaster-recovery geography.
2. **Public-cloud backup/restore:** Auth0 states that it does not provide backup and restore services for public-cloud tenants. Tenant owners/administrators are responsible for backing up user data and tenant configuration using the available export/import and configuration tooling. Private Cloud restoration is a separate SKU. This is a material operational-resilience and customer-data recovery consideration; it must be assessed against ContractLens P1-I and customer obligations, not treated as an automatic provider backup guarantee.
3. **Access-token revocation:** Auth0 states that JWT access tokens cannot be revoked and remain valid until expiry; refresh-token revocation and logout do not automatically invalidate copies of already issued access tokens. Enterprise OIDC back-channel logout can trigger application session-clearing procedures, but its exact plan entitlement and ContractLens integration remain unverified. D-014 therefore requires ContractLens-owned local session/authorisation denial, short cache lifetime and active-stream revalidation regardless of provider.
4. **Passkey evidence:** Auth0 documents passkey detection in a Post-Login Action through the event.authentication.methods array with a method name of passkey. This is a more specific signal than a generic amr: mfa value, but still requires proof that the event is correctly bound to the validated user, tenant, session and transaction; the credential's user-verification and authenticator properties; the token's intended audience/type; and the D-021 freshness window. The presence of amr: mfa alone does not prove phishing-resistant A3.
5. **WorkOS passkey evidence:** AuthKit states that user-verified passkeys satisfy its MFA requirement and describes WebAuthn user verification. However, Hosted AuthKit still does not expose a built-in session-bound MFA-completion/factor claim. Its passkey acceptance guarantee therefore does not by itself provide the backend's required A3 evidence record.

**Revised comparative assessment:** Auth0's passkey detection is a useful potential advantage for factor-specific evidence, but its public-cloud tenant locality and absence of provider-managed public-cloud backup/restore are newly confirmed disadvantages for residency and resilience. WorkOS retains the conditional preference only for continued evaluation, not selection. A final comparison must score recovery ownership, regional control, data portability and local-session revocation alongside MFA, SSO, integration, price and support. D-020 remains OPEN.

**Official evidence reviewed**
- Auth0 public-cloud sub-region selection: https://support.auth0.com/center/s/article/Tenant-Creation-in-a-Specific-Sub-region
- Auth0 public-cloud backup/restore: https://support.auth0.com/center/s/article/backup-and-restore-features-provided-by-auth0-for-tenants
- Auth0 disaster recovery: https://support.auth0.com/center/s/article/Disaster-Recovery-Plan-for-Auth0-CIC-CICPU
- Auth0 access-token invalidation: https://support.auth0.com/center/s/article/Invalidate-the-API-token-after-user-logout
- Auth0 passkey detection in Actions: https://support.auth0.com/center/s/article/detecting-passkey-usage-in-auth0-post-login-actions
- WorkOS AuthKit passkeys: https://workos.com/docs/authkit/passkeys
- WorkOS MFA backend evidence: https://workos.com/docs/authkit/mfa



### D-020 evaluation worksheet created — 2026-12-06

Created the vendor-neutral evaluation worksheet at `docs/product-vision/P1_A_IDENTITY_PROVIDER_EVALUATION_WORKSHEET.md`. It consolidates mandatory eligibility gates, evidence owners/reviewers, WorkOS/Auth0 public-documentation baseline, D-021 A1/A2/A3 negative and positive test cases, D-014 multi-instance revocation acceptance cases, like-for-like quote inputs, decision method and current blockers.

The worksheet explicitly prohibits treating absent evidence as a pass and separates provider selection from implementation authorisation. It is a planning artefact only. No vendor outreach, account creation, contract acceptance, procurement, paid plan, staging connection, SDK/dependency, source, schema, environment, secret, deployment or production action was performed or authorised.

**Disposition:** D-020 remains OPEN; no provider selected.


### D-020 commercial target-market priority clarified — 2026-12-06

The product owner clarified that ContractLens targets a combination of small law firms, mid-sized organisations and large enterprises, with emphasis on mid-sized organisations and large enterprises. Small law firms remain in scope as a secondary segment.

This establishes qualitative market prioritisation only. It does not establish numeric customer counts, MAU, growth, SSO/SCIM connection counts, passkey adoption, audit-event volume, support/SLA, regional requirements, pricing bands or revenue forecasts. Those remain TBD until separately approved. The identity/security baseline remains common across segments; no mandatory D-021, D-014, tenant-isolation, privacy, audit or recovery requirement is relaxed for smaller customers.

The vendor-neutral evaluation worksheet now includes segment profiles, segment-specific sizing questions and a commercial weighting rule. Mid-sized and large-enterprise needs are primary evaluation dimensions; small-law-firm fit is secondary. Provider selection remains OPEN, and no vendor outreach or staging connection is authorised.


## D-020 addendum — MFA and enterprise SSO assurance revalidation — 2026-12-06

The current official-documentation review is recorded in `P1_A_IDENTITY_PROVIDER_EVALUATION_WORKSHEET.md`, Section S, and synchronised to P1-A Architecture Section 17.15.

**WorkOS:** Hosted AuthKit Required MFA enforces TOTP for supported non-SSO flows and accepts a user-verified passkey. Environment-wide Required MFA does not apply to SSO; the organisation's own MFA requirement is waived only when SSO uses that organisation's own connection. AuthKit tokens/session objects do not expose built-in `amr`, `acr` or MFA-completion proof, and `auth_time` is not a factor-verification timestamp. The Authenticate API response exposes `authentication_method` values including `Passkey` and `SSO`; this may be a useful server-observed transaction signal, but it is not proof of upstream SSO factor assurance. A backend TOTP challenge can provide fresh A2 evidence when ContractLens binds its successful verification to the validated identity/session/tenant/operation. Hosted passkey use still needs a fresh A3 operation-correlation proof.

**Auth0:** Post-Login Actions expose factor methods and timestamps, including passkey use. Auth0 documents a first-login caveat: `api.multifactor.enable()` may not expose the completed MFA method in the same first-login Action event; `api.authentication.challengeWith()` or `challengeWithAny()` is the documented newer challenge approach for subsequent Actions to observe the method. Upstream enterprise MFA remains controlled by the external IdP. OIDC claim mapping and SAML authentication-context handling must be configured and validated per connection. Generic `amr:mfa` is not A3 proof.

**Design direction:** ContractLens must normalise accepted assurance into a short-lived server-side record bound to provider issuer/subject/session, internal user, application session, tenant, exact protected operation, factor, verification time, expiry and replay state. A2 remains limited to 10 minutes; A3 requires a verified phishing-resistant passkey/WebAuthn ceremony with user verification within five minutes. Missing, ambiguous, stale, mismatched or replayed evidence is denied. SSO assurance is trusted per connection only; unsupported upstream assurance requires a separate step-up. Token refresh, session reuse, tenant/action changes, factor reset, logout, suspension and recovery do not extend or transfer evidence.

**Updated dispositions:** IDP-02 WorkOS PARTIAL / Auth0 PARTIAL; IDP-03 WorkOS PARTIAL / Auth0 PARTIAL; IDP-04 WorkOS PARTIAL / Auth0 PARTIAL. No gate passes from public documentation alone. D-020 remains OPEN; D-019's conditional WorkOS evaluation preference and Auth0 fallback remain unchanged. No provider selected and no vendor/account/procurement/contract/implementation/environment/deployment action authorised.


## D-020 addendum — A1 token-validation contract review — 2026-12-06

The provider-specific A1 evidence and negative acceptance cases are recorded in `P1_A_IDENTITY_PROVIDER_EVALUATION_WORKSHEET.md`, Section T, and synchronised to P1-A Architecture Section 17.16.

WorkOS AuthKit access tokens are JWTs verified against trusted discovery/JWKS metadata. The exact environment issuer must be configured; alternate/legacy issuer modes may require an expected issuer separate from the default discovery issuer. Default AuthKit tokens omit `aud`, so enforce exact application `client_id` binding or configure and validate an explicit audience. Do not equate the discovery issuer with the application Client ID, and do not use provider `org_id`, role or permissions as ContractLens authorisation.

Auth0 access tokens may be opaque or JWT depending on resource. ContractLens APIs must request a JWT for a registered custom API and validate issuer, API audience, signature, algorithm, expiry/time claims and scopes. ID tokens are separately validated for client audience and nonce and must not be used as API access tokens. Management API tokens are not user API credentials.

**Disposition:** IDP-01 remains OPEN for both providers pending exact ContractLens configuration and negative staging tests. No provider selected. No account, procurement, contract, paid plan, SDK/dependency, source, schema, environment, secret, deployment or production action authorised.


## D-020 addendum — public pricing, DPA and residency revalidation — 2026-12-06

The current public commercial and Trust & Compliance review is recorded in the evaluation worksheet, Section W, and P1-A Architecture Section 17.17.

WorkOS currently lists AuthKit free up to 1 million monthly active users, SSO and Directory Sync at $125 per connection for the first 15 with volume discounts, and separate charges for custom domain, log streaming and event retention. Its published DPA is dated 27 June 2023; it includes service-optimisation processing and backup/archive deletion by retention schedule. Its security review identifies AuthKit user/session/MFA data and US East customer data with US West replicated backups. Current service-specific contractual clarification and RPO/RTO remain outstanding.

Auth0's current public page shows Free up to 25,000 MAU, Essentials at $35/month up to 500 MAU, Professional at $240/month up to 500 MAU and Enterprise custom. The page has a B2B/B2C selector; these visible prices are not a ContractLens B2B quote. The current Okta DPA Rev 011426 applies to Auth0 but is not binding until correctly executed. The May 2026 subprocessor list identifies broad selectable public-cloud regions (USA, Canada, UK, EU, Japan and Australia); public-cloud sub-regions are architecture-assigned and global CDN/cross-region subprocessor processing remains relevant. Auth0 public-cloud backup/restore is customer-managed; Private Cloud restoration is a separate SKU.

**Updated gate dispositions:** IDP-07 residency PARTIAL/PARTIAL; IDP-08 DPA/subprocessors PARTIAL/PARTIAL; IDP-09 backup/restore OPEN/OPEN; IDP-11 support/SLA PARTIAL/PARTIAL; IDP-12 commercial fit OPEN/OPEN. No executed DPA, ContractLens-specific B2B quote or written operational commitment has been obtained. D-020 remains OPEN; no provider selected and no vendor outreach authorised.


## P1-A product-owner approval — account-linking policy — 2026-12-06

**Decision:** APPROVED.

The product owner explicitly approved P1-A Architecture Section 24, Account-linking policy, on 2026-12-06. The approved policy requires stable internal ContractLens user IDs and unique `issuer + subject` identity links; prohibits automatic account merging by email/domain/name; requires an authenticated existing account and fresh A2 to link a second identity; binds the link attempt server-side to the initiating user/session and provider transaction; verifies the new identity under the approved A1 contract; enforces atomic uniqueness; audits and notifies on success; prevents linking from transferring tenant/workspace membership or privileges; and routes conflicts/recovery through D-018 rather than manual support reassignment.

The Section 24 acceptance criteria are approved as design requirements. This approval does not select WorkOS or Auth0, resolve D-020, authorise implementation or change any source, schema, provider, account, environment, deployment or production system. P1-A Design 1.0 remains unapproved pending remaining open decisions and complete-design approval.


## P1-A product-owner approval — data classification and customer-content lifecycle — 2026-12-06

**Decision: APPROVED.** The product owner explicitly approved P1-A Architecture Section 25 and its acceptance criteria. Approval covers the four-level Public/Internal/Confidential/Restricted classification scheme; Confidential-by-default treatment for customer-uploaded content and derived artifacts; no-training-by-default for third-party general-purpose AI processors absent explicit customer opt-in under reviewed contractual terms; customer-content retention distinct from D-022 audit retention; scoped, authorised and audited legal holds; tenant-scoped, access-controlled exports; deletion across source, derived and processor copies where contractually available; and reapplication of deletion tombstones/legal holds before restored data is made available.

Exact retention periods, termination/export windows, deletion SLAs, backup-expiry cycles, processor-specific guarantees and regional commitments remain open legal/vendor/implementation inputs. This decision approves design policy only. It does not select an identity provider, authorise vendor outreach, implementation, data changes, source/schema/dependency, environment, deployment or production changes. P1-A Design 1.0 remains subject to the remaining D-020 gates and complete-design review/approval; P0 remains frozen.


## D-020 addendum — session revocation and exact-stack compatibility — 2026-12-06

The official-documentation review is recorded in the provider evaluation worksheet, Section X, and P1-A Architecture Section 17.18.

WorkOS documents session listing/revocation APIs and `session.revoked` events, plus a Next.js 16 AuthKit SDK path using `proxy.ts`. Its local session-cookie authentication helper does not itself make a network call, so ContractLens must not treat local cookie unsealing as proof that a session remains remotely active. Provider event delivery and end-to-end denial latency remain unverified.

Auth0 documents that issued JWT access tokens remain valid until expiry and cannot be revoked. Refresh-token revocation is eventually consistent; back-channel logout is a supplemental Enterprise capability and does not automatically revoke every refresh token. Auth0 also documents a Next.js 16 SDK v4 `proxy.ts` integration path.

**Gate disposition:** IDP-05 remains OPEN for both providers pending D-014 multi-instance/cache/stream testing and applicable commitments. IDP-10 remains OPEN pending exact ContractLens Next.js 16.3.6/Vercel compatibility tests. IDP-13 remains OPEN pending provider recovery/factor-reset evidence and D-018 bypass testing. No provider selected; no vendor outreach, implementation or environment/production changes authorised.


### D-020 public evidence addendum — provider account and factor recovery (2026-12-06)

The public-documentation review found materially different documented recovery surfaces, without establishing a final provider preference or closing D-020:

- WorkOS documents that password reset revokes all active provider sessions; Hosted AuthKit MFA uses TOTP; the Widgets API can remove all TOTP factors with an elevated access token; the standalone MFA API can permanently delete a factor; and passkey deletion is currently documented as an administrator action rather than a user self-service management flow. The reviewed public documentation does not establish a complete built-in lost-factor recovery-code journey or all required recovery assurance semantics.
- Auth0 documents recovery-code login when enabled, recovery-code regeneration through the Management API, full MFA reset operations, and a support-mediated recovery request where all authenticators and the recovery code are unavailable. Recovery-code login does not automatically re-enroll MFA. Auth0 password reset can leave the application-local session active unless the application clears it; Dashboard administrator identities are separate from application end-user identities.
- Neither provider's recovery mechanisms may be treated as ContractLens organisational ownership recovery. D-018 remains independent and cannot be bypassed by a provider recovery, support action, email change, factor reset or administrator operation.

Proposed acceptance controls include independent ContractLens re-verification before app-initiated recovery, invalidation of affected A2/A3 assurance records, user notification, auditability, fresh factor verification and negative cross-tenant/ownership-substitution tests. These controls are evidence and design proposals only; they do not authorise implementation, staging tests or changes to provider accounts/configuration.

Gate status remains: IDP-02 PARTIAL/PARTIAL; IDP-03 PARTIAL/PARTIAL; IDP-05 OPEN/OPEN; IDP-13 OPEN/OPEN. D-020 remains OPEN and no provider is selected. See P1-A evaluation worksheet Section 8 and architecture Section 17.19 for source references and acceptance detail.


### D-020 evidence ownership and vendor-question register — 2026-12-06

The evaluation now separates vendor-owned evidence from ContractLens-owned acceptance evidence. Written provider answers are required for upstream SSO assurance semantics, recovery proofing and factor-reset administration, revocation/event/token behaviour, exact residency and subprocessor locations, DPA/AI-processing/deletion terms, backup/restore/portability, SLA/support and comparable B2B pricing. ContractLens must separately test token validation, A2/A3 freshness and binding, tenant isolation, D-014 local denial, D-018 recovery separation, identity-link uniqueness, exact-stack compatibility and restore/export.

The complete per-gate matrix and prepared vendor question set are in worksheet Section 9; architecture Section 17.20 records the closure sequence. This is preparation only: no vendor outreach, support ticket, sales/procurement enquiry, provider connection, staging test or implementation is authorised. D-020 remains OPEN and neither provider is selected.


### P1-A tenant-isolation source traceability — 2026-12-06

A read-only review of the authoritative `main` source baseline (`9d1e4a5ff300920fcd28cf28b838cab795c88c8f`) confirmed that the current Prisma schema contains only Document, DocumentChunk, Chat, Message and Citation, with no identity/tenant/workspace/membership/permission models. The eight API handlers in the P1-A enforcement map have no visible principal/session/membership/tenant/permission enforcement calls. Unscoped lookups/listing and writes are visible in document, chat, multi-document, stop, compare and research paths. The single-chat handler also does not explicitly verify that a supplied existing chat belongs to the requested document; Citation's independent Message and Document foreign keys do not establish source-context consistency.

The source findings, route-by-route target controls and mandatory IDP-06 negative-test matrix are in architecture Section 17.21 and provider worksheet Section 10. This is source inspection, not a penetration test or proof of live production exposure; hosting-side controls remain unknown. IDP-06 remains OPEN for both providers. No tests or application changes were made.

**Unresolved design item:** Section 4.3's optional `WorkspaceMembership` wording must be resolved before implementation. The architecture must state whether workspace membership is explicit or whether a documented inheritance policy applies; no implicit workspace access may be assumed.


### P1-A D-025 role/action consistency review — 2026-12-06

A consistency review compared D-025 with D-007–D-018 and D-021–D-023 and architecture Sections 4, 6–9 and 20–22. The approved role principles remain directionally consistent with tenant/resource isolation, external-share boundaries, derived-source lineage and privileged-support separation. The review does not amend D-025.

The review identified one direct wording conflict: D-025 says Admin may manage internal membership, while D-015 states this does not imply membership creation. Until explicitly resolved, membership creation/invitation and privilege elevation must not be inferred from generic Admin membership-management authority. Other unresolved specification items are: (RA-02) how active organisation membership maps to the single default workspace under D-007; (RA-03) whether workspace membership grants baseline document read or only eligibility for document-specific access; (RA-04) exact content covered by external document:read, distinct from download/export; (RA-05) common Owner-delegation lifecycle and non-transitivity; (RA-06) support grant lifecycle/audit visibility and D-023 treatment of derived artifacts; and (RA-07) the separate exceptional legal/incident support procedure required before any such support exception can operate.

Historical pre-approval status: at the time of this entry, RA-01–RA-07 remained open. That status is superseded by the product-owner approval recorded under the following entries and by approved architecture Section 17.23 / worksheet Section 12. No implementation or test execution is authorised.

## P1-A RA-01–RA-07 authorization clarification history — superseded by approval — 2026-12-06

This entry records the pre-approval proposal. It is superseded by the product-owner approval recorded below; architecture Section 17.23 and worksheet Section 12 are now normative approved policy. D-025 remains unchanged.

Proposed outcomes:
- **RA-01:** Admin may inspect and suspend/revoke existing non-Owner memberships within scope; membership creation/invitation, role/privilege elevation, Owner actions, self-grant and onward delegation are excluded by default.
- **RA-02:** Each active organisation membership resolves to that organisation's single server-controlled default workspace in the D-007 initial release; no client-selected workspace entitlement; multi-workspace remains future scope.
- **RA-03:** Workspace membership is eligibility/isolation, not blanket document read. Proposed initial access: Owner within tenant/workspace, creator for own document, other Members/Admins only through exact internal resource grant, Reviewers through exact assignment, External Collaborators through exact ShareGrant.
- **RA-04:** External document:read is in-app rendered viewing and necessary text/chunks only; no original binary download, export, print-to-file, chats, citations, analysis, research or derived artifacts.
- **RA-05:** Owner-issued exact capability delegation with grantee/scope/purpose/mandatory expiry, A2, audit, revocation and use-time revalidation; non-transitive and no implied capabilities.
- **RA-06:** Separate just-in-time SupportAccessGrant, named operator and different platform approver, ticket/purpose/exact scope, maximum 60 minutes; customer content additionally requires Owner approval and is read-only; tenant audit shows appropriate support events without platform secrets.
- **RA-07:** Exceptional support only under documented legal compulsion or active security incident, two distinct platform approvers separate from operator, exact necessity/scope, maximum 60 minutes, audit, prompt Owner notification when permissible and independent post-event review.

The approved policy preserves D-007, D-008, D-014–D-018 and D-021–D-023. The pre-approval status in this historical entry is superseded by the approval record below. D-020 remains OPEN. No implementation, schema changes, staging tests, vendor outreach, environment changes or production access are authorised. P0 remains frozen.

## P1-A consolidated authorization model — final consistency review — 2026-12-06

Architecture Section 17.24 and provider worksheet Section 13 record the consolidated authorization model and final consistency review. The proposed authorization model is conditionally consistent with D-007, D-008, D-014–D-018, D-021–D-023 and D-025. The request decision is the intersection of verified principal, active tenant membership or exact special grant, server-resolved workspace, resource relationship, operation permission, grant/delegation scope, lifecycle, D-023 lineage, D-021 assurance and D-014 revocation.

The review confirmed that Admin, Member, Reviewer, External Collaborator and platform-support principal boundaries can be expressed without granting implied authority across domains. Historical pre-approval note: the RA-01–RA-07 package was awaiting approval at the time of this entry; that status is superseded by the explicit product-owner approval recorded below. D-021 A3 phishing-resistant step-up applies to platform-support access. Owner approval for customer content and separate platform dual control remain additional controls.

**Disposition:** This was the pre-approval conditional review and is superseded by the subsequent explicit RA-01–RA-07 approval and consolidated Design 1.0 baseline record below. D-020 remains OPEN; complete P1-A approval remains outstanding. No implementation, tests, vendor outreach, provider/environment or production changes are authorised. P0 remains frozen.


## P1-A RA-01–RA-07 product-owner approval — 2026-12-06

The product owner explicitly approved RA-01 through RA-07 exactly as documented in P1-A architecture Sections 17.23–17.24. Those sections are normative approved policy. The approved clarifications define bounded Admin membership administration; one server-resolved default workspace per active organisation membership in the D-007 initial release; explicit document visibility rather than blanket workspace read; exact in-app external document-read scope; non-transitive Owner-issued scoped delegations; just-in-time privileged support with separate operator/approver, A3 operator step-up and Owner approval for customer content; and narrowly governed exceptional legal/active-incident support.

D-025 remains approved and unchanged. RA-01–RA-07 clarify resource-access and privileged-authority semantics; they do not add generic role privileges or authorize implementation. The consolidated authorization model passed its final policy consistency review against D-007, D-008, D-014–D-018 and D-021–D-025.

**P1-A disposition:** Consolidated Design 1.0 baseline prepared for complete-design review. D-020 remains OPEN and no provider is selected. Complete P1-A approval remains pending provider selection/evidence closure or explicit acceptance of a documented bounded provider limitation and revised provider decision, followed by explicit approval of the entire Design 1.0. No vendor outreach, staging tests, implementation, provider/account/environment or production changes are authorised. P0 remains frozen.

## P1-A D-020 consolidated evidence closure register — 2026-12-06

Provider worksheet Section 15 is now the controlling D-020 evidence closure register for all IDP-01–IDP-13 gates. It reconciles public documentation already reviewed, provider-owned written commitments still missing, ContractLens-owned validation still outstanding, product-owner/legal/operations decisions, exit criteria and the sequence of separate authorisations required.

**Status reconciliation:** WorkOS and Auth0 each have 0 PASS, 6 PARTIAL (IDP-02, IDP-03, IDP-04, IDP-07, IDP-08 and IDP-11) and 7 OPEN (IDP-01, IDP-05, IDP-06, IDP-09, IDP-10, IDP-12 and IDP-13). No weighted score or final provider recommendation is permitted while mandatory gates remain unresolved. WorkOS remains conditional D-019 evaluation preference; Auth0 remains fallback; neither is selected.

**Closure boundary:** read-only public evidence reconciliation and internal design/assumption preparation may continue. Vendor outreach/quotes/DPA negotiation, provider account/connection creation, staging tests, implementation and production changes each require separate explicit authorisation. D-020 remains OPEN; P0 remains frozen.

## P1-A no-numbers provider commercial workload baseline — 2026-12-06

Created `docs/product-vision/P1_A_PROVIDER_COMMERCIAL_WORKLOAD_ASSUMPTIONS.md` as the internal qualitative baseline for future like-for-like WorkOS/Auth0 commercial comparison. It preserves the approved segment priority (mid-sized organisations and large enterprises primary; small law firms secondary) and defines common identity, federation, SCIM, MFA/passkey, tenant, audit, residency, support, recovery, environment and quote-normalisation assumptions.

No numeric workload quantities, customer counts, MAU, connections, percentages, prices, budget, forecast or capacity ceiling are assigned. Existing P0 synthetic numeric workload scenarios remain separate, unvalidated and not adopted as approved quote inputs. A future numeric schedule requires evidence provenance and explicit product-owner approval.

**Disposition:** IDP-12 remains OPEN for both providers; no comparable quote, score or selection. This documentation authorises no vendor outreach, quote requests, provider connections, staging tests, procurement, implementation or production activity. D-020 remains OPEN; P0 remains frozen.


## P1-A approval — qualitative provider commercial workload baseline — 2026-12-06

The product owner explicitly approved the qualitative workload assumptions baseline in `P1_A_PROVIDER_COMMERCIAL_WORKLOAD_ASSUMPTIONS.md`. Approval covers the segment priorities (mid-sized organisations and large enterprises primary; small law firms secondary), common identity/provider comparison dimensions, qualitative workload patterns, unknowns discipline and quote-normalisation rules.

Created `P1_A_PROVIDER_COMMERCIAL_NUMERIC_ASSUMPTIONS_SCHEDULE.md` as a blank controlled input template. No numeric customer counts, MAU, connection counts, event volumes, adoption rates, budgets, prices, forecasts, capacity ceilings or staffing assumptions have been entered or approved. Existing P0 synthetic numeric capacity scenarios remain separate and unvalidated. Any future numeric value requires evidence provenance and separate explicit product-owner approval.

**Disposition:** IDP-12 remains OPEN for both candidates; no comparable quote, score or provider selection. Qualitative baseline approval does not authorise vendor outreach, quote requests, provider connections, staging tests, procurement, implementation or production activity. D-020 remains OPEN; P0 remains frozen.


## P1-A approval — numeric commercial assumptions schedule structure — 2026-12-06

The product owner explicitly approved the blank `P1_A_PROVIDER_COMMERCIAL_NUMERIC_ASSUMPTIONS_SCHEDULE.md` as the controlled structure for future evidence-backed numeric commercial assumptions. Approval covers the schedule structure, definitions, provenance and approval controls only.

No numeric values, forecasts, budgets, prices or capacity ceilings are approved or populated. Synthetic P0 capacity scenarios remain excluded. Any future numeric entry requires authorised evidence or explicit owner-supplied input, a defined unit/measurement window, provenance, limitations and separate explicit approval. This does not authorise P0 work, customer-data extraction, vendor outreach, quote requests, provider connections, staging tests, procurement, implementation or production changes.

**Disposition:** schedule structure APPROVED; numeric inputs NOT APPROVED; IDP-12 and D-020 remain OPEN; P0 remains frozen.


## P1-A approval — numeric evidence-intake and validation framework — 2026-12-06

The product owner approved the evidence-intake and validation framework for future provider-commercial numeric assumptions. Proposed entries must include definition, unit/measurement window, segment applicability, source/date, calculation where derived, limitations/confidence, named owner and separate explicit approval. Conflicting evidence requires reconciliation; missing values remain TBD, never zero by default.

This approval authorises only the documented intake/validation process. It does not approve numeric values, customer-data extraction, P0 evidence work, vendor outreach, quote requests, provider connections, staging tests, procurement, implementation or production changes. Synthetic P0 capacity scenarios remain excluded.

**Disposition:** framework APPROVED; numeric values NOT APPROVED; IDP-12 and D-020 remain OPEN; P0 remains frozen.


## P1-A approval — generated customer and identity-population forecast base case — 2026-12-06

Because the repository contained no verified customer acquisition pipeline, signed customer commitments, measured customer identity population or validated conversion rates, a generated 12-month planning forecast was prepared with explicit assumptions, segment mix, per-organisation identity sizing, MAU definitions, acquisition phasing, calculations, readiness constraints and evidence limitations. The forecast is recorded in `P1_A_CUSTOMER_AND_IDENTITY_POPULATION_FORECAST_DRAFT.md`.

The product owner explicitly approved the base case for internal commercial planning:

- 7 new customer organisations: 2 small law firms, 4 mid-sized organisations and 1 large enterprise.
- Month-12 new-customer cohort: 506 provisioned human identities and 279 ContractLens-defined MAU.
- Provisional attachment assumptions: 3 SSO-enabled customer organisations/production connections and 2 SCIM-enabled customer organisations/production connections.
- Segment-level sizing and calculation assumptions as recorded in the forecast and controlled numeric assumptions schedule.

The approved values are generated planning assumptions, not observed customer facts, signed commitments, verified pipeline, market benchmarks or provider-billable quantities. Confidence remains LOW / UNVALIDATED. Existing customer and identity population remains UNKNOWN, not zero. Sustainable customer capacity remains NOT ESTABLISHED. Conservative and stretch scenarios remain unapproved sensitivities.

The approved base case is recorded in `P1_A_PROVIDER_COMMERCIAL_NUMERIC_ASSUMPTIONS_SCHEDULE.md`. This approval does not authorise revenue/budget modelling, vendor outreach, quote requests, provider connections, staging tests, procurement, implementation, infrastructure/environment changes or production activity. Provider quote fields remain NOT REQUESTED; total cost is NOT CALCULATED. D-020 / IDP-12 remain OPEN for both WorkOS and Auth0; neither provider is selected. P0 remains frozen and its synthetic scenarios remain excluded.

**Disposition:** base-case customer and identity planning assumptions APPROVED 2026-12-06; sensitivities NOT APPROVED; remaining numeric inputs TBD; provider selection NOT MADE.


## P1-A IDP-12 public list-price reconciliation — 2026-12-06

A read-only review of current official public pricing was completed against the approved 12-month base-case workload. The public sources and calculations are recorded in provider worksheet Section 21 and numeric assumptions schedule Section 15.

- WorkOS public list-price arithmetic: AuthKit user management free up to 1 million MAU; 3 SSO connections at $125/month each and 2 Directory Sync connections at $125/month each produce an indicative $625/month connection subtotal ($7,500 annualised; $22,500 over 36 months), excluding optional custom domain, log streaming, event retention, annual-credit terms and all unpriced services.
- Auth0 official B2B guidance (25 August 2026) states B2B Essentials starts at $150/month up to 500 MAU and includes three Enterprise SSO connections. Current public materials describe five organisations and one Enterprise Connection on the Free plan and include SCIM entitlement; the approved forecast contains seven organisations. The $150/month figure is recorded only as a public starting-price reference ($1,800 annualised; $5,400 over 36 months), not a full quote or TCO.
- WorkOS and Auth0 MAU definitions differ from the ContractLens planning definition. The forecast's 279 MAU is not assumed to equal either provider's billable MAU.
- Auth0 SCIM connection/billing treatment, exact applicable B2B plan entitlements and all optional enterprise terms remain unresolved. No zero-cost assumption is assigned to unresolved lines.

These figures are non-equivalent public list-price illustrations, not a like-for-like comparison, provider recommendation, approved budget or provider selection. No weighted score or TCO is calculated. IDP-12 remains OPEN for both providers pending provider-specific billing/entitlement reconciliation and comparable written 12/36-month B2B pricing. Vendor outreach and quote requests require separate explicit authorisation. No provider connection, staging test, procurement, implementation or production activity is authorised. P0 remains frozen.

**Disposition:** read-only public list-price baseline recorded; no quote, budget, TCO, weighted score or provider selection.


## D-026 — Free-only authentication and managed identity-provider deferral — 2026-12-06

**Decision:** The product owner directed that only free packages/services may be used. Do not purchase or activate paid identity-provider plans, per-connection charges, managed infrastructure add-ons, paid email/SMS services or infrastructure upgrades. If a capability cannot be delivered safely without payment, defer that capability and continue development without it.

**Managed provider disposition:** WorkOS managed production SSO and Directory Sync are not free at the planned connection count. Auth0 Free publishes five organisations and one Enterprise Connection, below the approved seven-organisation/three-SSO base-case cohort. WorkOS and Auth0 managed plans are NOT SELECTED for the current release scope. Their prior public pricing comparison remains historical evidence only. D-020 managed-provider selection is CLOSED FOR CURRENT RELEASE SCOPE AS DEFERRED / NO MANAGED PROVIDER SELECTED; this is not a PASS of historical WorkOS/Auth0 gates.

**Selected free-software direction:** use self-hosted MIT-licensed Better Auth packages for the application authentication foundation, subject to F0 compatibility/security preflight:
- `better-auth` core authentication/session framework;
- `@better-auth/sso` for operator-managed OIDC/SAML customer connections;
- `@better-auth/scim` for inbound SCIM 2.0 provisioning;
- Better Auth Organization plugin only after mapping its semantics to the approved ContractLens tenant/workspace model.

**Explicit exclusions:** Better Auth Infrastructure is paid and is not selected. Customer self-service SSO onboarding is deferred. No managed directory-sync, paid dashboard/security/messaging service, vendor account, paid provider connection, quote, contract, procurement or upgrade is authorised. If a customer requires a paid IdP/directory feature on its side, defer that connection rather than paying for it.

**Security conditions:** D-007–D-025 and RA-01–RA-07 remain unchanged. ContractLens owns principal/tenant/membership/workspace/role/permission decisions. SSO identity binding uses issuer plus subject, never email/domain auto-merge. SCIM provisioning does not grant application access; deprovisioning must trigger membership/authorization/session invalidation. SSO registration is operator-controlled and audited. SCIM must not be enabled until native interactive transaction support is proven for the exact Prisma 7.10/PostgreSQL adapter. A1/A2/A3, D-014 revocation, D-018 recovery, D-022 audit, D-023 lineage and route-level tenant-isolation tests remain mandatory.

**Implementation sequence:** F0 read-only compatibility preflight; F1 core identity/session; F2 tenant/resource authorization; F3 assurance/audit/recovery; F4 optional operator-managed SSO/SCIM; F5 release acceptance. See `P1_A_FREE_ONLY_AUTHENTICATION_IMPLEMENTATION_PLAN.md`.

**Approval boundary:** This decision selects the free-only architecture direction and authorises the read-only preflight/design path. It does not claim package installation or implementation. Source/schema/migration changes remain gated by revised P1-A Design 1.0 approval, root `AGENTS.md` local Next.js guide inspection, safe database/migration reconciliation and isolated non-production environment. P0 remains frozen.

**Disposition:** free-only Better Auth open-source path selected for detailed design/preflight; managed WorkOS/Auth0 NOT SELECTED; paid Better Auth Infrastructure NOT USED; self-service SSO DEFERRED.

## D-027 — P1-F2 bounded scope and acceptance baseline approval — 2026-12-07

**Status:** Approved scope baseline; detailed implementation decisions pending.

**Decision:** The product owner explicitly approved the bounded P1-F2 Tenant and Resource Authorization scope and acceptance baseline on 2026-12-07, as recorded in `P1_F2_TENANT_RESOURCE_AUTHORIZATION_IMPLEMENTATION_PLAN.md`.

**Consequences:**
- The approved scope, exclusions, normative P1-A role/visibility rules, implementation sequence and 14 F2 exit criteria are the controlling F2 scope.
- Approval authorises source-aware detailed design and explicit review of the ten implementation recommendations in `P1_F2_TENANT_RESOURCE_AUTHORIZATION_DETAILED_DESIGN.md`; it does not by itself authorise application implementation.
- No schema/DDL change, migration generation/application, database operation, dependency installation, provider/environment change, production access, deployment, PR merge or PR-ready transition is authorised by this decision.
- The PostgreSQL runtime/schema versus SQLite migration-history inconsistency remains a separate P0 prerequisite to persistence/migration work.
- The F1 HTTP 503 protected-resource gate remains in place until F2 implementation, regression evidence and explicit acceptance.
- Approved P1-A policy decisions, including RA-01–RA-07, D-014 and D-023, are not reopened by this scope approval.

**Disposition:** P1-F2 scope/acceptance baseline APPROVED; detailed design and decision closure in progress; implementation NOT STARTED.

## D-028 — P0 administrative completion and indefinite freeze; P1-F2 activation — 2026-12-07

**Status:** Owner-directed and controlling until superseded by explicit owner instruction.

**Decision:** The product owner directed that P0 be marked administratively COMPLETE and remain INDEFINITELY FROZEN until the product owner explicitly instructs that it be unfrozen. P1-F2 is to proceed as the active implementation milestone without reopening P0.

**Interpretation and controls:**
- P0 administrative completion is a programme-status/closure decision. It does not assert that every historical P0 technical finding has been technically remediated.
- No P0 investigation, remediation, deployment retry, Vercel quota/settings change, source/dependency/schema/migration/environment/production change, or other P0 work is authorised while the freeze remains active.
- P0 findings remain preserved as frozen historical risks and must not be used as an active P1-F2 blocker.
- P1-F2 proceeds under its approved bounded scope and source-aware detailed design. Keep the F1 HTTP 503 resource gate until F2 implementation, regression evidence and explicit acceptance.
- If a particular F2 change is found to require modifying a frozen P0 artefact, stop only that conflicting change and seek explicit product-owner direction; continue independent F2 work.
- PR #1 remains open, draft and unmerged. No production deployment or protected-data release is authorised by this decision.

**Disposition:** P0 = ADMINISTRATIVELY COMPLETE / INDEFINITELY FROZEN. P1-F2 = ACTIVE / IN PROGRESS.

## D-029 — P1-F2 first policy-engine implementation slice — 2026-12-07

**Status:** Implemented and CI-validated; limited to pure policy evaluation.

**Decision/record:** P1-F2 implementation commenced on `feature/p1-f2-tenant-resource-authorization`, branched from accepted F1 source head `a7373b0fdec7c0238875ecfe4e3221987b020a2f`. The initial slice adds a pure, fail-closed document authorization policy, unit tests and a dedicated CI workflow.

**Evidence:** [P1-F2 GitHub Actions run #2](https://github.com/Pedurabo/ContractLens/actions/runs/47705462593) completed successfully: 48/48 unit tests passed (including existing F1 pure suites), exact locked dependency installation passed, and F2-scoped ESLint passed.

**Implemented policy paths:** Owner/creator read; exact Admin/Member resource grant; exact Reviewer assignment; exact recipient-bound external ShareGrant read; tenant/default-workspace/resource-lifecycle checks; grant expiry/revocation and grantor-authority checks; action-specific assurance; unsupported actions deny by default.

**Boundary:** This does not yet prove database predicates, tenant persistence, route integration, provider-call ordering, streaming revalidation, or cross-instance revocation. All protected application routes remain behind the F1 HTTP 503 gate. No production data, provider, environment, deployment or PR #1 state was changed.

**P0 interaction:** D-028 remains controlling. P0 is administratively complete and indefinitely frozen. P1-F2 continues independently; no P0 artefact was changed.

## D-030 — P1-F2 trusted tenant-context resolver — 2026-12-07

**Status:** Implemented and CI-validated; pure context-resolution layer only.

**Record:** Added `lib/authz/tenant-context.mjs` and `tests/authz/tenant-context.test.mjs` on `feature/p1-f2-tenant-resource-authorization`. The resolver requires an active verified internal principal, exactly one active membership, an active organisation, and the organisation's persisted active default workspace. It denies ambiguous multi-organisation memberships, invalid roles, inactive tenant/workspace records, incomplete authoritative inputs and mismatched client selectors. Client-provided organisation/workspace IDs remain selectors, not authority.

**Evidence:** [P1-F2 GitHub Actions run #7](https://github.com/Pedurabo/ContractLens/actions/runs/47705817617) completed successfully: 63/63 tests passed, including the existing F1 pure suites; exact locked dependency installation and F2-scoped ESLint passed.

**Boundary:** The resolver currently accepts trusted records as inputs; Prisma persistence loading, request integration, external-principal context resolution and protected route integration remain outstanding. All protected API routes remain fail-closed behind the F1 HTTP 503 gate. P0 remains administratively complete and indefinitely frozen under D-028.

## D-031 — P1-F2 tenant and resource persistence model — 2026-12-07

**Status:** Implemented and CI-validated against disposable PostgreSQL; no migration generated or applied.

**Record:** The P1-F2 branch adds Organization, Workspace, Membership, ResourceGrant and permission, ShareGrant and permission, ReviewerAssignment and permission, and ChatDocumentSource Prisma models. Document gains nullable organisation/workspace/creator provenance and a default-true quarantine flag so existing legacy documents are not attributed to a tenant or user without evidence. Chat gains optional tenant context and explicit source relations; Citation can reference its source-set row.

**Validation:** [P1-F2 GitHub Actions run #10](https://github.com/Pedurabo/ContractLens/actions/runs/47706474617) passed exact dependency installation, Prisma Client 7.10.1 generation, disposable PostgreSQL 17 schema provisioning via `prisma db push` (no migrations), 63/63 tests and F2-scoped ESLint.

**P0 preservation:** The existing P0 `prisma/migrations/migration_lock.toml` and `20260924063744_init/migration.sql` were verified unchanged by their original Git blob SHAs. No P0 migration history, shared/production database, or Vercel settings were touched. P0 remains administratively complete and indefinitely frozen under D-028.

**Boundary:** This does not yet implement tenant bootstrap, database-backed context loading, scoped repositories, legacy-data disposition UI/workflow, route integration, provider-call ordering, source-set transaction writes, stream revalidation or complete F2 acceptance. The F1 HTTP 503 gate remains in force.
