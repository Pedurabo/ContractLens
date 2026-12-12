# ContractLens — Consolidated Dependency Risk Record

**Record:** CL-P0-R10  
**Review date:** 2026-12-06  
**Application source baseline:** `main` at `9d1e4a5ff300920fcd28cf28b838cab795c88c8f`  
**Dependency evidence:** authoritative `package.json` blob `91339394e6cdd7a420d423638c5efb83b2fce200`; authoritative `package-lock.json` blob `1d4743b5219e5f8facaeeac71249b583fb7e732a`  
**Status:** OPEN — exact npm/OSV JSON/SARIF advisory inventories reconciled (33 unique GHSA IDs in each); production runtime/mitigation, CI execution and security-alert inventories remain unresolved.  
**Change boundary:** assessment only. No package, source, lockfile, environment, deployment, account setting or production resource was changed.

## 1. Executive determination

The authoritative-main dependency scan evidence records:

| Evidence set | Recorded result | Correct interpretation |
|---|---:|---|
| npm audit | 19 package-level records: 2 Critical, 9 High, 8 Moderate | Includes parent/aggregate dependency nodes; not 19 independent vulnerabilities |
| OSV Scanner 2.7.1 | 33 package/advisory records across 11 affected package identities | 33 unique GHSA advisory identities in the recorded scan |
| Cross-tool overlap | 33 advisory identities in both; 0 OSV-only; 0 npm-only | Exact unique GHSA sets were re-derived from the supplied raw npm JSON, OSV JSON and SARIF; see D9B addendum |
| Underlying root causes | At least one confirmed shared root-cause cluster | Next.js and sharp both surface the same upstream librsvg/SVG decoder issue; retain both package/advisory matches but group them for root-cause prioritisation |

The 19 npm rows must not be added to the 33 OSV records. npm's `prisma`, `@prisma/config` and `typescript-eslint`/five `@typescript-eslint/*` rows include dependency-tree aggregation and inherited findings. The actual vulnerable package identities in the OSV summary are the 11 shown below.

**Current evidence position:** the original `npm-audit.json`, `osv-results.json`, `osv-results.sarif` and scan summary have now been supplied and inspected. Their exact advisory sets are reconciled in Section 10: 33 unique GHSA IDs in npm, OSV JSON and OSV SARIF, with 33 shared, zero npm-only and zero OSV-only. The summary file's apparent 34th OSV ID (`GHSA-3xgq-45jj-v275`) was a false positive from a text-wide extractor: it appears only as a historical cross-reference inside the descriptive details for `GHSA-m6qr-m48x-3xhh`, not as an OSV vulnerability `id` or a SARIF finding. Earlier D8/D9 statements describing a 31/2/0 reconstructed comparison and unavailable raw exports are historical records superseded by the D9B evidence below. Deployment-specific reachability and mitigation evidence remains incomplete.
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
| `cross-spawn` | 7.0.6 | 3 | Development/CLI paths through ESLint and Prisma tooling | No direct application import/call site or attacker-controlled execution path established. All three records are shared by npm and OSV: GHSA-ghv9-86vm-4v8m (Critical), GHSA-m6qr-m48x-3xhh (High), and GHSA-w3gc-668g-rf8f (High). Affected-range overlap is confirmed; do not treat the CLI ancestry as a production request path. |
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
2. **Count GHSA once across scanners.** All 33 GHSA identities are present in both npm and OSV. Count each advisory once in the consolidated inventory; there are no scanner-only IDs. Do not infer independent root causes from the scanner overlap.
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

- Obtain deployment-specific Vercel confirmation for the Next.js image-optimization/librsvg mitigation and runtime conditions; exact scanner inventory reconciliation is complete in Section 10.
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

## 10. CL-P0-R10-D9B — raw scanner inventory reconciliation (2026-12-06)

### 10.1 Scan identity and input provenance

The supplied summary and raw reports identify the scan inputs as:

