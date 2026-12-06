# ContractLens — P0 Discovery Risk Register

**Baseline source:** `Pedurabo/ContractLens`, branch `main`.  
**Review date:** 2026-12-05.  
**Status:** discovery findings; no implementation changes authorised or performed.

Severity reflects potential impact if the source-level gap is present in the deployed application. Likelihood and exploitability have not been tested.

| ID | Priority | Risk | Source evidence / uncertainty | Required disposition |
|---|---|---|---|---|
| CL-P0-R01 | Critical | No application-level identity/ownership enforcement evidenced | Document list/detail/delete, chat, multi-chat, comparison and research routes use IDs without visible principal/tenant scoping. Hosting-side controls unknown. | Establish identity provider/session model and enforce object-level authorisation on every read/write/stream/stop path; add cross-tenant regression tests. |
| CL-P0-R02 | Critical | PostgreSQL runtime/schema versus SQLite migration mismatch | Prisma datasource and adapter use PostgreSQL; migration lock and initial migration are SQLite. Actual deployed DB/history unknown. | Inspect production database and migration history read-only; design a reviewed reconciliation plan before any migration. |
| CL-P0-R03 | High | Citation relationship integrity is not fully enforced | Citation links independently to Message and Document; no schema-level constraint proves source document belongs to message's chat. Multi-document use requires explicit source membership model. | Design citation provenance and source-membership relations; add integrity constraints and tests. |
| CL-P0-R04 | High | PDF page provenance inaccurate | Upload assigns pageNumber=1 to every chunk whenever PDF pageCount is present. | Preserve reliable page boundaries during extraction and chunking; test multipage PDFs and source navigation. |
| CL-P0-R05 | High | Upload validation/resource controls incomplete | Declared MIME allowlist and non-zero size only; no visible max size or magic-byte validation; synchronous extraction. | Add request/file limits, content signature checks, bounded processing and failure recovery after approved design. |
| CL-P0-R06 | High | AI prompt injection and interpretation risk | Research prompt lacks explicit robust untrusted-document instruction boundary; evidence verification confirms text presence, not legal interpretation. | Add layered prompt/data separation, constrained tools, adversarial fixtures, evaluation and human-review boundaries. |
| CL-P0-R07 | High | AI cost and abuse controls not evidenced | No app-level rate limits, per-user quotas, concurrency controls or spend budgets found in inspected tree. | Add identity-aware quotas, provider budgets, concurrency controls and abuse monitoring. |
| CL-P0-R08 | High | Build/test/CI assurance not established | No test script, test paths or GitHub Actions workflow found in inspected tree; no build/lint/test run yet. | Establish deterministic test strategy, CI, security regression and release gates. |
| CL-P0-R09 | High | No provider-managed backups/PITR on current Free database plan; recovery and monitoring readiness incomplete | Connected Prisma Postgres plan is verified as Free; current Prisma documentation says Free has no automated backups or PITR. Manual backup existence, external schedules and restore tests are unknown. | Establish independent scheduled backups or an approved plan with suitable recovery, verify retention and perform a controlled restore test before production data is treated as recoverable. |
| CL-P0-R10 | High | Confirmed vulnerable-version overlaps across production and development dependency trees; runtime exposure and alert inventory remain partly unknown | Authoritative-main npm audit reports 19 package-level summary rows (2 Critical, 9 High, 8 Moderate); raw npm JSON, OSV JSON and OSV SARIF each contain the same 33 unique GHSA IDs across 11 affected package identities (33 shared; 0 npm-only; 0 OSV-only). npm parent/aggregate rows are not additional affected package identities. Production-tree concerns include next@16.3.6, optional sharp@0.35.4, source-map-js@1.2.1 and ws@8.21.3; Next/sharp share the CVE-2026-96889 librsvg/SVG decoder root-cause cluster (with an OSV alias/reference inconsistency recorded). App-level preconditions and deployment mitigation remain unverified. See `DEPENDENCY_RISK_RECORD.md`, Sections 3–5 and 10. | Keep OPEN; obtain deployment-specific Vercel image-optimizer mitigation evidence and GitHub alert inventory; confirm CI dependency installation/execution exposure; propose separately approved dependency maintenance only after compatibility review. |
| CL-P0-R11 | Medium | Secret operations/provider data governance unknown | Server-side env var names identified; secret values not read. Rotation, access scopes, provider retention/residency and DPA unknown. | Review environment configuration metadata and provider data-processing terms without exposing secret values. |
| CL-P0-R12 | Medium | Error/log redaction and auditability incomplete/unknown | Generic client errors observed on research path; server-side logs exist; structured audit, redaction and retention controls not evidenced. | Define structured logging, redaction, access controls, retention and security audit events. |
| CL-P0-R13 | High | Preview deployments share database environment-variable values with Production | Vercel project metadata shows each integration-managed `DATABASE_URL`, `POSTGRES_URL` and `PRISMA_DATABASE_URL` record targets both Preview and Production; no separate Preview database value or custom environment is evidenced. | Before any Preview validation, provision/identify a separate non-production database and use separately scoped Preview values; verify no Production resource or credential is reachable. No resource/configuration change is authorised by this finding. |

## Priority order

1. CL-P0-R01 — identity and tenant isolation.
2. CL-P0-R02 — database/migration safety.
3. CL-P0-R03 and R04 — evidence and citation integrity.
4. CL-P0-R05 — upload and processing resilience.
5. CL-P0-R06 and R07 — AI safety and usage governance.
6. CL-P0-R08 and R09 — quality and operational assurance.
7. CL-P0-R13 — Preview/Production database environment isolation (must be resolved before any non-production validation).
8. CL-P0-R10 through R12 — dependency, secrets/provider governance and observability.

## Evidence discipline

- These are source-review findings, not confirmed live vulnerabilities.
- No penetration test, live endpoint test, dependency audit, build, lint, database connection or restore test has been performed.
- Unknown deployment-side controls must remain marked unknown.
- No application code, database, migration, environment or deployment changes were made.
- Each risk must be closed only with implementation evidence and a repeatable verification result.


## Operational evidence update — 2026-12-05

### CL-P0-R08 — build/test/CI assurance

The connected Vercel project is linked to the intended GitHub repository. However, recent planning-branch deployment records remain QUEUED and the latest queried deployment returned no build events. This is not evidence of a successful build or a failed build. A clean-checkout build/lint run and dependency advisory review remain outstanding.

### CL-P0-R09 — backup, restore, monitoring and incident readiness

The database provider is now identified as Prisma Postgres through a Vercel Marketplace integration. Its resource reports available/active and external resource ready. The Vercel metadata inspected does not establish backup schedule, retention, point-in-time recovery or restore-test history. Monitoring and alerting configuration also remain unverified. A limited one-hour error-cluster query returned no errors; a 30-minute production runtime-log query returned no records. Neither is sufficient evidence of monitoring coverage or recovery readiness.

### CL-P0-R11 — secret operations/provider data governance

Vercel environment-variable metadata was inspected without requesting decrypted values. The database integration reports a Free plan and region `iad1`; its returned included-storage figures conflict (500 MB versus 2 GB), so quota remains unverified. Provider data retention, residency terms, DPA and secret-rotation practice remain open.

### CL-P0-R12 — error/log redaction and auditability

