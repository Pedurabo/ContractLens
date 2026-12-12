# ContractLens Enterprise Vision Board

**Destination:** A single, secure, evidence-centred enterprise platform for understanding contracts and managing the commitments and decisions that arise from them.

## 1. North-star experience

A customer brings a contract or related record into ContractLens. The platform preserves the source, extracts and indexes its contents, helps authorised users understand it, identifies risks and commitments, supports controlled review and negotiation, tracks performance, and keeps the evidence and decisions connected throughout the lifecycle.

The experience should feel like one coherent platform—not twelve disconnected products.

## 2. Capability map

```mermaid
flowchart TB
    A["ContractLens Enterprise Platform"]
    A --> B["Shared Enterprise Foundation"]
    B --> B1["Identity, tenants and permissions"]
    B --> B2["Document and version security"]
    B --> B3["Audit, retention and governance"]
    B --> B4["Search, integrations and platform operations"]

    A --> C["Understand"]
    C --> C1["Document Intelligence"]
    C --> C2["Contract Repository"]
    C --> C3["AI Contract Analysis"]
    C --> C4["Legal Knowledge Centre"]

    A --> D["Decide and Negotiate"]
    D --> D1["Contract Lifecycle Management"]
    D --> D2["Risk Intelligence"]
    D --> D3["Counterparty Intelligence"]
    D --> D4["Anna AI Assistant"]

    A --> E["Manage and Prove"]
    E --> E1["Obligation Management"]
    E --> E2["Compliance Intelligence"]
    E --> E3["Dispute and Evidence Management"]

    A --> F["Enterprise Control"]
    F --> F1["Administration and reporting"]
    F --> F2["Billing and entitlements"]
    F --> F3["APIs and external integrations"]

    C --> D
    D --> E
    E --> C
```

## 3. Twelve product domains

| ID | Domain | Destination |
|---|---|---|
| CL-01 | Document Intelligence | Secure ingestion, OCR, extraction, classification, indexing and retrieval |
| CL-02 | Contract Repository | Searchable, version-aware system of record for agreements |
| CL-03 | Contract Lifecycle Management | Drafting, review, negotiation, approvals, execution and renewal workflows |
| CL-04 | AI Contract Analysis | Grounded Q&A, clause analysis, comparison and structured review |
| CL-05 | Risk Intelligence | Explainable contractual, financial, operational and compliance risk findings |
| CL-06 | Obligation Management | Ownership, deadlines, evidence, reminders, escalation and completion |
| CL-07 | Compliance Intelligence | Requirements mapping, controls, monitoring and traceable assessments |
| CL-08 | Counterparty Intelligence | Due diligence, verification records and counterparty risk context |
| CL-09 | Dispute and Evidence Management | Provenance-aware evidence collections, chronology and controlled disclosure |
| CL-10 | Legal Knowledge Centre | Authoritative, dated, jurisdiction-aware legal and regulatory sources |
| CL-11 | Enterprise Administration | Tenants, users, permissions, security, billing, reporting and operations |
| CL-12 | Anna AI Platform | Conversational interface and governed AI-assisted workflows across domains |

## 4. Shared platform capabilities

These are cross-cutting capabilities, not optional add-ons:

- Tenant-aware identity, authentication and authorisation.
- Document, file and version lifecycle.
- Search, metadata, extraction and retrieval.
- AI orchestration, provider abstraction, model governance and evaluation.
- Evidence references, quotation verification and provenance.
- Workflow engine, task ownership, notifications and escalation.
- Audit events and immutable or tamper-evident records where appropriate.
- Reporting, analytics and export controls.
- Integration APIs, webhooks and background processing.
- Billing, plans, entitlements and usage controls.
- Security monitoring, backup, restore and operational observability.

## 5. End-to-end customer journey

1. **Acquire:** upload, import or receive an agreement through an authorised integration.
2. **Preserve:** retain the original and register its metadata, source and version.
3. **Understand:** extract, classify, search and analyse the document with source-linked answers.
4. **Assess:** identify clauses, obligations, exceptions and potential risks.
5. **Review:** route findings to authorised people and record their decisions.
6. **Negotiate:** compare proposed terms against approved playbooks and track revisions.
7. **Approve and execute:** enforce approval authority and connect execution records where supported.
8. **Operate:** assign obligations, monitor dates, collect performance evidence and manage renewals.
9. **Assure:** map requirements to controls and retain assessment evidence.
10. **Resolve:** assemble relevant records, chronology and provenance for audit or dispute preparation.
11. **Learn:** report on portfolio trends and improve approved playbooks and controls.

## 6. Experience principles

- One consistent navigation and design system.
- Role-based workspaces and dashboards.
- Clear separation between original evidence, extracted facts, AI analysis and human decisions.
- Every important finding should provide a path to its source and status.
- Progressive disclosure: concise summaries first, detailed evidence and controls when needed.
- Avoid overwhelming users with technical implementation details.
- Accessible, responsive interfaces and clear empty, loading, error and recovery states.

## 7. Strategic destination versus current reality

This board describes the destination. It does not certify implementation. Current implementation status is governed by [Current-State Baseline](CURRENT_STATE_BASELINE.md) and [Progress Tracker](PROGRESS_TRACKER.md).

## 8. Delivery checkpoint — 2026-12-07

The strategic destination above remains unchanged. The current implementation checkpoint is recorded separately so that delivered work is not confused with the full enterprise vision:

