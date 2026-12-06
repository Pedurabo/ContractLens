# P1-F1 Dependency Risk Register

**Status:** Current dependency advisory inventory clean; P1-F1 remains in progress  
**Latest inventory:** [GitHub Actions run #10](https://github.com/Pedurabo/ContractLens/actions/runs/47684986199)  
**Latest validation:** [P1-F1 validation run #101](https://github.com/Pedurabo/ContractLens/actions/runs/47684986230)  
**Scanned commit:** `79588d671fe3e65e56596efc905e852bbaad1b7e`  
**Branch:** `feature/p1-f1-core-identity-session`  
**Date:** 2026-12-06

## 1. Executive result

The latest complete dependency inventory reports **zero known advisories** in all three captured views:

| Evidence view | Result | Exit / outcome |
|---|---:|---|
| `npm audit` — all dependency classes | 0 vulnerabilities | Exit 0 |
| `npm audit --omit=dev` — production-oriented view | 0 vulnerabilities | Exit 0 |
| OSV Scanner — regenerated npm lockfile | 0 findings (`results: []`) | Success |

The previous `fast-uri@3.1.8` finding is no longer present. The committed override `fast-uri: ^3.1.9` is included in the scan at commit `79588d6`. Earlier remediation also upgraded the Prisma family coherently to 7.10.1 and applied the documented overrides for `zod`, `ws`, `source-map-js`, `cross-spawn`, `effect`, and `minimatch`.

**Interpretation:** this is a clean point-in-time npm/OSV advisory inventory for the regenerated lockfile. It is not proof of exploitability/reachability, not a penetration test, and not evidence that every other P1-F1 security control is complete. In particular, the npm `--omit=dev` view is retained as a separate scanner view; a separately recorded clean `npm ci --omit=dev` installed-tree test has not been established by this artifact.

## 2. Latest evidence and reproducibility

- Inventory workflow: [Run #10](https://github.com/Pedurabo/ContractLens/actions/runs/47683951868)
- Artifact: [p1-f1-dependency-advisory-inventory](https://github.com/Pedurabo/ContractLens/actions/runs/47683951868/artifacts/16003030781)
- Artifact ID: `16001767475`
- GitHub artifact digest: `sha256:085fc80f8337ce4619f78061dd2c3cc9b283c542ac489d252dd4f6b45ba9effa`
- Artifact size: 96,047 bytes; created 2026-12-06 18:24:34 UTC; GitHub retention expiry 2026-12-20 18:24:33 UTC.
- Repository: `Pedurabo/ContractLens`
- Commit: `79588d671fe3e65e56596efc905e852bbaad1b7e`
- Branch: `feature/p1-f1-core-identity-session`
- Runtime: Node `v22.17.0`, npm `10.9.2`
- Provenance reports `osv_scanner_step_outcome=success`, `npm_audit_all_exit_code=0`, and `npm_audit_production_exit_code=0`.
- `package.json` SHA-256: `c5c83b1eeb2cab1c55147b81ced52a7c25dba783baf52cb8d8c5b86ab8435ec2`
- Regenerated `package-lock.json` SHA-256: `11690cf76641286d95230f927380badd430385cca048526b303b001d1c7df40e`
- Both npm audit JSON reports contain zero vulnerability records and metadata total 0. Their dependency metadata reports 374 production, 369 development, 128 optional, and 814 total dependency entries.
- OSV JSON contains `results: []`.

The workflow regenerated the lockfile from the committed manifest before scanning. The hashes above identify the exact manifest and scan-input lockfile in the uploaded artifact; the artifact is reproducible evidence for this commit, not a guarantee about future dependency updates.

## 3. Reconciled historical advisory/root-cause register

The initial inventory (Run #1, commit `a6b364a8f7cea61e275f4994c39e1a15bc9e59e4`) identified 33 distinct GHSA IDs across 11 root-cause package names. Subsequent commits remediated those dependency exposures. The table below preserves that historical reconciliation without treating each scanner record as a separate root cause.

| Historical root-cause package | Initial advisory count | Initial highest severity | Remediation recorded | Latest inventory disposition |
|---|---:|---|---|---|
| `next` | 16 | Critical | Next.js and `eslint-config-next` upgraded to 16.5.0 | No current npm/OSV finding |
| `sharp` | 1 | High | Resolved patched version verified in prior lockfile review; Next.js stack upgraded | No current npm/OSV finding |
| `zod` | 1 | High | Override `^4.6.6` | No current npm/OSV finding |
| `ws` | 1 | High | Override `^8.23.0` | No current npm/OSV finding |
| `source-map-js` | 1 | High | Override `^1.2.2` | No current npm/OSV finding |
| `mysql2` | 2 | High | Prisma family upgraded coherently to 7.10.1 | No current npm/OSV finding |
| `deepmerge-ts` | 1 | High | Prisma 7.10.1 dependency update | No current npm/OSV finding |
| `effect` | 1 | High | Override `^3.22.1` | No current npm/OSV finding |
| `fast-uri` | 4 | Moderate | Override `^3.1.9` | No current npm/OSV finding |
| `cross-spawn` | 3 | Critical | Override `^7.1.0` | No current npm/OSV finding |
| `minimatch` | 2 | Moderate | Override `^11.0.8` | No current npm/OSV finding |

The initial counts are historical advisory IDs grouped by affected root-cause package. npm audit package-node records and OSV affected-package entries are alternate representations of the same dependency graph and must not be summed. Four `fast-uri` advisories, for example, represented one affected package root, not four independent package remediation tasks.

The original GHSA identifiers are preserved in the initial inventory evidence and prior version of this register. The current Run #6 artifact contains no findings, so no advisory IDs are currently outstanding in the scanned dependency graph.

## 4. Validation after remediation

- [P1-F1 full validation Run #101](https://github.com/Pedurabo/ContractLens/actions/runs/47683951789): succeeded on commit `79588d6`. Install, tests, type-check, lint, build, and runtime acceptance completed successfully.
- [Dependency inventory Run #6](https://github.com/Pedurabo/ContractLens/actions/runs/47683951868): succeeded on the same commit. Both npm audit views and OSV returned zero findings.
- Prior full validation Run #96 also succeeded on the preceding dependency-remediation commit. Run #97 is the relevant validation for the final `fast-uri` override.
- These GitHub Actions results validate the repository build/test/runtime workflow and the dependency inventory. They do not validate a production deployment or a live email-provider integration.

## 5. Outstanding assurance and P1-F1 exit criteria

The dependency advisory workstream can be marked **clean for the scanned commit**. P1-F1 itself remains **IN PROGRESS / NOT ACCEPTED** until its other exit criteria are evidenced and explicitly accepted.

| Control / criterion | Current disposition |
|---|---|
| npm all-dependency advisory inventory | **PASS — zero findings** on commit `38d2979` |
| npm production-oriented advisory inventory | **PASS — zero findings** on commit `38d2979` |
| OSV lockfile inventory | **PASS — zero findings** on commit `38d2979` |
| Full P1-F1 CI validation | **PASS** — Run #97 |
| GitHub Dependabot alert inventory | **UNKNOWN** — independently retrieve and reconcile |
| GitHub Code Scanning / SAST inventory | **UNKNOWN** — independently retrieve and reconcile |
| GitHub secret-scanning alert inventory | **UNKNOWN** — independently retrieve and reconcile |
| DAST / application security testing | **PASS — isolated OWASP ZAP passive baseline report captured; findings remain under triage** |
| Live email verification delivery | **PENDING** — Better Auth mock acceptance is not proof of real provider delivery; provider choice, credentials and environment changes remain unauthorized |
| Production database compatibility and migration safety | **DEFERRED / OPEN** — PostgreSQL runtime/schema versus SQLite migration-history inconsistency requires isolated validation |
| Final F1 documentation and acceptance | **OPEN** |

### Security and rollout guardrails

- Keep the pull request draft; do not merge or mark ready without explicit authorization.
- Do not deploy, change Cloudflare configuration, provision production resources, or touch live/customer data.
- The Cloudflare Workers Builds failure previously reported — `This Worker does not exist on your account` — is a separate external integration/configuration issue, not a dependency scan or application CI failure. Do not create the Worker or change account configuration without authorization.
- Preserve the protected-route HTTP 503 fail-closed gate pending F2.
- Do not enable mandatory email-verification sign-in gating until actual provider delivery and callback behavior are configured and tested.
- Do not include the separate `D:\\2026 projects\\ContractLens-Anna` integration folder in this repository workstream.
- F2 remains blocked until all F1 exit criteria are complete and accepted.

## 6. Evidence limitations and maintenance

- This inventory is point-in-time evidence for commit `79588d671fe3e65e56596efc905e852bbaad1b7e`. Rescan after any dependency or lockfile change.
- GitHub artifact retention is time-limited. Preserve the artifact outside GitHub if longer-term audit retention is required.
- A zero-advisory scanner result means no matching advisories were returned by these databases for the scanned dependency graph at scan time. It does not establish that the software is free of vulnerabilities.
- Dependabot, Code Scanning/SAST, secret-scanning and DAST statuses must remain unknown/not evidenced until their own results are retrieved; do not infer zero from unavailable access.
- This register tracks dependency advisories and related evidence. It is not a complete security assessment or penetration-test report.


## 7. DAST baseline evidence — 2026-12-06

The isolated application was built against disposable PostgreSQL and scanned using the OWASP ZAP passive baseline workflow.

- Workflow: [P1-F1 DAST baseline Run #3](https://github.com/Pedurabo/ContractLens/actions/runs/47684986458)
- Scanned commit: `79588d671fe3e65e56596efc905e852bbaad1b7e`
- Artifact: [p1-f1-owasp-zap-passive-dast](https://github.com/Pedurabo/ContractLens/actions/runs/47684986458/artifacts/16001888638)
- Artifact ID: `16001888638`
- GitHub artifact digest: `sha256:bbb05dc47d29103949ff044b8d081196ab3465d7fc97b3509c18c9e77b1efa41`
- Artifact includes `zap-report.json`, `zap-report.html`, and the isolated Next.js application log.
- ZAP passive scan and report upload both completed successfully. The workflow's green result is evidence that the scan ran and reports were captured; it is not evidence of zero findings.
- The report contains 12 alert categories, including three Medium-risk CSP findings, three Low-risk cross-origin policy header findings, and informational findings. There were no ZAP FAIL alerts reported in the initial run log, but that is not equivalent to a clean scan.

### Findings requiring disposition

| ZAP alert | Reported instances | Initial disposition |
|---|---:|---|
| CSP: Wildcard Directive | 2 | Review the policy's broad source expressions and tighten where compatible |
| CSP: script-src unsafe-inline | 3 | Residual CSP weakness; plan nonce/hash-based script policy after compatibility testing |
| CSP: style-src unsafe-inline | 3 | Residual CSP weakness; determine whether framework styling requires this and reduce if feasible |
| Cross-Origin-Embedder-Policy missing/invalid | 2 | Assess applicability and compatibility before setting |
| Cross-Origin-Opener-Policy missing/invalid | 2 | Assess popup/authentication and integration behavior before setting |
| Cross-Origin-Resource-Policy missing/invalid | 5 | Assess asset sharing requirements before setting |
| Authentication Request Identified | 1 | Informational scanner-generated request |
| Sensitive Information in URL | 4 | ZAP generated test GETs with synthetic email/password query values on sign-in/sign-up routes; verify no application-generated real credentials or tokens are placed in URLs |
| Modern Web Application | 2 | Informational |
| Non-Storable Content | 2 | Informational; review cache semantics |
| Storable and Cacheable Content | 5 | Review the HTML document response cache policy, especially the sign-in page; static fingerprinted assets may be safely long-lived |
| Storable but Non-Cacheable Content | 1 | Informational |

The sensitive URL instances contain ZAP's synthetic `zaproxy@example.com` and `ZAP` values, produced by its authentication form detection. They are not evidence that real user credentials were observed in traffic. The app should still be checked for redirects, callback URLs and logs that could expose actual credentials or verification tokens.

The CSP currently includes `'unsafe-inline'` for scripts and styles. This is a known residual finding, not a fully hardened CSP. Do not remove it blindly: Next.js runtime compatibility must be tested, ideally using nonce/hash support and a report-only rollout before enforcement.

### DAST scope limitation

This was a passive baseline scan against an isolated, unauthenticated app instance. It did not exercise authenticated workflows, tenant authorization, upload/download paths, document processing, API authorization, business logic, or active attack rules. It is a baseline, not a penetration test or a full DAST acceptance result.

The first attempt's report-generation problem has been corrected: Run #3 produced and uploaded both machine-readable JSON and HTML reports. Continue with authenticated crawling and targeted security tests only in isolated test infrastructure.