Vercel runtime error and log queries were performed for bounded recent windows. The error query returned no clusters and the log query returned no records. This does not demonstrate log completeness, alerting, retention beyond the queried window, redaction, access controls or an application audit trail. These controls remain unverified.

No live security test, database connection, backup/restore operation, deployment action or production configuration change was performed.


### CL-P0-R08 — build/test/CI assurance: production build evidence added

A READY production deployment from `main` was confirmed to have completed the Vercel build: `npm run build` (`prisma generate && next build`), Prisma Client generation, Next.js compilation, TypeScript and static-page generation all succeeded, followed by Vercel's “Build Completed” and “Deployment completed” events. The log also reported an unknown npm `cache-dir` configuration and five package install scripts not covered by `allowScripts`.

This narrows the risk: a production build is evidenced for the recorded main-branch commit. Separate lint, test execution, dependency vulnerability review and clean-checkout build verification remain outstanding. The planning-branch QUEUED deployments are not covered by this production result.


### CL-P0-R09 — recovery limitation confirmed at plan level

The connected Prisma Postgres installation is on the Free plan. Current official Prisma documentation states that Free has no automated database backups and no point-in-time recovery. Daily snapshots begin on Starter; PITR is available on Pro, Business and Enterprise. Manual `pg_dump` is documented, but no configured schedule, retained export or successful restore test has been evidenced.

This upgrades the finding from wholly unknown provider capability to a confirmed plan-level limitation. The presence of a manual backup outside the provider remains unknown. Do not run a dump, alter the plan or modify the database as part of discovery.

Sources:
- https://www.prisma.io/docs/postgres/database/backups
- https://www.prisma.io/docs/postgres/database/point-in-time-recovery

### CL-P0-R08 — planning-branch deployment queue

At least 27 preview deployment records for the planning branch were in QUEUED state; a team-wide query returned zero BUILDING deployments at the same inspection point. These were triggered by successive documentation commits. Vercel documentation states that Hobby teams have one concurrent build slot and same-branch queues normally skip older commits in favour of the latest. The observed state does not prove the exact cause; effective project queue configuration or Vercel-side diagnostics are still needed. No project/deployment setting was changed.

Source: https://vercel.com/docs/builds/build-queues

### CL-P0-R11 — provider plan metadata discrepancy

Both integration plan fields identify the Free plan, but the included-storage figures conflict: 500 MB in `vendorBillingPlan` and 2 GB in `billingPlan`. Confirm the effective quota with Prisma. This discrepancy does not change the verified absence of Free-plan automated backups and PITR.


### CL-P0-R08 — Vercel queue configuration narrowed

Vercel project-list filters show ContractLens matches the `SKIP_NAMESPACE_QUEUE` filter (which includes projects without explicit configuration), does not match `WAIT_FOR_NAMESPACE_QUEUE`, and does not match `elasticConcurrencyEnabled=1`. A team-wide deployment query returned zero BUILDING deployments while planning-branch previews remained QUEUED. The team is Hobby; Vercel documents one concurrent build slot for Hobby accounts.

The root cause is still unresolved. The available filter results do not prove an explicit queue setting and do not explain why queued work is not draining. No deployment or project setting was changed.


### CL-P0-R09 / CL-P0-R12 — Vercel observability evidence update

- A project-scoped Vercel drain query returned no configured drains for ContractLens.
- The team Observability Plus configuration endpoint returned `404 not_found` with the message that Observability Plus is not enabled.
- This confirms that no Vercel drain and no Observability Plus configuration were evidenced through the queried endpoints. It does not rule out a separate third-party monitoring service or establish the default Vercel log-retention period, alerting coverage or incident-response readiness.
- Keep monitoring/retention and recovery readiness open. No monitoring configuration was created or changed.
- Recheck on 2026-12-05: project-scoped drain list again returned empty. The connected Prisma Postgres store metadata confirms the Free plan and active/ready resource; current official Prisma documentation confirms Free has no automated backups or PITR. No manual export or restore test is evidenced. A 48-record preview query returned 37 QUEUED, 2 READY and 9 CANCELED; latest two queued deployments had no build events, and zero deployments were BUILDING at inspection time. Five production deployments returned READY. Queue cause remains unresolved; Hobby permits one concurrent build, but current observations do not prove slot saturation.


### CL-P0-R10 — lockfile inventory and advisory triage

- `main` package-lock.json is lockfileVersion 3 with 782 resolved packages (415 production, 367 development).
- Lockfile metadata marks eslint@9.39.5, node-domexception@1.0.0 and prebuild-install@7.1.3 deprecated. ESLint's official policy marks v9 EOL from 2026-08-06; treat as unsupported maintenance posture, not an automatic vulnerability finding.
- Direct Next.js version is 16.3.6. GHSA-f3mh-rxg3-f5g2 affects Next.js 16.0.0 through 16.4.4 and is patched in 16.4.5, but its impact requires Edge-runtime routes setting cookies via NextResponse. The inspected source route list does not confirm that precondition. Track as conditional exposure pending complete route/config review.
- GHSA-vcvr-r3jv-pc5j is patched in 16.3.6, so the pinned version is not in that advisory's affected range.
- A complete npm audit/OSV/Dependabot scan was not executed. Direct and transitive vulnerability counts remain unknown; do not represent this review as a clean bill of health.
- No dependencies, manifest, lockfile, build or deployment were changed.


### CL-P0-R08 — GitHub Actions, tests and branch governance

- Complete recursive tree for main commit `9d1e4a5ff300920fcd28cf28b838cab795c88c8f` contains 78 entries (`truncated=false`) and no `.github/` directory, Actions workflow, test/spec/e2e directory or common test-runner config/test file.
- GitHub Actions workflow-runs API returned zero runs at inspection time.
- GitHub reports `main` as unprotected, with required status checks disabled and no required contexts/checks.
- These findings establish absence of repository-visible Actions/test assets at that commit and lack of GitHub branch protection. They do not exclude external CI or test assets outside this repository.
- Dependabot and code-scanning alert endpoints could not be accessed through the connected GitHub API surface; advisory alert inventory remains unknown.
- No test/CI workflow was created, no branch protection was changed, and no build/test was run.



### CL-P0-R08 — deployment rate-limit and external deployment-check evidence (2026-12-05)

- GitHub commit-status API for planning-branch head `1d730c179b44863668c83501d4b2ea630d362b24` returns two Vercel contexts failed with `Deployment rate limited — retry in 24 hours.` The same error appears on several consecutive documentation commits.
- Team-wide deployment query found zero BUILDING and zero INITIALIZING deployments at the same inspection point, so an active deployment occupying the Hobby build slot is not evidenced.
- Team-wide records show 48 deployment records in the last hour and 59 in the last 24 hours. Vercel's official limits page lists Hobby at 32 builds/hour and 100 deployments/day. The observed hourly record volume exceeds the published build allowance, making that limit the leading explanation; visible deployment records are not the authoritative quota counter, and the 24-hour retry text does not align cleanly with the documented one-hour window. Exact quota/reset must be verified with Vercel.
- The last visible Vercel deployment record corresponds to commit `66a5722c89b347c44033df1b14b2fa4d16541b2f`; later commits are rejected by rate limit and have no Vercel deployment records.
- GitHub also reports Cloudflare Pages and Cloudflare Workers check-run failures. These external deployment integrations are not an application test suite; their ownership/configuration needs separate review.
- No queue controls, plan, project settings, Git integration, source, environment or production resource was changed.