- **P1-A Identity, Tenant and Server-Side Access-Control Design 1.0:** APPROVED / CLOSED (2026-12-06).
- **F0 Compatibility and Repository Preflight:** COMPLETE / CLOSED (2026-12-06).
- **P1-F1 Core Identity and Session Foundation:** COMPLETE within its defined scope (2026-12-07). GitHub Actions validation run [#103](https://github.com/Pedurabo/ContractLens/actions/runs/47699620857) succeeded; the local authentication test suite passed 13/13.
- **P1-F2 Tenant and Resource Authorization:** COMPLETE / ACCEPTED (2026-12-07). P1-F2 was explicitly accepted by the product owner on 2026-12-07. The accepted implementation is on `feature/p1-f2-tenant-resource-authorization` at `a125bb91df3069558cd01aee691b685e1e44d26e`, following `09e4d4b94b2af5db7b06d7f056cac6fdcca2f209`. GitHub Actions [run #145](https://github.com/Pedurabo/ContractLens/actions/runs/47891480697) passed the complete P1-F2 authorization workflow: 118 pure tests, 54 database-backed tests and 2 runtime regressions. HTTP acceptance covered two application instances, three users, tenant/document/chunk/grant/chat lineage, authorized recipient access, indistinguishable 404 denials for unrelated principals, ALLOW/DENY audit events, invalid lineage denial, cross-instance grant revocation, and DELETE remaining HTTP 503 with the document unchanged. The final result was `P1-F2 HTTP ACCEPTANCE TEST PASSED`. Unsupported operations remain fail-closed; acceptance does not authorize removing remaining HTTP 503 gates.
- **P1-F3 Workflow Integration:** APPROVED BASELINE (2026-12-07). The product owner approved [P1-F3 Workflow Integration Detailed Baseline](P1_F3_WORKFLOW_INTEGRATION_DETAILED_BASELINE.md), covering the shared foundation and W1–W6 sequence, security principles, acceptance tests, and per-operation gate controls. W7 document deletion remains deferred pending separate lifecycle and retention definition. Implementation is to proceed one work package at a time, beginning with the shared foundation and W1 document ingestion. No operation is enabled by baseline approval; each HTTP 503 gate remains until its workflow passes acceptance and receives separate explicit enablement approval.
- **P1-F4 Security and Operational Hardening:** PLANNED / NOT STARTED.
- **P1-F5 Release and Deployment Readiness:** PLANNED / NOT STARTED.

**Continuing controls:** P0 remains ADMINISTRATIVELY COMPLETE / INDEFINITELY FROZEN. PR #1 remains open, draft and unmerged. Do not merge/ready PR #1, deploy, change infrastructure, alter migration history, or modify shared/production databases without separate explicit approval. Unsupported operations retain their no-store HTTP 503 fail-closed gates until each operation independently passes acceptance and the product owner authorizes enabling it. The `.vercel/` directory remains outside source staging and must be preserved.

P1-F1 completion does not mean the enterprise platform, overall P1 phase, or production release is complete. Administrator-driven revocation of another user's sessions and in-flight stream/download revocation semantics remain follow-up boundaries. P0 technical findings, including the historical PostgreSQL/SQLite migration-history mismatch, remain frozen and are not active follow-up work unless the product owner explicitly unfreezes P0. See the [Consolidated Programme Roadmap and Status](PROGRAMME_ROADMAP_STATUS.md) and [Progress Tracker](PROGRESS_TRACKER.md) for controlling details.


## 9. Delivery checkpoint — 2026-12-12 — W1 accepted

This checkpoint supersedes the 2026-12-07 delivery status in Section 8 where it conflicts. The strategic destination and twelve product domains above remain unchanged.

- **P0:** ADMINISTRATIVELY COMPLETE / INDEFINITELY FROZEN. Historical P0 risks remain documented as frozen/deferred; this checkpoint does not reopen P0.
- **P1-A Design 1.0 / F0:** APPROVED / CLOSED, as previously recorded.
- **P1-F1 Core Identity and Session Foundation:** COMPLETE within its accepted scope.
- **P1-F2 Tenant and Resource Authorization:** COMPLETE / ACCEPTED.
- **P1-F3 Workflow Integration:** ACTIVE. The approved detailed baseline governs the shared foundation and W1–W6 sequence.
- **W1 Document Ingestion:** **ACCEPTED / COMPLETE (2026-12-12)**. Product-owner confirmation covers implementation, migrations, provider verification and the completed acceptance/regression evidence. The local acceptance record was updated to “W1 ACCEPTANCE: COMPLETE”. Do not repeat or reopen W1 work.
- **W2 Single-document chat:** REMAINING — not accepted in the evidence reviewed for this checkpoint.
- **W3 Multi-document chat:** REMAINING — not accepted in the evidence reviewed for this checkpoint.
- **W4 Document comparison:** REMAINING — not accepted in the evidence reviewed for this checkpoint.
- **W5 Document research:** REMAINING — not accepted in the evidence reviewed for this checkpoint.
- **W6 Chat stopping:** REMAINING — not accepted in the evidence reviewed for this checkpoint.
- **W7 Document deletion:** DEFERRED by the approved baseline pending separate lifecycle, retention and recovery definition.
- **P1-F4 Security and Operational Hardening:** PLANNED; sequence follows workflow integration.
- **P1-F5 Release and Deployment Readiness:** PLANNED; separate release decision after hardening.

**Release boundary:** W1 acceptance is implementation acceptance only. It does not authorize production deployment, production configuration changes, removal of HTTP 503 gates, or opening the public upload route. Each operation requires its own acceptance and separate explicit enablement approval. No production or infrastructure change is made by this roadmap update.