- Scan time: `2026-12-05T22:24:58.6961784Z`.
- Authoritative GitHub `main` commit: `9d1e4a5ff300920fcd28cf28b838cab795c88c8f`.
- `package.json` blob: `91339394e6cdd7a420d423638c5efb83b2fce200`.
- `package-lock.json` blob: `1d4743b5219e5f8facaeeac71249b583fb7e732a`.
- Node `v22.17.0`; npm `10.9.2`; registry `https://registry.npmjs.org/`.
- OSV Scanner `2.7.1`; osv-scalibr `0.5.3`; scanner commit `02f96a40691c2d155fdda799af436e111231e365`.
- npm audit, OSV JSON and OSV SARIF each returned exit code 1. In this scan context, that is consistent with findings being reported; it is not evidence that a scanner failed.

The reports are user-supplied raw artifacts. No scan was rerun and no local working copy was used or modified.

### 10.2 Exact scanner-set reconciliation

| Comparison | Unique GHSA IDs | Shared | First-only | Second-only |
|---|---:|---:|---:|---:|
| npm audit JSON vs OSV JSON | 33 vs 33 | 33 | 0 | 0 |
| npm audit JSON vs OSV SARIF | 33 vs 33 | 33 | 0 | 0 |
| OSV JSON vs OSV SARIF | 33 vs 33 | 33 | 0 | 0 |

All comparisons were performed case-insensitively after extracting actual advisory identifiers:

- npm JSON: advisory objects in each package's `via` array, using the GHSA identifier in the advisory URL; aggregate string entries such as `@prisma/config` and `mysql2` were not treated as advisories.
- OSV JSON: the top-level `id` field of each vulnerability object, not every GHSA-looking string in free-text descriptions or references.
- OSV SARIF: the 33 result records. SARIF `ruleId` is not always a GHSA; many entries use a CVE as the rule ID. The GHSA was extracted from the result message/alias text and compared with the OSV JSON IDs. The resulting set is exactly 33.

**False 34th ID in the summary:** `GHSA-3xgq-45jj-v275` is not an OSV JSON vulnerability ID and is not a SARIF finding. It occurs as a historical advisory cross-reference in the descriptive text for `GHSA-m6qr-m48x-3xhh`. The summary's 34 count and one-item OSV-only set therefore reflect text-wide identifier extraction, not the actual OSV finding inventory. Correct OSV count: 33.

### 10.3 Actual advisory inventory by affected package

Severity below is the individual advisory severity recorded by OSV and the corresponding npm `via` advisory object. The locked package versions and package/advisory counts are from the supplied OSV JSON.

| Package / locked version | Dependency group(s) in OSV result | Count | GHSA IDs and advisory severity |
|---|---|---:|---|
| `next@16.3.6` | No group label in OSV result; direct production dependency in the authoritative lockfile | 16 | Critical: `GHSA-2464-fhr4-w9xw`, `GHSA-673q-mjm6-r5xr`; High: `GHSA-cjq9-62q9-8jv4`, `GHSA-p3m5-59mp-jv5r`; Moderate: `GHSA-3w37-wq28-93x7`, `GHSA-4jqv-mc3x-m676`, `GHSA-f87g-xv8r-7p7x`, `GHSA-mcj8-r9mp-w47p`, `GHSA-h694-7cp9-m8p3`, `GHSA-mfr8-8qww-v76h`, `GHSA-vc7v-qv4w-wrv8`, `GHSA-7qx7-33qx-rqx2`, `GHSA-f3mh-rxg3-f5g2`, `GHSA-pc58-hwjq-p385`, `GHSA-rhh4-g77r-r9qj`; Low: `GHSA-39w2-rjm5-chcv` |
| `cross-spawn@7.0.6` | dev, optional | 3 | Critical: `GHSA-ghv9-86vm-4v8m`; High: `GHSA-m6qr-m48x-3xhh`, `GHSA-w3gc-668g-rf8f` |
| `fast-uri@3.1.8` | dev, optional | 4 | Moderate: `GHSA-w74x-v6f9-j3xg`, `GHSA-wjr9-j795-jxcr`; Low: `GHSA-333x-w4r6-6crp`, `GHSA-xhq7-xmqj-769h` |
| `minimatch@10.2.6` | dev | 2 | Moderate: `GHSA-g3hv-75wg-m249`, `GHSA-c859-jr93-m5j4` |
| `mysql2@3.15.3` | dev, optional | 2 | High: `GHSA-3f6p-5ww8-9rcr`; Moderate: `GHSA-rgwj-5xj2-c3m3` |
| `deepmerge-ts@7.1.5` | dev, optional | 1 | High: `GHSA-ggr8-5vv4-36mx` |
| `effect@3.20.0` | dev, optional | 1 | High: `GHSA-7589-6fvf-x4pw` |
| `sharp@0.35.4` | optional | 1 | High: `GHSA-wq5f-xc86-pv6w` |
| `source-map-js@1.2.1` | No group label in OSV result; production ancestry via Next/PostCSS was established in the prior lockfile review | 1 | High: `GHSA-68fv-2mgg-jv7q` |
| `ws@8.21.3` | No group label in OSV result; production ancestry via `@google/genai` was established in the prior lockfile review | 1 | High: `GHSA-37g9-w4hg-h9qr` |
| `zod@4.6.5` | dev | 1 | High: `GHSA-mrhx-c7xc-m3w5` |