### CL-P0-R08 — Vercel rate-limit interpretation correction (2026-12-05)

The earlier inference that 48 deployment records in one hour proved exhaustion of the 32-build/hour Hobby limit is withdrawn. The records contain queued, ready and canceled deployments and are not a verified build-event counter. Official Vercel limits distinguish 32 builds per 3,600 seconds from 100 deployments per 86,400 seconds. The 59 visible deployment records in 24 hours are below 100, but visible deployment records are not the authoritative rate-limit counter and may not include every request/attempt counted. The exact GitHub status is `Deployment rate limited — retry in 24 hours.`; this is consistent with a daily-window restriction but does not prove the quota category. The authoritative limit, scope, counted events and reset time remain unknown pending Vercel support/account-owner confirmation. No further deployment attempt or configuration change was made.


### CL-P0-R09 / CL-P0-R12 — monitoring and log-retention evidence update (2026-12-05)

- Project-scoped Vercel log-drain listing returned an empty list.
- Vercel Observability Plus configuration lookup returned `404 not_found`: Observability Plus is not enabled for the selected team.
- Vercel project and team integration-configuration listings returned empty arrays. These do not exclude independently configured services outside Vercel.
- Official Vercel documentation states Hobby runtime logs are retained for one hour; the Hobby plan page lists up to 4,000 rows. This is insufficient as a durable incident archive or security audit history.
- A fresh 30-minute production runtime-log query returned no entries. This is only a bounded query result and does not prove no traffic or functioning alert coverage.
- A 24-hour production error-cluster query returned one warning group (11 occurrences, 3 users, route `/api/documents`) about pg-connection-string SSL-mode alias semantics. It is a compatibility warning, not a confirmed application failure. Review only in a later approved dependency/connection-configuration task.
- The complete 78-entry Git tree has no path matching monitoring, observability, alerting, backup, restore, snapshot, cron or workflow. The package manifest contains no direct third-party monitoring SDK dependency. This does not exclude external monitoring configured outside Vercel or generic application logging.
- Independent monitoring, alert delivery, external log retention, operational runbooks and durable application audit events remain UNKNOWN.

**Disposition:** CL-P0-R09 and CL-P0-R12 remain OPEN. Vercel's one-hour log retention and absence of a configured Vercel drain are confirmed; external monitoring and alerting must not be classified as absent until account-owner evidence is obtained. No monitor, drain, integration, source, project setting, environment value or database resource was changed.


### CL-P0-R09 — Prisma Postgres backup and restore evidence recheck (2026-12-05)

- Current Vercel-connected Prisma Postgres store metadata confirms an active/available resource on the Free plan, associated with ContractLens. No decrypted credential values were requested or accessed.
- Current official Prisma documentation confirms Free has no automated backups and no PITR. Prisma documents manual `pg_dump` as an available export method.
- The complete 78-entry repository tree contains no backup/export/restore/snapshot script or scheduled workflow.
- The Vercel store metadata surface does not expose Prisma backup inventory or restore-test history. No manual export file, external backup destination, retention/encryption/access-control policy or successful restore exercise has been evidenced.
- A database dump would not, by itself, protect separately stored document-file bytes; storage topology and file recovery must be established before declaring a complete recovery plan.
- No database connection, query, dump, restore, credential read, plan change or production resource mutation was performed.

**Disposition:** provider-managed backup/PITR absence on Free is confirmed; manual backup and end-to-end restore readiness remain UNKNOWN. CL-P0-R09 stays OPEN pending owner evidence and a controlled, separately authorised restore exercise.


### CL-P0-R10 — targeted locked dependency advisory review (2026-12-05)

- Exact lockfile versions confirmed: `next@16.3.6`, optional `sharp@0.35.4`, `prisma@7.10.0`, `@prisma/config@7.10.0`, `deepmerge-ts@7.1.5`, `mysql2@3.15.3`, and `@prisma/client@7.10.0`.
- Next.js `GHSA-2464-fhr4-w9xw` is Critical and affects 16.0.0 through 16.4.0 on glibc-based Linux when Image Optimization processes SVG files. Patched Next.js release: 16.4.1; advisory workaround: sharp >=0.35.5. ContractLens lockfile has 16.3.6 and 0.35.4. The Vercel runtime libc and endpoint reachability/acceptance preconditions remain UNKNOWN. Treat as a potentially critical exposure, not confirmed exploitability.
- Next.js `GHSA-673q-mjm6-r5xr` requires App Router Cache Components with a `use cache` function returning multiple typed arrays. No `use cache` directive was found in inspected application files.
- Next.js `GHSA-p3m5-59mp-jv5r` requires an App Router Server Action. No `use server` directive or Server Action pattern was found in inspected application files.
- Next.js `GHSA-cjq9-62q9-8jv4` is conditional on attacker-controlled allow-listed remote URLs; no explicit `images.remotePatterns` configuration was found.
- `deepmerge-ts@7.1.5` is below GHSA-ggr8-5vv4-36mx's fixed 8.0.0 and is transitive through `@prisma/config@7.10.0` in the Prisma CLI dependency path. Its crafted recursive-object precondition was not established in application code.
- `mysql2@3.15.3` is below GHSA-3f6p-5ww8-9rcr's fixed 3.22.0 and GHSA-rgwj-5xj2-c3m3's fixed 3.23.1. It is transitive through `prisma@7.10.0`, a root development dependency. The application is configured for PostgreSQL; the MySQL-specific server/compression conditions were not established.
- `next.config.ts` and inspected application pages/routes contain no `use cache`, `use server`, Server Action patterns, `ImageResponse`, `next/image` imports or explicit `images.remotePatterns` configuration. This source check does not prove that the built-in image optimizer is unreachable.
- Public sources: https://github.com/vercel/next.js/security/advisories/GHSA-2464-fhr4-w9xw ; https://github.com/vercel/next.js/security/advisories/GHSA-673q-mjm6-r5xr ; https://github.com/vercel/next.js/security/advisories/GHSA-p3m5-59mp-jv5r ; https://github.com/advisories/GHSA-ggr8-5vv4-36mx ; https://github.com/advisories/GHSA-3f6p-5ww8-9rcr ; https://github.com/advisories/GHSA-rgwj-5xj2-c3m3 .
- This was a focused public-advisory spot-check, not a full npm audit, OSV scan, SBOM scan, Dependabot inventory or runtime reachability test. No dependency, lockfile, source, build or deployment was changed.

**Disposition:** raise CL-P0-R10 from Medium to High for triage priority. Verify image-optimizer conditions promptly, then obtain a complete non-mutating dependency scan and approve any package update separately. Do not update dependencies during P0 discovery.


### CL-P0-R10 — scan execution limits and Next.js advisory reassessment (2026-12-05)

