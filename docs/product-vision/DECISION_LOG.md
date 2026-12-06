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

