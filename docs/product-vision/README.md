# ContractLens Enterprise Platform Programme

This directory is the durable source of truth for the agreed long-term direction, roadmap, scope boundaries and delivery progress of **ContractLens**.

> **Product ambition:** evolve ContractLens from an AI-assisted contract analysis application into an enterprise-grade Contract Intelligence and Legal Operations Platform.

## Read in this order

1. [Product Vision](PRODUCT_VISION.md) — why we are building the platform, who it serves and what success means.
2. [Vision Board](VISION_BOARD.md) — the destination, capability map and relationships between platform domains.
3. [Master Roadmap](MASTER_ROADMAP.md) — phased programme, dependencies, deliverables and exit criteria.
4. [Module Catalogue](MODULE_CATALOG.md) — scope and boundaries for the twelve capability domains.
5. [Architecture Map](ARCHITECTURE_MAP.md) — source-backed current application architecture and trust boundaries.
6. [Capability Matrix](CAPABILITY_MATRIX.md) — implemented-source capabilities versus unverified enterprise targets.
7. [P0 Risk Register](P0_RISK_REGISTER.md) — prioritised source-review risks, evidence and disposition.
8. [Current-State Baseline](CURRENT_STATE_BASELINE.md) — detailed source findings and open verification items.
9. [P1-F3 Workflow Integration Detailed Baseline](P1_F3_WORKFLOW_INTEGRATION_DETAILED_BASELINE.md) — approved F3 scope, architecture principles, sequence and acceptance criteria.
10. [W1 Document Ingestion Acceptance Record](W1_ACCEPTANCE_RECORD.md) — formal W1 acceptance decision and reconciled evidence.
11. [W2 Single-Document Chat Acceptance Record](W2_ACCEPTANCE_RECORD.md) — formal W2 acceptance decision and evidence.
12. [W3 Multi-Document Chat Acceptance Record](W3_ACCEPTANCE_RECORD.md) — W3 evidence, pending live-runtime criterion and acceptance disposition.
13. [Progress Tracker](PROGRESS_TRACKER.md) — current programme state, completed decisions, blockers and next authorised action.
14. [Decision Log](DECISION_LOG.md) — durable record of strategic decisions.
15. [Working Rules](WORKING_RULES.md) — rules for protecting the existing product and controlling implementation.

## Non-negotiable interpretation

- This is a **target vision**, not a claim that all listed capabilities already exist.
- The existing application and its working functionality must be preserved.
- The programme starts with an evidence-based architecture and implementation baseline.
- Design approval, code implementation, test verification and production release are separate states.
- No production deployment, database migration, environment change, destructive operation or broad refactor is authorised merely by this roadmap.
- Update the progress tracker whenever a milestone is started, verified, blocked, deferred or completed.

## Current programme status

**Stage:** P1 enterprise foundations; P1-F1 and P1-F2 accepted; P1-F3 implementation in progress.

**Current milestone:** P1-F3 — Workflow Integration. W1 and W2 are ACCEPTED. W3 core automated evidence passed on 2026-12-13 (PostgreSQL 7/7, HTTP handler 3/3, regression 132/132 and production build), but FORMAL ACCEPTANCE remains PENDING because the live Next.js POST smoke test did not complete within its deadline. The W3 record documents the outstanding criterion. W4–W6 remain subsequent packages; W7 deletion remains deferred. Acceptance does not authorize production deployment or opening any public workflow gate.

See [Programme Roadmap Status](PROGRAMME_ROADMAP_STATUS.md) and [Progress Tracker](PROGRESS_TRACKER.md) for the operational status.