- Official OSV-Scanner supports `package-lock.json` scanning, but no trusted isolated checkout/command runner is available in the connected session. No OSV scan or npm audit was run.
- GitHub dependency-graph/SBOM and security-alert endpoint paths were rejected by the connected GitHub API surface. Alert counts and vulnerability-alerts-enabled state remain UNKNOWN.
- Vercel Security Review listing for the ContractLens project/main branch returned 404; no findings inventory was returned.
- The lockfile's `next@16.3.6` and optional `sharp@0.35.4` overlap GHSA-2464-fhr4-w9xw. However, Vercel documents a managed image-optimization pipeline for Next.js deployments and published a platform-wide mitigation for the upstream libheif issue. Inspected application source has no `next/image` import. This reduces evidence of direct project-level exposure; deployment-specific mitigation coverage is still unconfirmed.
- Later GHSA-7qx7-33qx-rqx2 is described as a self-hosted deployment issue. ContractLens production deployment metadata identifies Vercel-managed LAMBDAS, not a self-hosted Next.js server. Do not classify it as applicable without further evidence.
- `dangerouslyAllowSVG` defaults to false in Next.js, but that setting alone is not a substitute for platform/runtime verification.
- `deepmerge-ts@7.1.5` and `mysql2@3.15.3` remain conditional transitive advisories in the Prisma CLI dependency path.
- No full scan, package install, dependency update, source change, build, deployment or security test was performed.

**Disposition:** CL-P0-R10 is Medium pending a full scan. This is not a clean bill of health: vulnerability posture and GitHub/Vercel alert inventory remain UNKNOWN. The previous stronger implication of a likely critical production exposure is withdrawn; version overlap is real but exploitability is not established.


### CL-P0-R10 — execution hand-off

Full OSV/npm audit evidence requires a trusted local scan of the private lockfile. The connected interfaces cannot run these tools or retrieve the repository's Dependabot alert inventory. The documented next step is a non-mutating OSV Scanner lockfile scan plus `npm audit --package-lock-only --json` from the user's local checkout. No dependency install or fix operation is authorised.


### CL-P0-R10 — local working-tree npm audit evidence (2026-12-06)

**Evidence source:** user-executed `npm audit --package-lock-only --json` in `D:\\2026 projects\\ContractLens-Current`, Node 22.17.0 / npm 10.9.2. Report path: `%TEMP%\\contractlens-npm-audit.json`.

- Audit summary: 2 Critical, 9 High, 8 Moderate; 19 total. npm exit code 1 reflects reported vulnerabilities.
- The local audit's `prisma` aggregate is High, marked direct, with `via` entries `@prisma/config` and `mysql2`; remediation is reported available.
- `npm explain deepmerge-ts` confirms `deepmerge-ts@7.1.5` under `@prisma/config@7.10.0`, beneath the Prisma CLI development dependency path.
- `npm explain mysql2` confirms `mysql2@3.15.3` beneath `prisma@7.10.0`, which is a root development dependency. The application datasource/runtime adapter is PostgreSQL; MySQL-specific advisory preconditions have not been established.
- Local Next.js feature search found no Cache Components, Draft Mode, `next/image`, or `ImageResponse` patterns. The local Next.js config has no explicit image settings. This narrows some advisory preconditions but does not prove optimizer endpoint unreachability or platform mitigation.

**Critical scope limitation:** this npm audit covers the modified local working-tree `package-lock.json`, not a verified copy of the authoritative GitHub `main` lockfile. The local checkout has modified `package.json`, `package-lock.json`, `next.config.ts`, `.gitignore` and generated Prisma files; local manifest differences include removal of SQLite-related dependencies present in committed `main`. The exact lockfile diff/hash remains unverified. Do not attribute the local 19-finding count to committed `main` or production.

**Disposition:** CL-P0-R10 remains OPEN. Preserve the current authoritative risk rating as provisional pending exact lockfile reconciliation and an audit of committed `main`. The local results justify prompt triage but do not establish 19 vulnerabilities in production. No package installation/update, source change, build, deployment or production operation was performed.

**Next evidence:** compare the local lockfile to the exact GitHub `main` lockfile without modifying the local checkout; scan the authoritative lockfile; obtain OSV and GitHub Dependabot/code-scanning evidence. Do not run `npm audit fix` or upgrade packages during P0 discovery.


### CL-P0-R10 — authoritative dependency-file comparison (2026-12-06)

The local checkout's dependency files do not match authoritative GitHub `main` commit `9d1e4a5ff300920fcd28cf28b838cab795c88c8f`:

- Local and reference `package.json` SHA-256 values differ: `E369747D14389C94B7991B5C9FB4894FDFDA0B888E9591EAF5BBD9BF3B7EC393` versus `3C749DEFD9E4F38347A91C689298AD532416210B7BAD2B802A0DE76F0BF00A70`.
- Local and reference `package-lock.json` SHA-256 values differ: `3CDBFEAA48CD6C118AB311F21DECE996DBCCBA6E3C64A7CEFE65953040843F0D` versus `9F4674C4D83FE43611AC6E851F193366DFED527764FAFB4D5A83915A0FC5D0FD`.
- The lockfile diff summary is 9 insertions and 410 deletions; manifest diff summary is 3 deletions.

Therefore, the previously reported 19 local npm findings (2 Critical, 9 High, 8 Moderate) are not a valid vulnerability count for committed `main` or production. User-supplied advisory detail for Next.js, Prisma/MySQL2, sharp and minimatch must be treated as local lockfile evidence until the authoritative lockfile is audited.

**Disposition:** CL-P0-R10 remains OPEN; authoritative main dependency posture is still unknown. Next action is a non-mutating `npm audit --package-lock-only --json` run from the temporary directory containing the exact main-commit manifest and lockfile. No package changes or modifications to the local checkout are authorised by this finding.


### CL-P0-R10 — authoritative main lockfile npm audit (2026-12-06)

**Evidence:** user ran `npm audit --package-lock-only --json` in the temporary reference directory containing the exact `package.json` and `package-lock.json` downloaded from authoritative GitHub `main` commit `9d1e4a5ff300920fcd28cf28b838cab795c88c8f`. Report: `%TEMP%\\contractlens-main-npm-audit.json`. npm exit code 1 reflects reported findings.

**Summary:** 2 Critical, 9 High, 8 Moderate (19 total).

**Package inventory:** Critical — `next`, `cross-spawn`; High — `@prisma/config`, `deepmerge-ts`, `effect`, `mysql2`, `prisma` aggregate, `sharp`, `source-map-js`, `ws`, `zod`; Moderate — `fast-uri`, five `@typescript-eslint/*` packages, `minimatch`, `typescript-eslint`.

npm reports fixes available for all listed packages; it displays `next@16.5.0` as the suggested Next.js fix. Do not treat this as approval to upgrade or as proof that a single update resolves every issue safely.

**Aggregation note:** the direct High `prisma` row is an aggregate of its dependency tree. Its `@prisma/config`, `deepmerge-ts` and `mysql2` child findings must not be double-counted as independent Prisma vulnerabilities. MySQL2's presence in the Prisma CLI dependency tree does not establish use by the PostgreSQL application runtime.

**Risk interpretation:** affected-version overlap is confirmed in the authoritative lockfile. Exploitability and deployed applicability are not yet established. The direct Critical Next.js finding is the first priority for detailed advisory precondition analysis; `cross-spawn` Critical also requires path/usage classification. Negative source searches for Next.js cache/image features are useful but insufficient alone to establish non-applicability.

**Disposition:** CL-P0-R10 remains OPEN pending full advisory metadata extraction, runtime versus development/build dependency classification, code/deployment precondition review, OSV cross-check and GitHub security-alert inventory. No dependency changes, source changes, build, deployment or production operation performed.


#### Additional advisory detail — Prisma dependency tree (2026-12-06)

