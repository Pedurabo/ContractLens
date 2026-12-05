# ContractLens Current-State Baseline

**Baseline status:** Preliminary, based on the repository README, package manifest and Prisma schema inspected during creation of this programme. A full source-code and deployment audit is still required.

## 1. Repository identity

- GitHub repository: `Pedurabo/ContractLens`
- Default branch observed: `main`
- Planning branch: `product/enterprise-platform-vision`
- This programme is specifically for the ContractLens product.
- CovenantEvidenceDesk is a separate project and is explicitly out of scope for this roadmap.
- Companion integrations or local directories must be mapped only after confirming their relationship to this repository.

## 2. Documented existing capabilities

The current README documents the following:

| Capability | Documented state | Verification still required |
|---|---|---|
| PDF and DOCX upload | Existing | Validate current end-to-end paths and limits |
| Text extraction | Existing | Inspect parser handling, errors and fidelity |
| Processing states | Existing | Verify persistence and retry behaviour |
| Document chunking | Existing | Inspect chunk strategy, metadata and scale |
| Contract Q&A | Existing | Verify current routes, service boundaries and tests |
| Streaming responses | Existing | Verify cancellation, disconnect and persistence behaviour |
| Citation verification | Existing | Inspect matching algorithm and edge cases |
| Source passage navigation | Existing | Verify page/offset behaviour in current UI |
| Multi-document Q&A | Existing | Verify tenant/access scoping and evidence integrity |
| Document comparison | Existing | Verify matching, explanations and evidence links |
| Agentic document research | Existing | Verify tool permissions, budgets and failure handling |
| PostgreSQL and Prisma persistence | Existing | Inspect current schema, migrations and deployment database |

The README also documents known limitations:
- OCR for scanned/image-only PDFs is not implemented.
- Clause matching is structural and heuristic.
- Research does not claim full-document absence when only retrieved sections were substantively inspected.
- Some research activity summaries may not enumerate local fallback tools.

These limitations must be rechecked against the current source before being treated as current facts.

## 3. Preliminary technology inventory

The inspected package manifest lists:
- Next.js 16 and React 19.
- TypeScript and Tailwind CSS.
- Prisma 7 and PostgreSQL adapter.
- Gemini SDK.
- PDF parsing and PDF.js packages.
- Mammoth for DOCX processing.
- SQLite-related adapter/dependency packages in addition to PostgreSQL dependencies.

The presence of a dependency does not prove that a feature is active or production-ready. Actual usage and architecture must be inspected.

## 4. Preliminary data model

The inspected Prisma schema includes:
- `Document`
- `DocumentChunk`
- `Chat`
- `Message`
- `Citation`

The schema shown includes extracted text and processing state on Document; chunk offsets and page metadata; chat/message history; and citation quote, verification state and source offsets.

This is only a preliminary model inventory. It does not establish the full current database schema, deployed migrations, tenancy model, authentication model or data ownership boundaries.

## 5. Critical unknowns

The following are not yet verified by this baseline:
- Current local repository and working-tree state.
- Full API and page inventory.
- Authentication and authorisation implementation.
- Whether strict multi-tenancy already exists.
- Storage provider, file visibility and retention behaviour.
- Complete data model and migration history.
- Background processing and queue architecture.
- Current automated test coverage and CI status.
- Production deployment topology and active environment configuration.
- Monitoring, backup and restore capabilities.
- Paddle integration state.
- Anna integration relationship, boundaries and current implementation.
- Security controls, privacy posture and compliance obligations.
- Real usage, performance and reliability measurements.

## 6. Required classification vocabulary

Every feature in the detailed baseline must receive exactly one primary status:

- **Implemented and verified** — source exists and relevant tests or reproducible checks demonstrate behaviour.
- **Implemented but unverified** — source exists, but adequate verification evidence is missing.
- **Partially implemented** — only part of the intended workflow or enforcement exists.
- **Designed only** — documented design/specification exists, but implementation is not evidenced.
- **Missing** — no implementation or approved design is found.
- **Deferred** — intentionally postponed by an explicit decision.

Do not upgrade a status based on README claims alone.

## 7. Baseline completion deliverables

- Repository and companion-component map.
- Architecture and deployment diagrams.
- User workflow and route inventory.
- API/service and data model inventory.
- Migration and data preservation review.
- Authentication, authorisation and tenant-isolation review.
- AI/evidence integrity review.
- Test/CI/build baseline.
- Operational/security risk register.
- Capability-to-target-module matrix.
- Prioritised, dependency-aware first implementation backlog.

## 8. Protection of the existing product

No implementation work should remove, replace or materially change existing customer-facing functionality until:
1. the behaviour is documented;
2. dependencies and data effects are understood;
3. replacement acceptance criteria exist;
4. a regression plan exists; and
5. the change is explicitly authorised.
