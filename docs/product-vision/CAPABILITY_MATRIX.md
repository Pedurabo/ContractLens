# ContractLens — Current Capability Matrix

**Source reviewed:** original `Pedurabo/ContractLens` repository, branch `main`.  
**Review date:** 2026-12-05.  
**Important:** “Implemented in source” is not the same as production-verified or enterprise-ready.

| Capability | Source status | Evidence / limitation | Verification state |
|---|---|---|---|
| PDF and DOCX upload | Implemented | API accepts declared PDF/DOCX MIME types; no visible max-size or file-signature check | Source review only |
| Text extraction | Implemented | PDF parsing and DOCX extraction | OCR not implemented |
| Document library | Implemented | List, upload, processing state and delete UI/API | Ownership enforcement not evidenced |
| Chunking | Implemented | Overlapping chunks with character offsets | Runtime regression evidence outstanding |
| Single-document Q&A | Implemented | Gemini streaming, saved chat, deterministic quote matching | Runtime and semantic evaluation outstanding |
| Stop generation | Implemented | Stop endpoint updates message state | Caller/message ownership enforcement not evidenced |
| Chat history | Implemented | Chat/message/citation relations | Principal ownership enforcement not evidenced |
| Multi-document Q&A | Implemented | Multiple documents, per-document candidate quote checks | Access controls and quality evaluation outstanding |
| Comparison | Implemented | Clause/paragraph comparison; verifies quotations in each source | Semantic classification evaluation outstanding |
| Research agent | Implemented | Three local read-only tools; max six rounds; duplicate-call rejection | Prompt-injection evaluation outstanding |
| Citation navigation | Implemented | Character offsets drive source navigation | PDF page metadata unreliable |
| Citation verification | Implemented | Exact/normalized quotation matching against extracted text | Does not prove semantic support |
| Authentication | Not evidenced | No auth/session implementation found in inspected tree | Critical blocker |
| Tenant isolation | Not evidenced | No tenant/org/user models or owner-scoped route queries found | Critical blocker |
| RBAC and permissions | Not evidenced | No roles/permission model or policy service found | Not evidenced |
| Audit trail | Not evidenced | No dedicated audit-event model/service found | Not evidenced |
| Billing and entitlements | Not evidenced | No billing API/webhook path found in inspected tree | Roadmap target only |
| CI and automated tests | Not evidenced | No test script, test paths or GitHub workflow found in inspected tree | Requires further repository/runtime evidence |
| Production deployment | Declared in README | Vercel and PostgreSQL are described and linked | Not independently verified |
| Backup/restore and DR | Unknown | No operational evidence obtained | Open P0 evidence item |
| Monitoring and incident response | Unknown | No operational evidence obtained | Open P0 evidence item |

## Preservation rule

Existing document upload, extraction, grounded Q&A, saved history, multi-document analysis, comparison, research, verified quote matching and citation navigation are baseline capabilities to preserve. Any future refactor must demonstrate regression parity before replacing existing paths.

## Enterprise readiness interpretation

The current source demonstrates a useful single-application contract analysis prototype/product foundation. It does not yet provide source evidence for enterprise identity, tenant isolation, role-based access, audit governance, operational resilience, billing entitlements or tested release controls. Do not describe those target capabilities as implemented until evidence exists.