- `deepmerge-ts`: GHSA-ggr8-5vv4-36mx, High, recursive merge stack exhaustion, affected <8.0.0; npm lists `@prisma/config` as an effect.
- `effect`: GHSA-7589-6fvf-x4pw, High, ReDoS in `Schema.TemplateLiteral` compiled regex, affected <=3.22.0; npm lists `@prisma/config` as an effect.
- `mysql2`: GHSA-3f6p-5ww8-9rcr, High, authentication downgrade/plaintext credential exposure, affected <3.22.0; GHSA-rgwj-5xj2-c3m3, Moderate, compressed-protocol decompression-bomb DoS, affected <=3.23.0. npm lists `prisma` as an effect.
- The direct High `prisma` entry has no standalone advisory in `via`; it aggregates `@prisma/config` and `mysql2` findings.

The recorded dependency explanation places Prisma as a root devDependency and MySQL2 beneath Prisma. Treat these as Prisma CLI/configuration dependency findings pending confirmation of how CI/build environments install and execute them; they are not evidence of MySQL application-runtime use. The two Critical findings (`next`, `cross-spawn`) remain to be fully extracted and triaged.


## CL-P0-R10 consolidated dependency-risk update — 2026-12-06

The consolidated dependency assessment is maintained in [DEPENDENCY_RISK_RECORD.md](DEPENDENCY_RISK_RECORD.md). The risk priority is **High for remediation planning**, while exposure closure remains **Open**. This reflects confirmed vulnerable-version overlap and Critical/High advisory records, not a conclusion that every finding is remotely exploitable.

The scanner summaries reconcile as 19 npm package-level rows versus 33 OSV package/advisory records across 11 affected package identities. The 31 shared GHSA identities, two OSV-only cross-spawn advisories and zero npm-only advisories are recorded. npm aggregate/parent rows are not counted as separate vulnerabilities. The Next.js/sharp SVG decoder matches are grouped under the shared CVE-2026-96889 root-cause cluster while retaining both advisory/package records.

The raw npm and OSV JSON/SARIF exports were not retained in accessible evidence. The full 16-record Next.js advisory roster was recovered from an archived npm audit terminal table, and the 31 npm / 33 OSV / 31 intersection / 2 OSV-only / 0 npm-only set arithmetic was reconstructed from that table plus the D5–D7 advisory records. This is not a fresh byte-for-byte raw-report comparison. Recover the machine-readable exports or rerun scans against an isolated copy of the exact authoritative-main manifest and lockfile before closing R10. GitHub alert inventory and Vercel project-specific mitigation evidence also remain UNKNOWN.

No dependencies, source, manifests, lockfiles, deployment settings, account settings, database or production resources were changed.


### CL-P0-R10 D9 evidence refinement — 2026-12-06

The full 16-ID Next.js advisory roster has been recovered from an archived npm audit terminal transcript in the user's Library. The 31-ID npm set and 33-ID OSV set have been reconstructed from that transcript and the D5–D7 package reviews; the recorded set arithmetic remains 31 shared, two OSV-only cross-spawn advisories and zero npm-only advisories.

The original npm JSON and OSV JSON/SARIF files remain unavailable, so this is a terminal-evidence reconstruction, not a raw machine-readable scanner reconciliation. Keep R10 OPEN pending original exports or a new scan against an isolated temporary copy of the exact authoritative-main dependency files. The user's modified local checkout must not be used.

### CL-P0-R10-D9B — raw scanner inventory reconciliation (2026-12-06)

The user supplied the original npm audit JSON, OSV Scanner JSON, OSV Scanner SARIF and scan summary for the authoritative-main dependency baseline. Exact extraction from the raw artifacts confirms **33 unique GHSA IDs in each scanner output**, with **33 shared, zero npm-only and zero OSV-only**. The 19 npm top-level vulnerability rows (2 Critical, 9 High, 8 Moderate) are aggregate package-level summary rows; individual advisory severities across the 33 findings are 3 Critical, 11 High, 16 Moderate and 3 Low.

The summary's apparent 34th OSV identifier, `GHSA-3xgq-45jj-v275`, was extracted from descriptive historical text inside another advisory and is not a separate OSV vulnerability ID or SARIF finding. The previous reconstructed 31 shared / 2 OSV-only / 0 npm-only result is superseded.

The 33 advisory/package records across 11 affected package identities, severity, dependency group, deduplication and exposure assessment are consolidated in `DEPENDENCY_RISK_RECORD.md`, Section 10. The Next.js/sharp librsvg advisories remain two package/advisory records grouped under one upstream root-cause cluster; the source metadata alias inconsistency is preserved.

**Disposition:** D9B COMPLETE. CL-P0-R10 remains **OPEN, High priority for remediation planning** because deployment-specific Next.js/sharp runtime and Vercel mitigation coverage, GitHub Dependabot/code-scanning alert inventory, and CI/build dependency installation/execution boundaries remain unresolved. No source, dependency, manifest, lockfile, deployment, environment, account setting or production resource was changed.

### CL-P0-R10-D10 — production deployment applicability evidence (2026-12-06)

Read-only Vercel inspection confirmed the current READY production deployment is tied to authoritative `main` commit `9d1e4a5ff300920fcd28cf28b838cab795c88c8f`, runs as `LAMBDAS` in `iad1`, and is built with Next.js `16.3.6`. The Vercel project Node setting is `24.x`. The deployed build log shows `npm install` followed by `prisma generate && next build`, confirming Prisma CLI execution in the build environment. The deployed `next.config.ts` has no image configuration; earlier source review found no `next/image` or direct `sharp` use.

This narrows ordinary application-triggered image-optimization evidence but does not prove the image optimizer route is unavailable or establish the actual Lambda's PIE status, libc, native librsvg version, or project-specific mitigation. Vercel's published platform-wide mitigation article concerns a distinct libheif/AVIF vulnerability and is not evidence that the librsvg/SVG issue CVE-2026-96889 is mitigated. The Security Review findings endpoint returned HTTP 404; findings inventory remains UNKNOWN.

**Disposition:** D10 PARTIALLY COMPLETE / BLOCKED on platform-runtime evidence. Keep CL-P0-R10 OPEN, High priority. Do not mark the Next.js/sharp exposure non-applicable or mitigated without authoritative runtime/platform confirmation. See `DEPENDENCY_RISK_RECORD.md`, Section 11. No deployment, dependency, source, project setting or production resource was changed.

### CL-P0-R10-D11 — build-time dependency execution boundary (2026-12-06)

The Vercel production build log confirms dependency installation and execution of `prisma generate && next build`; Prisma config is loaded and Prisma Client generation completes. The same log contains no ESLint/lint command. The authoritative lockfile places cross-spawn and fast-uri under Prisma/CLI-related ancestry, deepmerge-ts and effect under `@prisma/config`, mysql2 under Prisma, minimatch under TypeScript-ESLint, and zod under ESLint plugin ancestry. The build evidence confirms Prisma CLI/config execution, but does not establish each package's vulnerable API call path or attacker-controlled preconditions. ESLint execution was not shown. Production-tree findings remain as previously assessed: Next.js, optional sharp, source-map-js and ws.

**Disposition:** D11 COMPLETE for bounded build-execution classification. Keep all 33 advisory/package records open as dependency exposures until their specific applicability and mitigation are established; do not count transitive findings as confirmed production request vulnerabilities or dismiss build-time risks as harmless. CL-P0-R10 remains OPEN, High priority. See `DEPENDENCY_RISK_RECORD.md`, Section 12. No dependency, source, workflow, deployment or account setting was changed.

