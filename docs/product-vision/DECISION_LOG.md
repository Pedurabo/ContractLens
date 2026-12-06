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
