# ContractLens — Consolidated Dependency Risk Record

**Record:** CL-P0-R10  
**Review date:** 2026-12-06  
**Application source baseline:** `main` at `9d1e4a5ff300920fcd28cf28b838cab795c88c8f`  
**Dependency evidence:** authoritative `package.json` blob `91339394e6cdd7a420d423638c5efb83b2fce200`; authoritative `package-lock.json` blob `1d4743b5219e5f8facaeeac71249b583fb7e732a`  
**Status:** OPEN — scanner inventories reconciled at summary/package-count level; raw-report, exact Next.js advisory roster and deployment-reachability evidence remain incomplete.  
**Change boundary:** assessment only. No package, source, lockfile, environment, deployment, account setting or production resource was changed.

## 1. Executive determination

The authoritative-main dependency scan evidence records:

| Evidence set | Recorded result | Correct interpretation |
|---|---:|---|
| npm audit | 19 package-level records: 2 Critical, 9 High, 8 Moderate | Includes parent/aggregate dependency nodes; not 19 independent vulnerabilities |
| OSV Scanner 2.7.1 | 33 package/advisory records across 11 affected package identities | 33 unique GHSA advisory identities in the recorded scan |
| Cross-tool overlap | 31 advisory identities in both; 2 OSV-only; 0 npm-only | Compare unique GHSA IDs, not npm package-row totals |
| Underlying root causes | At least one confirmed shared root-cause cluster | Next.js and sharp both surface the same upstream librsvg/SVG decoder issue; retain both package/advisory matches but group them for root-cause prioritisation |

The 19 npm rows must not be added to the 33 OSV records. npm's `prisma`, `@prisma/config` and `typescript-eslint`/five `@typescript-eslint/*` rows include dependency-tree aggregation and inherited findings. The actual vulnerable package identities in the OSV summary are the 11 shown below.

**Important evidence limitation:** the original npm JSON and OSV JSON/SARIF outputs were generated from the exact temporary copy of the authoritative-main manifest and lockfile, but the raw reports are not present in the repository or this session's accessible files. The tracker preserves their totals and package-level breakdown, and prior work preserves most advisory IDs and exposure reviews. Consequently, this record reconciles the recorded totals, overlap and package distribution, but does not claim a fresh byte-for-byte 33-ID set comparison. The complete 16-ID Next.js roster in the OSV output was not retained. Preserve this gap rather than inventing missing IDs.

## 2. Scanner scope and provenance

- npm audit command: `npm audit --package-lock-only --json`, Node.js 22.17.0 / npm 10.9.2. The command ran in a temporary directory containing the exact `package.json` and `package-lock.json` downloaded from the authoritative `main` commit above. npm exit code 1 reflects reported findings.
- OSV Scanner: version 2.7.1; scanned the authoritative lockfile. Recorded result: 33 package/advisory records, 11 affected package identities, 33 unique GHSA IDs.
- The earlier audit of the modified local working copy is excluded from this record. Its package files differed from authoritative `main` (lockfile diff 9 insertions / 410 deletions); its 19-row result is not used as authoritative evidence.
- GitHub Dependabot and code-scanning alert inventories remain unavailable/UNKNOWN. Dependabot alerts were shown DISABLED and code scanning NEEDS SETUP in the user-provided Security overview. This does not invalidate the independent npm/OSV scan.
- Vercel Security Review inventory remains UNKNOWN and blocked by the verified Hobby-plan entitlement. No finding count is inferred from the UI examples or connector access failures.

## 3. Consolidated package/advisory inventory

Counts below are OSV package/advisory records, not npm audit aggregate rows. The exact IDs are included where preserved in the review record. Next.js is deliberately marked with an ID-roster gap.