## AI usage and resilience evidence update — 2026-12-06

### CL-P0-R07 — AI cost and abuse controls

A supplied 28-day Gemini API dashboard snapshot for ContractLens reports Free tier, 15 requests, 9,842 input tokens, 4,595 output tokens and Gemini 3.5 Flash Lite in the model panels. The API Errors panel reports “No data available”; do not interpret this as zero errors. These aggregate totals evidence some direct API consumption but do not establish peak demand, quota headroom, cost, per-user usage, abuse controls or a customer-capacity ceiling.

Read-only inspection of 22 tracked TypeScript/JavaScript files and targeted Gemini route sections found no application token accounting (usageMetadata or equivalent), structured request-duration telemetry, per-feature cost records, or metrics/counters/histograms. The only Date.now() match in the scan is a 15-second duplicate-generation guard, not request timing. No application-level rate limits, per-user quotas, concurrency controls or spend budgets were established by this bounded inspection; previously recorded source-level gap remains open.

Fallback behaviour is inconsistent across workflows. Single-chat allows one attempt per model and immediately tries the next fallback for 429/500/502/503/504; multi-chat similarly tries fallbacks for those statuses; research uses a 20-second timeout race and fallback models, but cancellation of the underlying request is not evidenced; the inspected comparison call has no visible fallback/timeout wrapper. The configured source fallback gemini-2.5-flash is not reconciled with the dashboard model report Gemini 3.5 Flash Lite or the deployed Production model value.

**Disposition:** CL-P0-R07 remains OPEN / High. Usage volume is PARTIALLY evidenced; application-level metering, peak quota use, provider cost, identity-aware limits, concurrency and abuse controls remain unverified. Do not infer a sustainable customer ceiling from the low observed request count.

### CL-P0-R12 — error handling, stream outcomes and operational observability

The inspected source logs Gemini stream errors and route errors but does not emit structured per-request latency, token, retry, selected-model, outcome or cost measurements. The dashboard's “No data available” error series is not a zero-error finding.

A source-level stream-persistence inconsistency was identified. Single-chat proceeds to update the pre-created assistant message with accumulated content or an interruption marker after a stream exception unless the persisted user-stop flag is set. Multi-chat sets isStopped in its stream catch and returns before the normal assistant-message update, potentially leaving the pre-created assistant message empty. This is a code-path concern, not evidence of an observed production incident.

**Disposition:** CL-P0-R12 remains OPEN / Medium. Structured telemetry, log redaction/retention, alert coverage and consistent terminal-state persistence require separate design and verification. No source change or instrumentation was authorised or performed.

## Vercel runtime evidence follow-up — 2026-12-06

### CL-P0-R09 / CL-P0-R12 — runtime evidence

A connected read-only Production runtime-error query for the latest 24 hours returned one PostgreSQL SSL-mode alias warning group: 12 occurrences across 4 users on /api/documents, last seen 2026-12-05T22:37:13Z. The warning concerns current pg-connection-string alias handling and future major-version semantics. It is a compatibility warning, not a confirmed application failure; no connection-string value was read or changed.

Production and Preview runtime-log groupings over the latest 30 minutes returned no rows. This does not establish zero traffic, complete logging, or alert coverage. A separate request-count Observability query returned HTTP 400 with no metrics; the reason is unresolved. Preserve request volume, function latency, external API duration and concurrency as UNKNOWN.

**Disposition:** CL-P0-R09 and CL-P0-R12 remain OPEN. No plan upgrade, monitor, drain, source, environment, provider setting or deployment was changed.

## Vercel Observability entitlement confirmation — 2026-12-06

The initial connected query returned HTTP 400 due to malformed project scope. After correcting the scope to `{ type: "project", ownerId: teamId, projectIds: [projectId] }`, Vercel returned HTTP 402 `payment_required`, explicitly requiring Observability Plus for query execution on team `perdurabo`. Six requested Production metrics (request count, function invocation count by route, function duration p95, TTFB p95, external API count and external API duration p95) were rejected; no values were returned. The entitlement requirement is confirmed; the earlier 400 was not the final blocker.

Do not upgrade the plan or change billing/settings, create monitors/drains, or add instrumentation under this evidence task. The standard-dashboard evidence route was subsequently attempted and closed by explicit user direction. Do not reopen dashboard navigation or pursue further exports under this task. Traffic and latency metrics remain UNKNOWN.

**Disposition:** CL-P0-R09 and CL-P0-R12 remain OPEN. This query restriction is an evidence-access limitation, not proof of absent traffic or absence of observability data.

## Seven-day Vercel runtime-warning scope follow-up — 2026-12-06

A fresh read-only seven-day query returned one PostgreSQL `pg-connection-string` SSL-mode compatibility warning group: 23 occurrences, 5 affected users, routes `/api/chat`, `/api/chat/multi` and `/api/documents`; first seen `2026-09-24T14:57:26Z`, last seen `2026-12-05T22:37:13Z`. This is a future major-version SSL-mode semantics warning, not confirmed request failure. Production and Preview 30-minute runtime-log queries returned no rows; neither result establishes zero traffic or complete logging coverage.

Do not change connection-string settings or inspect secrets under this evidence task. This finding adds affected-route scope but does not establish throughput, latency, concurrency or a capacity ceiling. Existing P0 risk dispositions remain open.

## Production Functions dashboard evidence — 2026-12-06

A user-provided Vercel Production → Functions screenshot (Last 12 hours) displays Compute Model Fluid; Active CPU P75 320 ms; average memory 242 MB / 2.05 GB; CPU Throttle P75 5.2%; and one matching route entry under the `/api/documents` filter. A separate 320 ms route-result value is visible, but its column heading is unclear in the text capture and must not be labelled as duration or TTFB. The copied layout also contains `Cold Start % 100%`, but the association of label and value is ambiguous; do not treat it as a verified cold-start rate.

Evidence is limited to this filtered route and 12-hour window. It does not establish project-wide traffic, peak concurrency, all-route latency, external API activity or a sustainable customer ceiling. No upgrade, setting, code or production change was made.

## `/api/documents` route-detail clarification — 2026-12-06

A clearer user-provided Vercel Production route-detail screenshot (Last 12 hours) resolves the 320 ms reading as Active CPU P75, not request duration or TTFB. The view displays average memory 242 MB / 2.05 GB, CPU Throttle P75 5.2%, Cold Start 100%, and a Time to First Byte P75 label without a visible numeric value. External APIs reports no data/results for this selected route/window; do not interpret that as proof of zero external API calls. Cold-start sample size and precise interpretation are not visible. An isolated `9m` string has no reliably associated label and is not classified.

Route-specific, short-window evidence only; no request volume, peak concurrency, overall latency distribution or sustainable ceiling can be inferred.

## Production CDN Requests dashboard evidence — 2026-12-06

A user-provided Production → CDN Requests screenshot for Last 12 hours displays `No data in this time range` in the chart area, while the Routes/Paths table lists `/favicon.ico` (`1`, `0%`), `/api/documents` (`1`, `0%`) and multiple Next.js static assets (`1`, `100%`). The table is page 1 of 2. The copied text does not preserve column headings, so the numeric columns are not classified and must not be interpreted as total requests, cache rates or bot percentages. Preserve the chart/table discrepancy.