**Count check:** next 16 + cross-spawn 3 + fast-uri 4 + minimatch 2 + mysql2 2 + deepmerge-ts 1 + effect 1 + sharp 1 + source-map-js 1 + ws 1 + zod 1 = **33 package/advisory records across 11 package identities**.

**Individual advisory severity distribution:** 3 Critical, 11 High, 16 Moderate, 3 Low. This is distinct from npm's top-level `metadata.vulnerabilities` summary of 19 package-level rows (2 Critical, 9 High, 8 Moderate). The npm top-level severity totals classify aggregate package rows; they are not the advisory-level severity distribution. The individual npm `via` advisory severities agree with the OSV JSON distribution.

### 10.4 Root-cause deduplication and retained uncertainty

- Keep all 33 GHSA/package records distinct in the exposure inventory.
- Group `GHSA-2464-fhr4-w9xw` (Next.js) and `GHSA-wq5f-xc86-pv6w` (sharp) into one upstream librsvg SVG-decoder root-cause cluster because both advisory records describe/reference the same upstream issue, CVE-2026-96889. The OSV sharp record has an alias field containing CVE-2026-114111 while its references/details also identify CVE-2026-96889; preserve this source-metadata inconsistency rather than silently normalising the alias. Retain two package/advisory matches and count one confirmed shared root-cause cluster for prioritisation.
- Do not merge other advisories merely because they affect the same package. In particular, the three cross-spawn, four fast-uri, two minimatch and two mysql2 findings remain distinct advisory records.
- The development/CLI dependency-path assessments and production-tree reachability assessments in Sections 3 and 5 remain the current application exposure judgements. Scanner agreement does not prove exploitability, runtime invocation, or mitigation.
- The 19 npm package rows remain scanner aggregation output. Do not add them to the 33 OSV package/advisory records or count Prisma/TypeScript-ESLint parent rows as separate affected package identities.

### 10.5 D9B disposition

**D9B: COMPLETE — raw scanner inventory reconciliation verified.** The prior 31 shared / 2 OSV-only / 0 npm-only reconstructed comparison is superseded by the raw-report result of 33 shared / 0 OSV-only / 0 npm-only. The summary's 34th OSV identifier is a false positive from text-wide extraction.

**CL-P0-R10 remains OPEN, priority HIGH for remediation planning.** Remaining closure evidence includes deployment-specific Next.js/sharp runtime and Vercel mitigation confirmation, GitHub Dependabot/code-scanning alert inventory, and CI/build dependency installation and execution boundaries. No package update or remediation is authorised by this record.

**Change boundary:** this addendum updates planning documentation only. No source, package manifest, lockfile, dependency, local checkout, build, deployment, environment, database, GitHub security setting, Vercel setting or production resource was changed.

## 11. CL-P0-R10-D10 — production deployment and runtime applicability review (2026-12-06)

### 11.1 Deployment identity and build evidence

Read-only Vercel inspection of project `contract-lens` (`prj_2nvA9tgJKLxMeiEbCMCATbmbXIUQ`, team Perdurabo) returned:

