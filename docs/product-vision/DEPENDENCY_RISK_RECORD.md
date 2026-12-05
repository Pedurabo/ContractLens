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

**Important evidence limitation:** the original npm JSON and OSV JSON/SARIF outputs were generated from the exact temporary copy of the authoritative-main manifest and lockfile, but the raw reports are not present in the repository or this session's accessible files. The tracker preserves their totals and package-level breakdown, and prior work preserves most advisory IDs and exposure reviews. Consequently, this record reconciles the recorded totals, overlap and package distribution, but does not claim a fresh byte-for-byte 33-ID set comparison. The original machine-readable JSON/SARIF reports were not retained. The complete 16-ID Next.js roster was subsequently recovered from an archived npm audit terminal table in the user's Library; it is reproduced in the D9 addendum below. This is terminal-table evidence, not recovery of the original raw exports.

## 2. Scanner scope and provenance

- npm audit command: `npm audit --package-lock-only --json`, Node.js 22.17.0 / npm 10.9.2. The command ran in a temporary directory containing the exact `package.json` and `package-lock.json` downloaded from the authoritative `main` commit above. npm exit code 1 reflects reported findings.
- OSV Scanner: version 2.7.1; scanned the authoritative lockfile. Recorded result: 33 package/advisory records, 11 affected package identities, 33 unique GHSA IDs.
- The earlier audit of the modified local working copy is excluded from this record. Its package files differed from authoritative `main` (lockfile diff 9 insertions / 410 deletions); its 19-row result is not used as authoritative evidence.
- GitHub Dependabot and code-scanning alert inventories remain unavailable/UNKNOWN. Dependabot alerts were shown DISABLED and code scanning NEEDS SETUP in the user-provided Security overview. This does not invalidate the independent npm/OSV scan.
- Vercel Security Review inventory remains UNKNOWN and blocked by the verified Hobby-plan entitlement. No finding count is inferred from the UI examples or connector access failures.

## 3. Consolidated package/advisory inventory

Counts below are OSV package/advisory records, not npm audit aggregate rows. The exact IDs are included where preserved or recovered from archived terminal evidence. The Next.js roster is now listed in the D9 addendum; raw machine-readable exports remain unavailable.

| Package | Locked version | OSV records | Dependency ancestry / environment | Exposure assessment |
|---|---:|---:|---|---|
| `next` | 16.3.6 | 16 | Direct production dependency; Vercel-managed deployment | Production framework exposure. Advisory preconditions vary by feature/runtime. Source review found no `next/image`, `ImageResponse`, `use cache`, `use server`, or explicit `images.remotePatterns` configuration in inspected application source. This does not prove built-in image optimizer endpoints are unreachable or all framework paths inapplicable. The 16 IDs are recovered from archived npm audit terminal output; per-ID applicability dispositions remain in the targeted Next.js review and raw OSV JSON is unavailable. |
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

**Record disposition:** consolidated package exposure assessment prepared; full Next.js roster recovered from archived terminal output, but raw npm/OSV machine-readable exports and independently reproducible OSV set comparison remain unavailable. CL-P0-R10 is not closed.


## 9. CL-P0-R10-D9 — archived advisory-roster recovery (2026-12-06)

### 9.1 Evidence recovered

A Library search located the archived terminal transcript `Pasted text(20261205-210804).txt`. Its npm audit-style package table contains the complete list of 16 advisory URLs associated with the `next` row. The same transcript includes package-level rows for minimatch, mysql2, sharp, source-map-js, ws and zod, and the subsequent `npm ls` / `npm explain` output for source-map-js.

The earlier D5–D7 records preserve the remaining package/advisory details. The combined reconstructed roster is therefore:

- **31 GHSA IDs** in the archived npm audit package table and previous package reviews.
- **2 additional OSV-only GHSA IDs** previously recorded for cross-spawn: GHSA-ghv9-86vm-4v8m and GHSA-m6qr-m48x-3xhh.
- **33 distinct GHSA IDs** in the recorded OSV inventory, with 31 intersecting the npm inventory.

This reconstruction is internally count-consistent (16 Next.js + 15 other npm IDs = 31; adding two OSV-only cross-spawn IDs = 33), and all IDs are unique. It is not a substitute for comparing the original raw JSON/SARIF exports.