CDN route rows do not establish Function invocations, application API request volume, peak concurrency, latency, external API activity or sustainable capacity. No plan/settings change was made.


## Vercel dashboard-navigation closure — 2026-12-06

The Vercel dashboard-navigation attempt is closed. Repeated attempts to return from the `/api/documents` route detail did not expose an unfiltered Functions overview; the user confirmed the view remained filtered and no clear control was visible. No further dashboard navigation or export pursuit is part of this evidence task.

Retain the `/api/documents` Production, Last 12 hours readings: Active CPU P75 320 ms; average memory 242 MB / 2.05 GB; CPU Throttle P75 5.2%; Cold Start 100% displayed; TTFB P75 has no visible numeric value; External APIs panel shows no results for this route/window. The 320 ms value is Active CPU P75, not request duration/TTFB. Cold-start sample size/interpretation is unknown. Empty External APIs results do not prove zero external API calls.

**Risk disposition unchanged:** CL-P0-R09 and CL-P0-R12 remain OPEN. Project-wide request volume, peak concurrency, overall latency/TTFB, `/api/chat` and `/api/chat/multi` route performance, external API activity and sustainable customer capacity remain UNKNOWN / UNVERIFIED. The navigation closure is not a finding of zero traffic or absence of risk. No source, instrumentation, plan, billing, deployment or production setting was changed.

## Capacity evidence synthesis — 2026-12-06

Capacity evidence remains incomplete across the provider, application and operating envelope. Gemini's supplied 28-day snapshot reports 15 API requests, 9,842 input tokens and 4,595 output tokens; API Errors displayed `No data available`, not a zero-error result. Application-side token and structured latency accounting were not evidenced in the inspected source. Peak quotas, deployed model, latency/error rates and cost remain unknown.

Prisma's supplied workspace view reports 382 operations for Dec 1–31, 0.00 GiB displayed storage, and zero displayed compute/bandwidth usage; project view reports 0.27 MiB egress. Query monitoring shows `Waiting for activity` with 0 ms/0.00 ms dashboard values, which do not prove zero latency or load. The displayed operation allowance conflicts between Prisma Console (200,000) and Vercel Marketplace (100,000). No query percentiles, connection saturation or peak concurrency are available.

Vercel evidence is limited to `/api/documents` Production, Last 12 hours: Active CPU P75 320 ms, average memory 242 MB / 2.05 GB, CPU Throttle P75 5.2%, Cold Start 100% displayed, TTFB P75 without a numeric value, and no External APIs results for that route/window. The cold-start sample size/meaning is unknown. The dashboard-navigation/export attempt is closed. Project-wide requests, Function invocations, concurrency, all-route latency and external API activity remain unknown.

**Risk implication:** the technical, operational and financial capacity ceilings cannot be calculated. CL-P0-R07 and CL-P0-R12 retain their existing OPEN dispositions; do not infer a sustainable customer ceiling or assign a numeric acquisition target from low observed usage. Representative segment workloads, verified provider limits/costs, service commitments, operational staffing and approved headroom remain prerequisites. No load test, instrumentation, paid upgrade, source or production change was authorised.

## Capacity workload-profile planning — 2026-12-06

A qualitative workload-profile framework has been recorded in `docs/product-vision/P0_CAPACITY_WORKLOAD_PROFILES.md` for small law firms, mid-sized organisations and large enterprises. Mid-sized and large enterprises remain the primary planning emphasis; small law firms remain secondary. The profiles are hypotheses, not measured customer workloads or approved numeric test inputs.

**Risk remains OPEN:** current Gemini, Prisma and route-limited Vercel observations do not establish representative peak demand, project-wide concurrency/latency, provider headroom, database saturation, document-processing throughput, operational support capacity or fully loaded economics. The closed Vercel dashboard-navigation/export attempt must not be reopened under this activity.

Synthetic numerical workload scenarios have now been generated and recorded in `docs/product-vision/P0_CAPACITY_WORKLOAD_PROFILES.md` and `docs/product-vision/P0_CAPACITY_WORKLOAD_SCENARIOS.json`. They are explicit modelling assumptions—not measured or customer-supplied evidence, market benchmarks, forecasts, approved service levels, load-test approval or capacity certification. The 2/5/3 mixed portfolio and summed concurrency are synthetic stress-model choices, not a sales mix or observed concurrency distribution. The risk remains OPEN: validate assumptions, run sensitivity analysis and obtain separate approval before any non-production load test or telemetry implementation. Provider/quota/plan changes, procurement and production actions remain unauthorised. Technical, operational and financial capacity ceilings and the numeric 12-month acquisition target remain NOT SET.


## Synthetic capacity sensitivity analysis — 2026-12-06

The first sensitivity analysis is recorded in `P0_CAPACITY_SENSITIVITY_ANALYSIS.md` and `.json`. The synthetic 2/5/3 portfolio places approximately 85–92% of technical workload totals and approximately 69% of onboarding/support volume on its three enterprise tenants. Low-to-peak source-payload assumptions vary 18.75×–32×; AI feature-operation assumptions vary 18×–25×. These ratios identify where validation effort should focus, but they are not observed customer demand, market share, provider headroom or production capacity.

**Risk disposition:** existing AI cost/abuse and observability risks remain OPEN. The sensitivity pass does not resolve CL-P0-R07 or CL-P0-R12. Actual AI model/provider quotas and costs, request/token burst rates, document processing throughput, database saturation, runtime latency/concurrency, storage/egress, audit load, support handling capacity and fully loaded unit economics remain unverified or unparameterised. Financial sensitivity is not monetised. Technical, operational and financial ceilings and the numeric 12-month acquisition target remain NOT SET.

Next planning activity is a telemetry and non-production validation design for separate review/approval. No instrumentation, load test, provider/quota/plan change, procurement, source, deployment or production action is authorised. The Vercel dashboard-navigation/export closure remains in force.


## Telemetry and non-production validation design — 2026-12-06

A design-only proposal is recorded in `P0_TELEMETRY_NONPRODUCTION_VALIDATION_DESIGN.md`. It specifies privacy-minimised operational events and metrics, bounded cardinality, provenance, sampling, retention/access controls, telemetry failure behaviour, current evidence gaps, isolated non-production safeguards, staged validation, test families and mandatory stop conditions. It does not establish that the required telemetry exists or that any test environment is ready.

**Risk disposition unchanged:** CL-P0-R07 (AI usage/cost/abuse controls), CL-P0-R05 (upload/processing resource controls), CL-P0-R09 (backup/recovery and operational readiness) and CL-P0-R12 (logging/redaction/observability) remain OPEN. No telemetry was implemented and no load test was run. Product-owner review is pending; instrumentation and execution require separate explicit approvals. The Vercel dashboard-navigation/export closure remains in force. Capacity ceilings and the numeric 12-month acquisition target remain NOT SET.


## Telemetry design approval and implementation proposal — 2026-12-06

The telemetry/non-production validation design has been approved as a design baseline. A staged source-specific implementation proposal is recorded in `P0_TELEMETRY_INSTRUMENTATION_IMPLEMENTATION_PROPOSAL.md`. This approval does not authorise instrumentation or testing. CL-P0-R05, CL-P0-R07 and CL-P0-R12 remain OPEN; existing unknowns around provider usage, document processing, runtime/database performance, privacy/retention and operational capacity remain. No code, dependency, schema, database, provider, environment, deployment or test changes were made. Separate stage-specific implementation and execution approvals remain mandatory.