| Package | Locked version | OSV records | Dependency ancestry / environment | Exposure assessment |
|---|---:|---:|---|---|
| `next` | 16.3.6 | 16 | Direct production dependency; Vercel-managed deployment | Production framework exposure. Advisory preconditions vary by feature/runtime. Source review found no `next/image`, `ImageResponse`, `use cache`, `use server`, or explicit `images.remotePatterns` configuration in inspected application source. This does not prove built-in image optimizer endpoints are unreachable or all framework paths inapplicable. Exact 16-ID roster and per-ID disposition require the original OSV JSON. |
| `cross-spawn` | 7.0.6 | 3 | Development/CLI paths through ESLint and Prisma tooling | No direct application import/call site or attacker-controlled execution path established. Two OSV-only records are GHSA-ghv9-86vm-4v8m (Critical) and GHSA-m6qr-m48x-3xhh (High); GHSA-w3gc-668g-rf8f is shared by npm and OSV. Affected-range overlap is confirmed; do not treat the CLI ancestry as a production request path. |
| `fast-uri` | 3.1.8 | 4 | Nested under AJV / Prisma development tooling | Development/CLI dependency path; no direct application use found. IDs: GHSA-333x-w4r6-6crp, GHSA-w74x-v6f9-j3xg, GHSA-wjr9-j795-jxcr, GHSA-xhq7-xmqj-769h. GHSA-hrr3-gc8f-f4qj is fixed in 3.1.8 and is not an affected-version overlap; do not add it to the four. |
| `minimatch` | 10.2.6 | 2 | ESLint / TypeScript-ESLint development tooling | No direct application call site found. IDs: GHSA-g3hv-75wg-m249 and GHSA-c859-jr93-m5j4. The separate locked `minimatch@3.1.5` is outside these affected ranges. |
| `mysql2` | 3.15.3 | 2 | Transitive under root development dependency `prisma@7.10.0` | PostgreSQL is the application datasource/runtime adapter; no app MySQL use established. IDs: GHSA-3f6p-5ww8-9rcr and GHSA-rgwj-5xj2-c3m3. Authentication-plugin downgrade and compressed-protocol preconditions were not established in ContractLens. |
| `deepmerge-ts` | 7.1.5 | 1 | `@prisma/config@7.10.0` under root development dependency `prisma@7.10.0` | No direct application import/use found. GHSA-ggr8-5vv4-36mx requires matching cyclic object graphs reaching the merge operation; no such app path established. |
| `effect` | 3.20.0 | 1 | `@prisma/config@7.10.0` under root development dependency `prisma@7.10.0` | No direct application import or `Schema.TemplateLiteral` use found. GHSA-7589-6fvf-x4pw requires a specific ambiguous template-literal schema decoding untrusted input; no ContractLens path established. Internal Prisma CLI use was not independently inspected. |
| `sharp` | 0.35.4 | 1 | Optional dependency of production `next@16.3.6`; platform-specific optional binaries are in the lockfile | Production-tree conditional exposure. GHSA-wq5f-xc86-pv6w concerns upstream librsvg and may permit RCE under specific glibc/Linux/runtime conditions. Exact deployed binary/libc and Vercel mitigation coverage remain UNKNOWN. No direct app `sharp` import found. |
| `source-map-js` | 1.2.1 | 1 | Nested under Next.js production dependency tree via PostCSS; also appears in dev tooling | GHSA-68fv-2mgg-jv7q. The observed path is framework CSS/source-map processing; no direct application parser or source-map upload endpoint found. Whether it is loaded in the deployed request runtime or exposed to untrusted indexed maps is UNKNOWN. |
| `ws` | 8.21.3 | 1 | Production dependency of `@google/genai@2.24.0` | GHSA-37g9-w4hg-h9qr. Inspected chat/research/compare routes use `generateContentStream` / `generateContent`; no `live.connect()`, direct `WebSocket` construction or app WebSocket server found. Malicious-peer precondition is not established. |
| `zod` | 4.6.5 | 1 | Development-only under `eslint-plugin-react-hooks` | GHSA-mrhx-c7xc-m3w5. No application runtime import/use established. |

**Count check:** 16 + 3 + 4 + 2 + 2 + 1 + 1 + 1 + 1 + 1 + 1 = **33 OSV package/advisory records across 11 package identities**.

## 4. Deduplication rules and shared root causes

1. **Never add npm's 19 rows to OSV's 33.** They are different output models. npm rows include aggregate parent nodes and inherited severity.
2. **Count GHSA once across scanners.** The 31 shared GHSA identities are one advisory each, not two. The two OSV-only cross-spawn advisories remain separate advisory records. No npm-only GHSA was recorded.
3. **Do not count aggregate parent nodes as vulnerabilities.** `prisma` aggregates `@prisma/config` and `mysql2`; `@prisma/config` exposes its vulnerable transitive children; `typescript-eslint` and the five `@typescript-eslint/*` rows reflect the development dependency chain around the actual affected package records. Preserve these ancestry relationships, but do not add them to the 11 affected package identities.
4. **Group the Next.js and sharp image-decoder advisories as one underlying root-cause cluster.** GHSA-2464-fhr4-w9xw (Next.js SVG Image Optimization API) and GHSA-wq5f-xc86-pv6w (sharp/librsvg) both relate to CVE-2026-96889 / the upstream librsvg SVG use-after-free. Keep both GHSA/package matches in the inventory because their affected components and remediation surfaces differ; count the upstream defect once when prioritising root causes.
5. **Do not merge distinct vulnerabilities merely because they share a package.** The two mysql2 advisories, two minimatch advisories, four fast-uri advisories and three cross-spawn advisories remain distinct GHSA records unless a source explicitly establishes a shared root cause.

## 5. Exposure and priority assessment

### Priority 1 — Next.js / sharp SVG image-decoder cluster

