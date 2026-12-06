# P1-F1 Dependency Risk Register

**Status:** Inventory reconciled; remediation outstanding  
**Inventory run:** [GitHub Actions run #1](https://github.com/Pedurabo/ContractLens/actions/runs/47682025910)  
**Inventory commit:** `a6b364a8f7cea61e275f4994c39e1a15bc9e59e4`  
**Branch:** `feature/p1-f1-core-identity-session`  
**Date:** 2026-12-06

## 1. Executive result

The npm and OSV reports identify **33 distinct GHSA advisory IDs across 11 root-cause package names** in the regenerated dependency lockfile.

| Evidence view | Package-level records | Severity summary | Distinct GHSA IDs |
|---|---:|---|---:|
| `npm audit` (all dependency classes) | 19 | 2 critical, 9 high, 8 moderate | 33 |
| `npm audit --omit=dev` | 12 | 2 critical, 9 high, 1 moderate | 31 |
| OSV Scanner | 11 affected package entries | Advisory-level severity in the report | 33 |

These figures are different views of the same dependency graph. **Do not add the row counts together.** The 19 and 12 npm figures count affected package nodes, including transitive effects; the 33 figure is the deduplicated GHSA identifier count across the lockfile. Several npm package records inherit the same underlying advisory through a dependency chain.

The inventory workflow itself completed and uploaded its artifact. The npm commands returned exit code 1 and OSV Scanner returned exit code 1 because findings were present. The workflow intentionally captured those statuses and continued so the reports could be uploaded; a green workflow is therefore evidence that collection completed, not that the dependency tree is clean.

## 2. Evidence and reproducibility

- Artifact: [p1-f1-dependency-advisory-inventory.zip](https://github.com/Pedurabo/ContractLens/actions/runs/47682025910/artifacts/16001685656)
- Artifact SHA-256: `b923f7f8a3e309a22215625da1bdeb73beeac13bb90e9d9bd01cfc54d591873e`
- Inventory source commit: `a6b364a8f7cea61e275f4994c39e1a15bc9e59e4` (parent: the corrected Run #91 source commit `6ea1c7f6047f7a637716621c0f07e6b497a9ba35`)
- Runtime: Node `v22.17.0`, npm `10.9.2`
- The workflow regenerated `package-lock.json` from the committed `package.json` using `npm install --package-lock-only --ignore-scripts --no-audit --no-fund`. The lockfile in the artifact is the regenerated scan input; it was not committed by this inventory run.
- Artifact provenance hashes: `package.json` SHA-256 `0902ef426d7afb735a064b57df33077ff8138148d66aab4fbdced847cc78f7b9`; regenerated `package-lock.json` SHA-256 `5c73faa4245a6a897c4641cc7909fdbd513510697d019b5b53709b7016629a53`.
- OSV scanned the regenerated lockfile and reported 800 packages. Its JSON output is present despite the scanner step's non-zero finding exit status.

## 3. Deduplicated root-cause register

| Root-cause package and locked version | Dependency path / exposure class | Advisory count and highest severity | Patched version indicated by the captured advisory data | Disposition |
|---|---|---:|---|---|
| `next@16.3.6` | Direct production dependency | 16; Critical | `next@16.5.0` is the npm audit fix candidate; advisory floors range from 16.3.8 through 16.4.5 | **P0 — remediate first.** Includes two Critical Next.js advisories. |
| `sharp@0.35.4` | Optional dependency of production `next` | 1; High | `sharp@0.35.5` | **P0 — remediate with Next.** Also named as a workaround floor for the image-optimization RCE advisory. |
| `zod@4.6.5` | Transitive dependency of production `better-auth` | 1; High | `zod@4.6.6` | **P1 — production-tree remediation.** |
| `ws@8.21.3` | Transitive dependency of production `@google/genai` | 1; High | `ws@8.23.0` | **P1 — production-tree remediation.** |
| `source-map-js@1.2.1` | Shared PostCSS dependency path, including Next's nested PostCSS and root PostCSS | 1; High | `source-map-js@1.2.2` | **P1 — remediate and verify the shared lockfile resolution.** |
| `mysql2@3.15.3` | `prisma@7.10.0` CLI dependency; OSV marks the path dev/optional | 2; High | `mysql2@3.23.1` | **P1 build-toolchain review.** Not established as the application's PostgreSQL runtime driver. |
| `deepmerge-ts@7.1.5` | `prisma -> @prisma/config -> deepmerge-ts`; dev/optional | 1; High | `deepmerge-ts@8.0.0` | **P1 build-toolchain review.** Prisma 7.10.1 release notes report dependency updates for advisories. |
| `effect@3.20.0` | `prisma -> @prisma/config -> effect`; dev/optional | 1; High | `effect@3.22.1` | **P1 build-toolchain review.** |
| `fast-uri@3.1.8` | Prisma CLI's optional/development dependency path | 4; Moderate | `fast-uri@3.1.9` | **P1 build-toolchain review.** Four advisories share one affected package node. |
| `cross-spawn@7.0.6` | Development/optional path via `foreground-child` | 3; Critical | `cross-spawn@7.1.1` | **P1 build-toolchain review.** Use 7.1.1 or later because one advisory is not fixed by 7.1.0. |
| `minimatch@10.2.6` | Development-only path via `typescript-eslint` / `@typescript-eslint/typescript-estree` | 2; Moderate | `minimatch@11.0.8` | **P2 development-tooling remediation.** The same two advisories propagate to multiple @typescript-eslint npm package records; count them once here. |

### Advisory identifier groups

- **Next.js (16):** GHSA-2464-fhr4-w9xw, GHSA-39w2-rjm5-chcv, GHSA-3w37-wq28-93x7, GHSA-4jqv-mc3x-m676, GHSA-673q-mjm6-r5xr, GHSA-7qx7-33qx-rqx2, GHSA-cjq9-62q9-8jv4, GHSA-f3mh-rxg3-f5g2, GHSA-f87g-xv8r-7p7x, GHSA-h694-7cp9-m8p3, GHSA-mcj8-r9mp-w47p, GHSA-mfr8-8qww-v76h, GHSA-p3m5-59mp-jv5r, GHSA-pc58-hwjq-p385, GHSA-rhh4-g77r-r9qj, GHSA-vc7v-qv4w-wrv8.
- **cross-spawn (3):** GHSA-ghv9-86vm-4v8m, GHSA-m6qr-m48x-3xhh, GHSA-w3gc-668g-rf8f.
- **fast-uri (4):** GHSA-333x-w4r6-6crp, GHSA-w74x-v6f9-j3xg, GHSA-wjr9-j795-jxcr, GHSA-xhq7-xmqj-769h.
- **mysql2 (2):** GHSA-3f6p-5ww8-9rcr, GHSA-rgwj-5xj2-c3m3.
- **deepmerge-ts:** GHSA-ggr8-5vv4-36mx.
- **effect:** GHSA-7589-6fvf-x4pw.
- **minimatch (2):** GHSA-c859-jr93-m5j4, GHSA-g3hv-75wg-m249.
- **sharp:** GHSA-wq5f-xc86-pv6w.
- **source-map-js:** GHSA-68fv-2mgg-jv7q.
- **ws:** GHSA-37g9-w4hg-h9qr.
- **zod:** GHSA-mrhx-c7xc-m3w5.

## 4. Production exposure versus development/build exposure

The direct production dependency `next@16.3.6` is the dominant risk. The captured OSV record associates it with 16 advisories, including two Critical unauthenticated remote-code-execution advisories. Their specific preconditions differ, but the locked version falls within the affected ranges. The Next.js maintainer advisories identify 16.4.1 as the fix floor for the two Critical issues and later 16.4.5 for several November advisories. The current 16.5.0 release is the appropriate candidate to validate against the complete captured set.

The other clearly runtime-reachable paths in the lockfile include `zod` through Better Auth and `ws` through Google GenAI. `sharp` is an optional Next.js dependency. `source-map-js` is shared by PostCSS paths and needs a lockfile-level verification.

The Prisma CLI is declared in `devDependencies` and the package build script runs `prisma generate`. The Prisma datasource in the checked-in schema is PostgreSQL and the application declares the PostgreSQL adapter. The MySQL2 finding is therefore not evidence that the application's selected PostgreSQL adapter uses MySQL2 at runtime. It remains a real build-toolchain exposure and must not be discarded.

The lockfile marks `cross-spawn`, `deepmerge-ts`, `effect`, `fast-uri`, and `mysql2` as dev/optional or dev-optional paths; `minimatch` is development-only. However, `npm audit --omit=dev` still reports several of those dev-optional/optional-peer package records. This means the production-audit output is **not a clean proof of the exact deployed production installation**. Resolve this by testing a clean `npm ci --omit=dev` installation and recording its installed dependency tree and audit output, separately from the full build/test installation.

## 5. Remediation sequence (proposed, not yet executed)

1. **P0 — Next.js and image stack:** move the direct `next` dependency to `16.5.0` or a later supported stable patch, and ensure the resolved `sharp` is at least `0.35.5`. Keep `eslint-config-next` aligned to the same Next.js release. Run the full P1-F1 validation and application route/build smoke checks.
2. **P1 — Runtime transitive dependencies:** resolve `ws >=8.23.0`, `zod >=4.6.6`, and `source-map-js >=1.2.2`; inspect the resulting lockfile paths rather than relying only on top-level manifest ranges.
3. **P1 — Prisma build toolchain:** upgrade Prisma and its adapters coherently to a compatible patched release. Prisma ORM `7.10.1` release notes state that it updates dependencies with security advisories, including `mysql2`, `fast-uri`, and `deepmerge-ts`. Confirm the exact resulting transitive versions and tests before accepting it; do not assume the release resolves every separate PostCSS path.
4. **P1 — Remaining build utilities:** ensure `cross-spawn >=7.1.1` and `effect >=3.22.1` if they remain in the resolved tree.
5. **P2 — ESLint/TypeScript tooling:** update the TypeScript-ESLint dependency set and ensure `minimatch >=11.0.8`; verify all peer constraints before using an override.
6. Re-run full npm audit and OSV against the committed lockfile, plus a separate clean production-only install scan. Compare by GHSA ID and root-cause package, not by npm package-node totals.

No package versions, lockfiles, application code, database schemas, or deployment configuration were changed as part of this inventory reconciliation.

## 6. Assurance limitations and outstanding checks

- The inventory is a point-in-time scan of the regenerated lockfile at commit `a6b364a8f7cea61e275f4994c39e1a15bc9e59e4`; rescan after any dependency change.
- The uploaded artifact has a 14-day retention period. Its checksum is recorded above; preserve the artifact externally if longer-term evidence retention is required.
- GitHub Dependabot alert, Code Scanning/SAST and secret-scanning alert inventories have not yet been independently obtained. Their status remains **UNKNOWN**, not zero.
- This register is dependency advisory triage, not a penetration test, reachability proof, or complete security assessment.
- F1 remains in progress. The non-gating inventory workflow is not an acceptance gate, and no findings are considered remediated until patched versions are committed and validated.

## 7. External advisory and release references

- [Next.js Critical image-optimization RCE advisory GHSA-2464-fhr4-w9xw](https://github.com/vercel/next.js/security/advisories/GHSA-2464-fhr4-w9xw)
- [Next.js Critical Cache Components RCE advisory GHSA-673q-mjm6-r5xr](https://github.com/vercel/next.js/security/advisories/GHSA-673q-mjm6-r5xr)
- [Next.js v16.5.0 release](https://github.com/vercel/next.js/releases/tag/v16.5.0)
- [Prisma ORM v7.10.1 release](https://github.com/prisma/orm/releases/tag/7.10.1)
- [Prisma ORM advisory-dependency update issue #30295](https://github.com/prisma/orm/issues/30295)