- Project framework: Next.js; configured Node.js major: `24.x`.
- A current READY production deployment, `dpl_7GUG45p3ku6xbZWq8sQUppCQsSaN`, is tied to authoritative `main` commit `9d1e4a5ff300920fcd28cf28b838cab795c88c8f`; deployment type `LAMBDAS`, region `iad1`.
- Its build log detects Next.js `16.3.6`, runs `npm install`, then the project build command `prisma generate && next build`. Prisma config is loaded and Prisma Client `7.10.0` is generated. This confirms that the Prisma CLI/build path executes in the Vercel build environment; it does not prove that a particular vulnerable API in every transitive package is invoked.
- The deployment's `next.config.ts` contains `serverExternalPackages` for PDF/native canvas dependencies and no `images` configuration. The deployed manifest declares `next: 16.3.6`; the authoritative lockfile scan records optional `sharp@0.35.4`.
- Earlier source inspection found no `next/image` import, direct `sharp` import, `ImageResponse` use, or explicit image-optimizer configuration in the inspected application source.

The deployment identity ties the scanned lockfile baseline to a production deployment. The project Node setting and Lambda metadata do **not** disclose the actual Node executable's PIE status, the Lambda's libc build, the precise native sharp/libvips/librsvg binary loaded at runtime, or any project-specific Vercel mitigation applied to the librsvg advisory.

### 11.2 Vercel image-optimization interpretation

Vercel's public documentation describes Next.js `next/image` as using Vercel's image-optimization pipeline. The application source/configuration review found no explicit use of that component or image configuration. This lowers evidence of ordinary application-triggered image optimization but does not prove that the managed service route is unavailable, that direct requests cannot reach it, or that no platform-managed image transformation occurs.

Vercel's published platform-wide mitigation article describes a **different** vulnerability in the `libheif` AVIF decoder and a mitigation that disabled AVIF optimization/resizing in the central Image Optimization Service. It is not evidence of a mitigation for the present `librsvg` / SVG issue (CVE-2026-96889). Do not transfer that mitigation claim across the two distinct upstream libraries and attack paths.

The Next.js advisory identifies the image-optimization/SVG issue as Critical, affects Next.js 16.0.0 through 16.4.0, and lists 16.4.1 as the fixed 16.x release. The sharp advisory affects versions below 0.35.5 and lists 0.35.5 as patched; it describes possible RCE under specific runtime conditions on glibc-based Linux and identifies Node PIE as a mitigation condition. The deployed versions overlap those affected ranges.

### 11.3 Evidence still unavailable

- No project-specific Vercel confirmation was returned for whether the central image service's handling of SVG/librsvg is covered by a mitigation for CVE-2026-96889.
- The Vercel Security Review findings endpoint returned HTTP 404 for this project scope. This is an unavailable inventory, not evidence of zero findings.
- The project Node setting `24.x` is known, but the deployed executable's PIE property, runtime libc, and exact native image-decoder libraries are not exposed by the project/deployment metadata or retrieved build log.
- The build log confirms `prisma generate` and `next build` execute in the build environment. It does not prove the specific vulnerable call paths or attacker-controlled input preconditions in cross-spawn, fast-uri, minimatch, mysql2, deepmerge-ts or effect. ESLint execution was not shown in this build log.

### 11.4 D10 disposition

**D10: PARTIALLY COMPLETE / BLOCKED on platform-runtime evidence.** Production deployment identity, framework version, project Node setting, build execution and image configuration were verified. The exact runtime conditions and project-specific Vercel mitigation for the librsvg/SVG issue remain UNKNOWN.

**CL-P0-R10 remains OPEN, priority HIGH for remediation planning.** Keep the Next.js/sharp cluster at the top of the production-tree review. Do not mark it non-applicable based only on the absence of `next/image` imports, and do not claim the libheif AVIF mitigation covers librsvg. Obtain authoritative Vercel/account-owner confirmation and runtime details before changing the exposure disposition. No dependency update, source change, deployment change, project setting change, or production operation was performed.

**Sources**
- Next.js advisory: https://github.com/vercel/next.js/security/advisories/GHSA-2464-fhr4-w9xw
- sharp/librsvg advisory: https://github.com/lovell/sharp/security/advisories/GHSA-wq5f-xc86-pv6w
- Vercel Image Optimization documentation: https://vercel.com/docs/image-optimization
- Vercel's separate libheif/AVIF mitigation article: https://vercel.com/blog/reproducing-disclosing-and-fixing-the-libheif-vulnerability-with-hacktron-and-the-maintainers

## 12. CL-P0-R10-D11 — build-time dependency execution boundary (2026-12-06)

### 12.1 Confirmed build actions