### 9.2 Complete Next.js advisory roster recovered from archived npm audit terminal output

Locked `next@16.3.6`; the archived table displayed the affected range `16.0.0 - 16.4.4` and a suggested non-major fix version `16.5.0`. The suggested fix is recorded as scanner output only, not an approved update or compatibility recommendation.

1. GHSA-3w37-wq28-93x7
2. GHSA-4jqv-mc3x-m676
3. GHSA-39w2-rjm5-chcv
4. GHSA-f87g-xv8r-7p7x
5. GHSA-mcj8-r9mp-w47p
6. GHSA-cjq9-62q9-8jv4
7. GHSA-2464-fhr4-w9xw
8. GHSA-p3m5-59mp-jv5r
9. GHSA-h694-7cp9-m8p3
10. GHSA-673q-mjm6-r5xr
11. GHSA-mfr8-8qww-v76h
12. GHSA-vc7v-qv4w-wrv8
13. GHSA-7qx7-33qx-rqx2
14. GHSA-f3mh-rxg3-f5g2
15. GHSA-pc58-hwjq-p385
16. GHSA-rhh4-g77r-r9qj

### 9.3 Reconstructed npm/OSV set comparison

**npm set (31 IDs):**

```text
GHSA-3w37-wq28-93x7
GHSA-4jqv-mc3x-m676
GHSA-39w2-rjm5-chcv
GHSA-f87g-xv8r-7p7x
GHSA-mcj8-r9mp-w47p
GHSA-cjq9-62q9-8jv4
GHSA-2464-fhr4-w9xw
GHSA-p3m5-59mp-jv5r
GHSA-h694-7cp9-m8p3
GHSA-673q-mjm6-r5xr
GHSA-mfr8-8qww-v76h
GHSA-vc7v-qv4w-wrv8
GHSA-7qx7-33qx-rqx2
GHSA-f3mh-rxg3-f5g2
GHSA-pc58-hwjq-p385
GHSA-rhh4-g77r-r9qj
GHSA-w3gc-668g-rf8f
GHSA-333x-w4r6-6crp
GHSA-w74x-v6f9-j3xg
GHSA-wjr9-j795-jxcr
GHSA-xhq7-xmqj-769h
GHSA-g3hv-75wg-m249
GHSA-c859-jr93-m5j4
GHSA-3f6p-5ww8-9rcr
GHSA-rgwj-5xj2-c3m3
GHSA-ggr8-5vv4-36mx
GHSA-7589-6fvf-x4pw
GHSA-wq5f-xc86-pv6w
GHSA-68fv-2mgg-jv7q
GHSA-37g9-w4hg-h9qr
GHSA-mrhx-c7xc-m3w5
```

**OSV set (33 IDs):** the 31 IDs above plus:

```text
GHSA-ghv9-86vm-4v8m
GHSA-m6qr-m48x-3xhh
```

**Set arithmetic:** npm=31; OSV=33; intersection=31; OSV-only=2; npm-only=0; distinct union=33. These are reconstructed from the archived terminal table and the retained D5–D7 advisory records, not recomputed from the original JSON/SARIF files.

### 9.4 Remaining evidence limitation and D9 disposition

- The Library search did not recover the original npm audit JSON or OSV Scanner JSON/SARIF report files.
- The archived PowerShell transcript at `Pasted text(20261205-210054).txt` shows `Get-Command osv-scanner` returned no executable at that time. This establishes only that the scanner was not available on PATH in that captured session; it does not invalidate the previously recorded OSV Scanner 2.7.1 result from its separate run.
- No new audit was executed here. The user's local checkout is known to contain modified files, and the recorded local session had Git safe-directory/HEAD access errors. Do not rerun against or modify that working copy.
- The exact 16-ID Next.js roster is no longer missing, but raw report provenance and independently reproducible scanner-set verification remain open.

**D9 status:** PARTIALLY COMPLETE — full Next.js advisory roster recovered and 31/2/0 set arithmetic reconstructed; original machine-readable npm/OSV exports not recovered. CL-P0-R10 remains OPEN.

**Next authorised activity:** CL-P0-R10-D9B — obtain the original JSON/SARIF exports from the account owner, or perform a fresh read-only scan in a separate temporary directory populated only with the exact authoritative-main manifest and lockfile. Do not touch the modified local checkout or change dependencies.