## Telemetry implementation I0 preflight blocker — 2026-12-06

The design is approved and I0–I3 are authorised in scope, conditional on I0 exit checks. I0 is partially complete from read-only GitHub source/configuration inspection. It is blocked because the exact local Next.js 16.3.6 guide under `node_modules/next/dist/docs/` (required by root `AGENTS.md`), exact installed Node runtime and non-production isolation/provider-budget/operator evidence cannot be verified through GitHub-only access. Do not begin source changes until these checks are satisfied. This is a process/compatibility gate, not a confirmed application defect. No implementation, deployment or test execution occurred.


## Telemetry I0 preflight evidence update — 2026-12-06

The local Node.js runtime (`v22.17.0`) and installed Next.js package (`16.3.6`) are now user-verified and match the source lockfile. The matching installed Next.js instrumentation and Route Handler documentation required by root `AGENTS.md` has been inspected. Local runtime/documentation checks are therefore closed. I0 remains blocked pending proof of a dedicated isolated non-production environment and data boundary, provider/resource budget, named operator, and final implementation-specific compatibility/rollback record. I1–I3 remain unstarted. No code, dependency, configuration, database, test, environment or deployment changes were made. The multi-document stream's supplied early-close branch requires full lifecycle review before I2 to classify terminal outcomes accurately.


## Telemetry source lifecycle and rollback update — 2026-12-06

Read-only source review at commit `9d1e4a5ff300920fcd28cf28b838cab795c88c8f` identified route-specific terminal behaviour relevant to instrumentation: single-chat provider failures can be represented as stopped/interrupted; multi-chat provider failures return before assistant-message persistence; research abort and failed stream writes share a close flag and abort does not itself cancel an in-flight provider operation. Comparison is non-streaming and document ingestion has distinct synchronous processing stages. The implementation proposal records these observations and compatibility/rollback controls. They are not fixes; no application source or tests were changed.

Local runtime and version-matched documentation checks are complete. I0 remains blocked pending verified dedicated non-production isolation/data boundary, provider/resource budget and named operator. I1–I3 remain unstarted. No local checkout, source, dependency, configuration, database, environment or deployment changes occurred.


## CL-P0-R13 and telemetry I0 remote environment evidence — 2026-12-06

A read-only Vercel API inventory confirmed that READY Preview deployments exist for the planning branch and Production deployments exist for `main`. The project-level Node.js setting is `24.x`; the local runtime is `22.17.0`. Vercel documents 24.x as supported, but the exact Node patch running in a specific deployment remains unverified.

The Vercel environment-variable metadata shows one integration-managed record each for `DATABASE_URL`, `POSTGRES_URL` and `PRISMA_DATABASE_URL`, with each record targeting both Preview and Production. No separate Preview database value is evidenced. This creates a confirmed environment-isolation blocker for non-production validation: Preview requests may reach the Production database. Separate Preview and Production `GEMINI_API_KEY` records exist, but whether their secret values differ is UNKNOWN; values were not decrypted. `GEMINI_MODEL` is configured only for Production. The project has no custom environments.

The application uses the Google Gemini SDK directly, so a Vercel AI Gateway spend limit would not constrain its provider calls. No Google provider quota/spend cap or named operator/stop authority has been evidenced. CL-P0-R13 is therefore HIGH and OPEN; CL-P0-R07 and CL-P0-R09 remain OPEN. I0 remains BLOCKED until a separate non-production database and credentials, isolated provider credentials/project, explicit aggregate resource/provider caps and stop thresholds, and a named accountable operator are evidenced. No environment, database, provider, project setting, code or deployment was changed. Do not use the existing Preview environment for test traffic against its shared database configuration.


## Vercel team ownership clarification — 2026-12-06

A read-only Vercel team-membership query returned exactly one confirmed team member with the `OWNER` role. This establishes a project-team owner, but it does not establish a separately assigned telemetry-validation operator, monitoring coverage, provider-cost responsibility or explicit stop authority. The named operational operator requirement therefore remains **UNKNOWN / NOT SATISFIED** for I0. No member email, account identifier or secret was included in the planning record. No team membership or project settings were changed.

## I0 extended connected-account evidence — 2026-12-06

A further read-only Vercel API pass established:
- The planning branch has no branch-specific environment-variable overrides; it inherits ordinary Preview targets.
- Vercel AI Gateway returned no team, project, member or API-key budgets and no default-covered budgets. This is not a Gemini provider cap; the application uses the Google Gemini SDK directly.
- Project connector and project connector-connection inventories both returned empty lists. No Google Cloud/Gemini provider account connector is available in the connected tool set, so provider project identity, tier, live quotas, billing state, usage and provider spend controls cannot be inspected from the currently connected accounts.
- Separate Preview and Production GEMINI_API_KEY records remain present, but their underlying provider-project identity and credential distinctness are UNKNOWN. No secret was decrypted.
- The Prisma integration configuration reports a Free plan. Its billing snapshot, timestamped 2026-12-06T01:09:33Z, reports 14 operations for the December period and $0.00 charges. This does not reconcile the earlier user-supplied 382-operation observation; retain both as source/time-specific evidence rather than treating 14 as a corrected total.
- Prisma plan metadata conflicts on storage allowance (500 MB in vendor-plan metadata versus 2 GB in billing-plan metadata); the earlier 100,000-versus-200,000 monthly operation allowance discrepancy remains unresolved. These values are not safe test limits.

Google Gemini documentation states that rate limits are applied per project, not per API key, and vary by model and usage tier. Limits include requests per minute, input tokens per minute and requests per day. Separate API-key entries therefore do not establish isolated Preview quotas; a separately governed Google provider project is required for independent quota boundaries.

**I0 remains BLOCKED.** Preview and Production database-variable targets remain shared; provider-project separation and enforceable provider budget remain UNKNOWN; the Vercel AI Gateway budget inventory is empty but inapplicable to direct Gemini calls; and named operator/stop authority remains unverified. I1-I3 have not started. No secrets were decrypted, no source/configuration/database/deployment/test changes were made, and the modified local checkout remains untouched. Vercel dashboard-navigation/export remains closed.


## Gemini Preview/Production project identity confirmation — 2026-12-06

The user confirmed that the Preview and Production Gemini API keys both belong to the same Google Cloud project: project ID `gen-lang-client-0290302748`, project number `185366950024`. The supplied project ID and number identify the same project. This supersedes the earlier UNKNOWN project-identity status in the connected-account evidence section; it does not mean the key values were inspected or decrypted.

**Risk implication:** Preview and Production do not have independent Gemini project-level quota boundaries. Separate Vercel environment-variable records/API keys do not provide separate project quota pools. Treat the shared provider project as a confirmed I0 isolation gap. The same project may have aggregate provider quotas and billing shared across both environments. No provider settings, credentials, quotas or billing controls were changed.

**Disposition:** CL-P0-R07 remains OPEN / High. I0 remains BLOCKED. A separate provider project with independently governed credentials and verified quota/billing controls is required before any Preview telemetry validation or synthetic provider traffic. This does not replace the separate Preview database requirement, explicit resource caps/stop thresholds, or named operator requirement. No implementation or tests have started.