The current production deployment's Vercel build log contains:
- `Installing dependencies...`
- `npm run build` executing the root build script `prisma generate && next build`.
- `Loaded Prisma config from prisma7.config.ts.`
- Prisma Client generation completed.
- Next.js `16.3.6` production build completed.

The log contains no ESLint or lint command. This confirms Prisma CLI/configuration and Next.js build execution in the Vercel build environment, but does not show that ESLint runs during this deployment build.

### 12.2 Lockfile ancestry and call-path assessment

| Affected package | Lockfile ancestry / build boundary | What is confirmed | What is not established |
|---|---|---|---|
| `cross-spawn@7.0.6` | Parent paths include `eslint` and `foreground-child`; `foreground-child` is under `@prisma/dev`, itself under root devDependency `prisma` | Package is present in the authoritative lockfile; Prisma CLI build command executes | No direct application call; no evidence the vulnerable Windows-specific spawn paths execute in Vercel's Linux build or receive attacker-controlled input |
| `fast-uri@3.1.8` | `ajv` under `@prisma/streams-local` under `@prisma/dev` under root devDependency `prisma` | Package is present in Prisma development/CLI ancestry; Prisma CLI build command executes | No evidence the vulnerable URI normalization APIs are called with untrusted input during this build |
| `deepmerge-ts@7.1.5` | Child of `@prisma/config`, under root devDependency `prisma` | Prisma config is loaded during `prisma generate` | No evidence of matching cyclic object graphs reaching the vulnerable merge API |
| `effect@3.20.0` | Child of `@prisma/config`, under root devDependency `prisma` | Prisma config is loaded during `prisma generate` | No evidence of the vulnerable ambiguous `Schema.TemplateLiteral` API being used with untrusted input |
| `mysql2@3.15.3` | Child of root devDependency `prisma` | Prisma CLI is executed; package is in its dependency tree | No application MySQL datasource/use; no evidence Prisma build connects to a MySQL server or reaches the affected authentication/compression handlers |
| `minimatch@10.2.6` | Nested under `@typescript-eslint/typescript-estree`; lockfile marks it dev-only | Package is present in the TypeScript-ESLint development chain | Build log does not show ESLint execution; no application call to the affected minimatch APIs |
| `zod@4.6.5` | Under `eslint-plugin-react-hooks`; lockfile marks it dev-only | Package is present in the ESLint development chain | Build log does not show ESLint execution; no application runtime Zod path established |
| `source-map-js@1.2.1` | Production dependency ancestry through Next.js/PostCSS | `next build` executes | No evidence of untrusted indexed source maps with the vulnerable offset conditions reaching the affected parser |
| `ws@8.21.3` | Production dependency of `@google/genai` | GenAI SDK is in the production dependency tree; inspected app routes use `generateContent` / `generateContentStream` | No `live.connect()`, direct WebSocket construction or application WebSocket peer path established |
| `sharp@0.35.4` | Optional dependency of production `next@16.3.6`; platform-specific optional binaries are present in the lockfile | Vulnerable version overlap and production dependency ancestry are confirmed | Whether this deployment's image path loads the affected native decoder and the exact runtime libc/PIE/librsvg conditions remain UNKNOWN |

The separate `minimatch@3.1.5` lockfile entry is not affected by the two minimatch advisories and is not included in the 33 advisory records.

### 12.3 D11 disposition

**D11: COMPLETE for the bounded build-execution classification.** The Vercel build demonstrably installs dependencies and executes `prisma generate` plus `next build`; it does not show an ESLint invocation. This strengthens the evidence that some Prisma CLI/configuration dependencies participate in the build environment, while leaving each advisory's vulnerable API preconditions and attacker-controlled input path unproven.

Do not label the development/CLI findings as production request vulnerabilities. Do not dismiss them as harmless merely because they are transitive or development-oriented: the Prisma CLI is executed in the hosted build. Keep the package-level findings in the consolidated register with their distinct uncertainty statements.

**CL-P0-R10 remains OPEN, priority HIGH.** Remaining external evidence includes Vercel's project-specific librsvg/SVG mitigation and runtime details, plus authoritative GitHub Dependabot/code-scanning alert inventory. No dependency, source, manifest, lockfile, CI workflow, deployment, environment or account setting was changed.
