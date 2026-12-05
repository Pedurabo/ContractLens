# ContractLens Enterprise Module Catalogue

This catalogue defines the target responsibilities of the twelve product domains. It is a scope map, not an implementation-status report.

## CL-01 — Document Intelligence

**Purpose:** reliably ingest and understand contractual and supporting documents.

**Target capabilities**
- PDF, DOCX and agreed additional formats.
- OCR for scanned/image-only documents.
- Extraction of text, tables, metadata and layout.
- Document classification and type detection.
- Chunking, indexing, search and retrieval.
- Processing states, validation and error recovery.
- Source coordinates, page references and traceable extraction results.

**Depends on:** secure storage, document lifecycle, background processing, extraction pipeline.

**Boundary:** preserves and extracts source content; it does not own the legal review workflow.

## CL-02 — Contract Repository

**Purpose:** provide the governed system of record for agreements and related versions.

**Target capabilities**
- Contract records, metadata, tags and ownership.
- Search, filters, folders or equivalent logical organisation.
- Version lineage and amendment relationships.
- Access policies, retention and archival.
- Document-to-counterparty and document-to-obligation relationships.
- Import/export and controlled bulk operations.

**Depends on:** CL-01, enterprise identity, tenant isolation and audit.

## CL-03 — Contract Lifecycle Management

**Purpose:** govern the process from contract request to approval and execution.

**Target capabilities**
- Intake and request forms.
- Templates and clause library.
- Drafting and editing workflows.
- Redlining and negotiation history.
- Playbook-based review.
- Approval routing, delegation and separation of duties.
- Counterparty collaboration.
- E-signature integration where selected.
- Execution and renewal handoff.

**Depends on:** CL-02, identity, workflow engine, notifications and audit.

## CL-04 — AI Contract Analysis

**Purpose:** provide grounded, explainable assistance for understanding and comparing agreements.

**Target capabilities**
- Contract Q&A and multi-document reasoning.
- Clause identification and structured analysis.
- Version and agreement comparison.
- Risk and obligation candidate extraction.
- Evidence-linked summaries and research.
- Confidence/limitations disclosure and human feedback.
- Evaluation datasets and regression measurement.

**Preservation requirement:** existing grounded Q&A, verified citations, source navigation, multi-document analysis, comparison and research must be inventoried and protected.

**Depends on:** CL-01, CL-02, retrieval, model orchestration and evidence services.

## CL-05 — Risk Intelligence

**Purpose:** identify and explain potential contractual exposure.

**Target capabilities**
- Configurable risk taxonomy.
- Financial, legal, operational, security and compliance risk categories.
- Clause-level source evidence.
- Impact, likelihood and rationale where defensible.
- Approved playbook deviations.
- Review, acceptance, mitigation and exception workflow.
- Portfolio-level risk reporting.

**Boundary:** flags potential risk for authorised review; does not issue guaranteed legal conclusions.

**Depends on:** CL-04, playbooks, audit and workflow services.

## CL-06 — Obligation Management

**Purpose:** turn contractual commitments into owned, monitored work.

**Target capabilities**
- Obligation candidates and human confirmation.
- Source clause and contract-version links.
- Owner, responsible team and counterparty.
- Trigger, due date, recurrence and dependencies.
- Evidence submission and review.
- Reminders, escalation and exception handling.
- Completion, waiver and change history.
- Renewal and notice calendars.

**Depends on:** CL-02, CL-04, workflow, notifications and audit.

## CL-07 — Compliance Intelligence

**Purpose:** connect applicable requirements to organisational controls and evidence.

**Target capabilities**
- Requirement and control libraries.
- Jurisdiction, source and effective-date metadata.
- Requirement-to-contract/control mapping.
- Assessment, findings and remediation.
- Evidence-backed monitoring.
- Regulatory change review and approval.
- Scope and limitations disclosure.

**Boundary:** no unsupported claim that an organisation is legally compliant.

**Depends on:** CL-10, CL-09, workflow and governance.

## CL-08 — Counterparty Intelligence

**Purpose:** organise due diligence and verified counterparty context.

**Target capabilities**
- Counterparty profiles and relationships.
- Due diligence checklists.
- Company registration and licensing evidence where authorised.
- Sanctions/adverse-media sources only where licensed and lawful.
- Source, timestamp, verification status and reviewer.
- Risk flags and periodic refresh.
- Conflict and beneficial ownership workflows where legally supported.

**Boundary:** clearly distinguish user-provided documents, extracted claims and independently verified external facts.

**Depends on:** CL-02, CL-05, authorised external data sources and audit.

## CL-09 — Dispute and Evidence Management

**Purpose:** assemble trustworthy, traceable records for audit, claims and dispute preparation.

**Target capabilities**
- Evidence collections and matter workspaces.
- Originals, versions and supporting records.
- Provenance, cryptographic hashes and timestamps.
- Custody and access history.
- Chronology and event relationships.
- Evidence index and controlled export.
- Review, redaction and disclosure controls.
- Linkage to contracts, obligations, communications and decisions.

**Boundary:** never fabricate, alter or misrepresent source evidence; generated summaries remain clearly labelled as generated.

**Depends on:** secure storage, audit, CL-02, CL-06 and workflow.

## CL-10 — Legal Knowledge Centre

**Purpose:** provide governed, source-based legal and regulatory context.

**Target capabilities**
- Jurisdiction-specific source catalogue.
- Primary legislation, regulations, official guidance and case-law sources where available.
- Publication and effective dates.
- Amendment and supersession tracking.
- Source provenance and retrieval.
- Research notes linked to contracts and findings.
- Review workflow for legal content updates.

**Initial strategic opportunity:** validate Uganda and selected East African jurisdictions before claiming broad regional coverage.

**Boundary:** research support, not final legal advice.

## CL-11 — Enterprise Administration

**Purpose:** control organisations, users, security, usage and operations.

**Target capabilities**
- Tenant and workspace administration.
- Roles, permissions and policy configuration.
- Invitations, lifecycle and session controls.
- Audit and access review.
- Retention, export and deletion administration.
- Usage, plan and entitlement management.
- Operational dashboards and support tooling.
- Enterprise configuration and reporting.

**Depends on:** platform foundation and all module services.

## CL-12 — Anna AI Platform

**Purpose:** provide a coherent conversational and task-oriented AI interface across ContractLens.

**Target capabilities**
- Conversational access to authorised contract and enterprise context.
- Tool orchestration with strict permission checks.
- Grounded answers and traceable actions.
- Human confirmation for consequential operations.
- Task planning, progress and resumability.
- Model/provider abstraction and policy enforcement.
- Evaluation, observability and cost controls.

**Boundary:** Anna is an interaction and orchestration layer, not a parallel source of truth or a bypass around module permissions.

**Depends on:** stable APIs and services across the platform.

---

## Shared services: avoid twelve silos

The modules should reuse shared services for:
- identity and authorisation;
- tenant and workspace context;
- documents, files and versions;
- extraction, indexing and retrieval;
- AI orchestration and evaluation;
- evidence, provenance and citations;
- workflow, tasks and notifications;
- audit and reporting;
- integrations and entitlements.

Module boundaries should be reflected in clear service ownership and APIs, not necessarily separate deployable applications.