- This is the most consequential unresolved production-tree cluster because the Next.js advisory is Critical and the sharp/librsvg advisory describes conditional RCE.
- Application source searches found no explicit `next/image` usage or direct sharp import. That is not sufficient to rule out the framework's built-in image optimization route.
- Vercel-managed hosting and a published platform mitigation reduce the basis for asserting direct exposure, but project/deployment-specific coverage is not confirmed.
- **Disposition:** production-tree affected-version overlap CONFIRMED; runtime reachability and platform mitigation UNKNOWN; retain as OPEN and highest priority for owner/platform evidence. No exploitability conclusion.

### Priority 2 — Other production-tree packages

- `source-map-js`: production dependency ancestry confirmed; likely build/CSS processing, request-time reachability unproven.
- `ws`: production dependency ancestry confirmed; app-level WebSocket feature not found in inspected routes. No malicious-peer path established.
- **Disposition:** retain as OPEN dependency risks, with no demonstrated attacker-controlled request path.

### Priority 3 — Development and CLI toolchain

- `cross-spawn`, `fast-uri`, `minimatch`, `mysql2`, `deepmerge-ts`, `effect`, and `zod` are in development/CLI dependency ancestry in the authoritative lockfile.
- No direct application import/use was established for these packages. Their presence can still affect developer machines, CI runners, build steps or maintenance commands when those tools are installed/executed; the exact CI install/execution boundary remains incompletely evidenced.
- **Disposition:** confirmed dependency/tooling risks; no demonstrated production request exposure. Retain for a separately approved, compatibility-tested dependency-maintenance plan.

## 6. Overall risk rating and decision

**CL-P0-R10 priority: HIGH for remediation planning; OPEN for exposure closure.**

Reason: authoritative-main vulnerable-version overlaps are confirmed, the scanner set includes Critical and High advisories, and a production-tree SVG/image-decoder cluster has unresolved runtime/mitigation conditions. This rating does **not** mean all 33 advisory records are remotely exploitable or that 33 independent root causes exist.

No automatic update is approved by this record. npm's suggested fixes are not a compatibility assessment. Any package change requires a separate approval, dependency impact review, lockfile update, focused regression/build evidence and deployment verification.

## 7. Remaining evidence required to close CL-P0-R10

- Recover/attach the original authoritative-main npm audit JSON and OSV Scanner JSON/SARIF outputs. Recompute exact sets of 33 GHSA IDs and confirm 31 intersection / 2 OSV-only / 0 npm-only; record the full Next.js 16-ID roster and severity/fixed-version metadata.
- Obtain GitHub Dependabot inventory after the dependency graph/alerts configuration is made available by the repository owner; current alert inventory is UNKNOWN and Dependabot alerts were shown disabled.
- Obtain deployment-specific Vercel confirmation for the Next.js image-optimization/librsvg mitigation and runtime conditions. Vercel Security Review remains blocked/ineligible on the verified Hobby plan.
- Confirm which development dependencies are installed and executed in CI/build environments; Actions enablement and workflow inventory remain unresolved.
- Decide and approve a controlled dependency update plan. Do not run `npm audit fix`, update packages, alter manifests/lockfiles, or redeploy as part of this discovery record.

## 8. Source references

- GitHub Advisory Database: https://github.com/advisories
- OSV vulnerability database: https://osv.dev
- Next.js SVG image-optimization advisory: https://github.com/vercel/next.js/security/advisories/GHSA-2464-fhr4-w9xw
- sharp/librsvg advisory: https://github.com/advisories/GHSA-wq5f-xc86-pv6w
- source-map-js advisory: https://github.com/advisories/GHSA-68fv-2mgg-jv7q
- ws advisory: https://github.com/advisories/GHSA-37g9-w4hg-h9qr
- cross-spawn advisories: https://github.com/advisories/GHSA-ghv9-86vm-4v8m ; https://github.com/advisories/GHSA-m6qr-m48x-3xhh ; https://github.com/advisories/GHSA-w3gc-668g-rf8f
- fast-uri advisories: https://github.com/advisories/GHSA-333x-w4r6-6crp ; https://github.com/advisories/GHSA-w74x-v6f9-j3xg ; https://github.com/advisories/GHSA-wjr9-j795-jxcr ; https://github.com/advisories/GHSA-xhq7-xmqj-769h
- minimatch advisories: https://github.com/advisories/GHSA-g3hv-75wg-m249 ; https://github.com/advisories/GHSA-c859-jr93-m5j4
- mysql2 advisories: https://github.com/advisories/GHSA-3f6p-5ww8-9rcr ; https://github.com/advisories/GHSA-rgwj-5xj2-c3m3
- deepmerge-ts advisory: https://github.com/advisories/GHSA-ggr8-5vv4-36mx
- effect advisory: https://github.com/advisories/GHSA-7589-6fvf-x4pw
- zod advisory: https://github.com/advisories/GHSA-mrhx-c7xc-m3w5

---

**Record disposition:** consolidated package exposure assessment prepared; raw report and exact full Next.js advisory roster remain an explicit evidence gap. CL-P0-R10 is not closed.
