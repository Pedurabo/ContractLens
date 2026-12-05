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
