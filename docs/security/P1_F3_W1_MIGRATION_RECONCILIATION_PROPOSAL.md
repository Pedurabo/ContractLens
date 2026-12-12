# ContractLens W1 Migration Lineage Reconciliation Proposal

**Assessment date:** 2026-12-08
**Repository HEAD:** `a125bb91df3069558cd01aee691b685e1e44d26e`
**Decision:** **BLOCKED** — do not proceed to migration design or application until lineage and live-target facts are recovered.

## Executive finding

The original migration named `20261202193528_init` was not recovered from the reachable Git refs, the historical migration paths in those refs, or the project artifacts inspected in the working tree. The recorded checksum is `c91906314dfeda8dd4485dea7f92f38ba9406e554e5c050d625c46e70a6e1234`. None of the available SQL candidate files has that exact SHA-256. The original migration is therefore **not recovered**, and no available file may be substituted or represented as equivalent.

The current repository's committed migration history contains only the original SQLite migration `20260924063744_init`. Its lock says `sqlite`, while the current datasource/configuration and a separate local migration directory say PostgreSQL. The local `prisma/migrations-postgresql/0_init` and two W1 migrations are untracked; their introduction commit cannot be established. `0_init` does not appear in reachable Git history and is not a historically applied schema inventory. A subsequent read-only inspection established facts about the local PostgreSQL database named `contractlens`, but did not inspect any Vercel-hosted target. The prior investigation record on reachable ref `origin/docs/database-migration-investigation` reflects the earlier state, when the live PostgreSQL `_prisma_migrations` table and schema had not been inspected. The local facts below do not determine Vercel Preview/Production lineage or certify that `0_init` represents the migration recorded as applied locally.

The safe outcome is blocked. Preserve the local database and migration artifacts unchanged. Recover the authoritative original SQL and obtain isolated, metadata-only facts about each Vercel target before designing a forward-only reconciliation. No database or provider state was changed and no migration was applied in this work.

## Evidence examined

- Complete supplied evidence file: `C:\Users\HP\AppData\Local\Temp\ContractLens-W1-Lineage-Evidence-20261208-093637.txt`.
- Reachable refs and history, including `main`, `feature/p1-f1-core-identity-session`, `feature/p1-f2-tenant-resource-authorization`, `feature/p1-f3-workflow-integration`, `origin/feature/p1-f2-tenant-resource-authorization`, and `origin/docs/database-migration-investigation`.
- Committed historical SQLite schema, migration SQL and lock; schema revisions introducing PostgreSQL configuration, Better Auth, tenant authorization, audit events and principal type.
- Current working-tree `prisma/schema.prisma`, `prisma7.config.ts`, both migration locks, the local PostgreSQL `baseline.prisma`, `0_init/migration.sql`, and the two local W1 migration SQL files.
- Historical investigation record from commit `f5613ac3a4df9d9ec538458237137b8e5f2c2cb8`, which documents repository facts and explicitly leaves live migration history, live PostgreSQL schema, Preview/Production target separation, and backup status unknown.

The evidence file documents an existing dirty working tree, including changes to `lib/extract.ts`, `prisma/schema.prisma`, generated Prisma files, and many unrelated files. Those changes were treated as pre-existing and preserved. The excluded `.vercel/` and `diagnostics/` locations were not inspected for evidence. No database or provider was contacted.

## Reachable history and exact commit IDs/dates

All dates below are commit timestamps as shown by Git (`+03:00`).

| Commit | Date | Relevant finding |
|---|---|---|
| `a50aaf3f2994b811a388c9191a10761de50a270e` | 2026-09-24 17:03:27 | Adds the committed `prisma/migrations/20260924063744_init/migration.sql`, SQLite migration lock, initial five-model schema and `prisma7.config.ts`. |
| `9a9461265126032e3ac634cda08bc18be87cc09e` | 2026-09-24 17:20:19 | Changes datasource provider from SQLite to PostgreSQL; does not add a PostgreSQL migration. |
| `2ecbed818b83c70b4ef5a0dbf5f89acff2d27901` | 2026-12-06 18:36:38 | Adds Better Auth identity/session models to the schema. |
| `956d164d58381be2ffa227c24c924d8414f35ddd` | 2026-12-07 00:49:58 | Adds tenant/grant/analysis lineage models and relations. |
| `78e3c328503eac5e6c118012ee74b3d11510b01e` | 2026-12-07 00:51:32 | Completes chat tenant and source relations. |
| `11d4352feba8a306ad85c6a69f5e37acb259365c` | 2026-12-07 09:14:14 | Adds authorization audit events. |
| `2e6c8a1e3b56b659115f7a0145f698d3bcff301d` | 2026-12-07 10:52:21 | Adds `ContractLensPrincipal.principalType`. |
| `f5613ac3a4df9d9ec538458237137b8e5f2c2cb8` | 2026-12-06 16:35:14 | Adds the read-only migration/recovery investigation record on `origin/docs/database-migration-investigation`; parent `9d1e4a5ff300920fcd28cf28b838cab795c88c8f`. |
| `a125bb91df3069558cd01aee691b685e1e44d26e` | 2026-12-07 21:30:36 | Inspected HEAD; parent `09e4d4b94b2af5db7b06d7f056cac6fdcca2f209`. This ref does not contain the local PostgreSQL migration directory. |

Reachable searches for the exact migration name and exact recorded checksum returned no commit/string matches. Reachable path history for `prisma/migrations-postgresql/0_init/migration.sql`, `baseline.prisma`, and the W1 migration paths returned no introducing commit. The historical migration paths in reachable history expose the SQLite initial migration only. These are negative findings limited to reachable refs and examined artifacts; they do not prove no external, deleted, unreferenced, provider-side, or off-repository copy exists.

## Original migration recovery and checksum comparisons

Recorded checksum: **`c91906314dfeda8dd4485dea7f92f38ba9406e554e5c050d625c46e70a6e1234`**.

The supplied evidence records these exact-file-byte SHA-256 values (no newline or whitespace normalization):

| Available candidate | Exact SHA-256 | Match? |
|---|---|---|
| `prisma/migrations/20260924063744_init/migration.sql` (committed SQLite initial migration) | `0f684557c5a0c8840b162f03d937c3dbd23c764ecb490439bcd7f1b6275c088f` | No |
| `prisma/migrations-postgresql/0_init/migration.sql` (local untracked PostgreSQL baseline) | `9f89b74fd8c3cf39827b632d326c2350a71a3306c72dcc8bbc4a7672e6397afa` | No |
| `prisma/migrations-postgresql/1_w1_mfa_foundation/migration.sql` (local untracked) | `1f9fb9c2f2038381a429caa225a2d04f172c4ac00bd7762b45cf5da3aef191c3` | No |
| `prisma/migrations-postgresql/2_w1_private_document_objects/migration.sql` (local untracked) | `6f393fcc64904f3ddd0b69f1a47d3e6827d00b5aed628f319ad17b7e3a9ef741` | No |

The supplied evidence also records hashes for the current schemas, locks and config; these are not SQL candidates and cannot satisfy the migration checksum. No original SQL content was found to hash. **Original migration recovered: no. Matching checksum found: no.** The W1 filenames do not establish an application order, source, deployment status, or equivalence to the missing migration.

## PostgreSQL baseline introduction history and provenance

The reachable Git history contains no PostgreSQL `0_init` path, no `baseline.prisma` path and no PostgreSQL migration lock path. In the evidence snapshot, these paths are untracked local files. Consequently there is no introducing commit, parent revision, or Git date to report. The exact introduction time and author are unresolved; the baseline is observable only as a working-tree artifact at evidence capture.

The reachable commit `9a9461265126032e3ac634cda08bc18be87cc09e` (2026-09-24 17:20:19 +03:00) changed the datasource to PostgreSQL, but its diff contains no PostgreSQL baseline, migration lock change, or PostgreSQL migration. It is not the introduction of the current `0_init`.

Static comparison shows `baseline.prisma` describes the broad pre-W1 PostgreSQL-era model set and `0_init/migration.sql` creates that broad set. This is consistent with generating the baseline from `baseline.prisma`, but does not prove that source or generation command. The baseline schema includes models/fields committed after the historic five-model schema, including Better Auth, tenant/grant/analysis relations, audit events and principal type. It does not establish that those objects existed in an applied database. The current uncommitted schema has further W1 additions beyond the baseline. No live schema was inspected, so it cannot be established whether `0_init` was generated from a historical applied database schema, from `baseline.prisma`, from the current schema at an unknown point, or by another process. Filenames and content similarity are insufficient evidence of intent or provenance.

## Schema and migration comparison

### Historical committed schema and migration

The committed initial schema has five models: `Document`, `DocumentChunk`, `Chat`, `Message`, and `Citation`. It contains `DocumentChunk(documentId, chunkIndex)` unique/index constraints; `Chat(documentId)`, `Message(chatId)`, and `Citation(messageId, documentId)` indexes; and cascading foreign keys from chunks to documents, chats to documents, messages to chats, and citations to messages/documents. It has no enum declarations. Its SQL is SQLite-style (`DATETIME`, `INTEGER`, inline `PRIMARY KEY`, SQLite quoting) and its lock declares `provider = "sqlite"`.

The Prisma datasource changed to `postgresql` in commit `9a946126...`, without a committed PostgreSQL migration or lock transition. The separate investigation record confirms the repository/provider mismatch and says live application status of the SQLite migration was unknown.

### Baseline/current schema inventory

The untracked `baseline.prisma` and `0_init` add extensive PostgreSQL schema beyond the five historical models. The committed schema history identifies the following additions through F2: `user`, `session`, `account`, `verification`, `contractlens_principal`, `Organization`, `Workspace`, `Membership`, `ResourceGrant`, `ResourceGrantPermission`, `ShareGrant`, `ShareGrantPermission`, `ReviewerAssignment`, `ReviewerAssignmentPermission`, `ChatDocumentSource`, and `AuthorizationAuditEvent`, plus tenant/source fields and relations on earlier models. Principal type is added by commit `2e6c8a1...`.

Current uncommitted `prisma/schema.prisma` adds W1 shape beyond `baseline.prisma` / `0_init`:

- `Document`: `objectReferenceId` (unique), `objectChecksum`, `objectSize`, `processingChecksum`, `processingProvenance`.
- New `DocumentUploadIntent` model, with unique `documentId`, `objectReferenceId`, and `(principalId, idempotencyKey)` plus indexes.
- New `MfaFactor`, `MfaChallenge`, and `MfaEvidence` models and relations from principal/session/factor/challenge.
- W1 SQL is split into `1_w1_mfa_foundation` and `2_w1_private_document_objects` in the local directory.

The exact baseline/current model and field comparison cannot prove the database state. At the Prisma logical type level, these changes use `String`, `Int`, `BigInt`, `Boolean`, `DateTime`, and `Json`; there are no declared Prisma enums in the examined schemas. PostgreSQL SQL uses `TEXT`, `INTEGER`, `BIGINT`, `BOOLEAN`, `TIMESTAMP(3)`, and `JSONB`. The historical SQLite SQL instead uses SQLite `DATETIME`/`INTEGER` representations. SQLite-to-PostgreSQL physical type mapping is not a safe basis for asserting an already-applied target schema.

The baseline/tenant schema uses primary keys, ordinary and unique indexes, and explicit foreign keys. Notable referential actions include cascading deletes for dependent auth, membership, grants and message/chunk relations; `RESTRICT` actions for selected document/creator/source/default-workspace and grantor relationships. The current W1 schema adds further foreign keys for MFA and upload-related entities as represented in schema/migrations. No enums were found in the compared schema definitions. Names, types, nullability/defaults, relation actions and indexes must be reconciled against the actual PostgreSQL catalog before any DDL is designed.

Known lineage conflict: one committed SQLite migration/SQLite lock under `prisma/migrations`, PostgreSQL datasource/runtime configuration, and an untracked PostgreSQL directory with a different lock provider and three local migrations. If both migration roots are available to different commands, configuration choice selects materially different histories. There is no evidence here that either PostgreSQL root is recorded in any live `_prisma_migrations` table.

### Risk observations

- If W1 DDL is applied to existing data, adding required columns or foreign keys can fail on legacy rows, require explicit backfill/quarantine policy, or silently assert incorrect ownership/provenance if defaulted carelessly.
- New uniqueness constraints can fail on duplicate existing values; uniqueness for object references/idempotency has data and application semantics.
- Adding cascading or restricting foreign keys changes deletion behavior and can block deletes or cascade data removal.
- Replacing/renaming fields, tables, indexes or types can lose data or break deployed clients. The baseline contains tables absent from the original SQLite migration; creating a second lineage may produce collisions or parallel histories.
- A baseline/resolve operation can falsely mark unapplied DDL as applied. Editing or deleting migration history can make Prisma believe a different schema lineage is authoritative.
- Current W1 SQL is untracked evidence, not a reviewed or verified release artifact.

## Migration lock and configuration analysis

- Committed `prisma/migrations/migration_lock.toml`: `provider = "sqlite"`; supplied exact hash `492a46d005d966e41995e21b124bc2b69512c1eda23bef03baa901d56957de5d`.
- Local untracked `prisma/migrations-postgresql/migration_lock.toml`: `provider = "postgresql"`; supplied exact hash `b2ab34217519585c0a00b1ac72be882a5d6d8e2a105fdca6ac15afa2b8ed26ca`.
- Local `prisma7.config.ts` selects `schema: "prisma/schema.prisma"`, `migrations.path: "prisma/migrations-postgresql"`, and obtains datasource URL from `DATABASE_URL`. Evidence records the config as modified relative to Git (`21150bd...` hash in uppercase in the evidence). It does not establish which URL resolves to which target, and its value was not read from the environment or exposed.
- The config path selects the local PostgreSQL history for configured Prisma commands, while the committed default `prisma/migrations` still records SQLite. This is a lineage split and must be resolved deliberately in a future plan, preserving both histories until the intended authoritative lineage is evidenced.
- No Prisma command was run. No lock or config file was changed.

## Unresolved assumptions and evidence gaps

1. The original `20261202193528_init` SQL and the source of its recorded checksum are unavailable in the examined reachable refs/artifacts.
2. The supplied evidence does not enumerate a preserved backup path or provide its contents. No backup copy was identified by that evidence. Off-repository backups and unreferenced Git objects were not certified absent.
3. Local `_prisma_migrations` metadata and a local catalog inventory are now known as detailed below. The Vercel Preview and Production migration histories, schemas, target identifiers, and relation to this local database remain unknown; there is no proof whether SQLite migration content or `0_init` was applied to either Vercel target.
4. Preview and Production may share or use separate targets. The prior record says one provider resource was connected to both, but target/branch separation was unresolved.
5. The baseline's author, creation time, generator command, source database/schema and intended deployment target are unknown.
6. It is unknown whether the local W1 migration files are generated, manually authored, complete, ordered as intended, or already applied anywhere.
7. No current backup/PITR or tested recovery position is established by the inspected record.
8. No target-specific data inventory was available to establish data volume, null/duplicate conditions, legacy orphan rows, or safe backfill rules.

## Local PostgreSQL evidence, unresolved Vercel evidence, and reconciliation implications

### A. Verified local PostgreSQL database evidence

The following facts were established by a read-only inspection of the local PostgreSQL 17.11 server at `127.0.0.1:5433`, database `contractlens`, owned by `postgres`:

- The public schema contained exactly four tables: `Document`, `DocumentChunk`, `DocumentPage`, and `_prisma_migrations`.
- The local `_prisma_migrations` ledger contained exactly one finished record: migration `20261202193528_init`, checksum `c91906314dfeda8dd4485dea7f92f38ba9406e554e5c050d625c46e70a6e1234`, `started_at` `2026-12-02 22:35:28.809753+03`, `finished_at` `2026-12-02 22:35:28.898671+03`, `rolled_back_at` null, and `applied_steps_count` 1.
- The recorded checksum differs from the current local PostgreSQL `0_init/migration.sql` SHA-256, `9F89B74FD8C3CF39827B632326C2350A71A3306C72DCC8BBC4A7672E6397AFA`. The other current local migration SQL hashes are `1F9FB9C2F2038381A429CAA225A2D04F172C4AC00BD7762B45CF5DA3AEF191C3` for `1_w1_mfa_foundation/migration.sql`, and `6F393FCC64904F3DDD0B69F1A47D3E6827D00B5AED628F319AD17B7E3A9EF741` for `2_w1_private_document_objects/migration.sql`.
- The local `contractlens` inventory showed only those four tables. The current broader Prisma schema and local `0_init` baseline describe a much wider schema. This local inventory is therefore not evidence that the current baseline is equivalent to the migration recorded as applied.

The original migration name is present in this local database's migration ledger, but its exact original SQL source has not been recovered from available Git history or local artifacts. The checksum mismatch does not prove which SQL was originally applied. It does not establish that the current baseline is safe to apply to this local database or to any Vercel target.

The local database named `contractlens` is not positively established as disposable. Ownership by `postgres` and apparent application use do not prove disposability. Preserve it and exclude it from migration testing, migration application, schema changes, and destructive testing until its role and disposability are independently established.

### B. Unverified Vercel Preview and Production database evidence

The separate documentation-only Vercel investigation established that a visible Prisma Postgres resource was connected to Preview and Production, while the underlying target/branch separation remained unresolved. At that time, direct SQL/database inspection and provider-backup inspection were unavailable through connected tools. No SQL was executed and no provider or database state was changed. The actual Preview and Production migration histories, schemas, relationship between targets, and backup/recovery status remain unverified.

The local `contractlens` database is not established as Preview or Production. Local inspection does not show that Preview and Production share one physical database, nor that they use separate physical databases. The unknown deployment evidence remains unknown; this local evidence does not answer that separate investigation.

The deployment restriction recorded in the investigation is also still in force: deployment rejection at **2026-12-05 20:41:41 UTC** stated, “Deployment rate limited ? retry in 24 hours.” Expiry of that timer does not authorize a deployment retry. The owner instructed that Vercel's response must be awaited. Do not make probe commits or retry deployment without explicit authorization.

### C. Implications for migration lineage and safe reconciliation

There is now evidence that the original migration name was recorded locally, but the original SQL remains unrecovered and the local recorded checksum differs from the current local baseline's SQL hash. That mismatch is evidence of a difference between these two byte sequences only; it does not identify the SQL that was originally applied or establish what any Vercel target contains. The wider schema in the current baseline compared with the four-table local inventory reinforces that equivalence must not be assumed.

Keep the local database preserved and outside migration testing unless and until its role and disposability are independently established. Treat Vercel Preview/Production lineage, schema, target relationship, and recovery evidence as a separate outstanding investigation. No local or Vercel database may be used for migration application or testing on the basis of this evidence. All existing gates remain: no authentication schema or migration may be applied before every required gate is satisfied and the owner separately authorizes implementation.

## Recommended forward-only reconciliation sequence

This is a proposal for a later design phase, not authorization to execute these operations.

1. **Recover source evidence:** locate the authoritative original SQL from an owner/provider export, preserved project backup, CI artifact, deployment package, or other primary source. Preserve exact bytes and independently compute SHA-256; require exact equality to the recorded checksum before calling it the original. Record origin, custody and timestamp.
2. **Inventory refs/artifacts:** if project owners supply additional backup locations or a preserved checkout, inspect copies read-only and record exact file hashes. Do not rewrite history or silently replace missing content.
3. **Establish target isolation:** use provider metadata (without credentials or application-row access) to prove Preview and Production target/branch identities. All later validation must use a disposable, isolated non-production database with no production credentials or shared target.
4. **Collect authoritative state:** only under separately approved read-only access, export `_prisma_migrations` metadata and schema catalog metadata (tables, columns, types, nullability, defaults, indexes, constraints, FKs, enums). Capture separately per target, redact secrets, and avoid application data. Obtain backup/PITR status and a recovery plan from the provider.
5. **Reconcile three-way:** compare exact original SQL and every known historical schema revision with each target catalog and migration ledger; separately compare the target to `baseline.prisma`, current `schema.prisma`, and proposed W1 deltas. Classify each object as present/equivalent, missing, extra, divergent, or unknown. Resolve rename and semantic intent from application owners; never infer renames from names alone.
6. **Design forward-only changes:** preserve all existing migration files and database ledger entries. If original SQL remains unrecoverable, keep status blocked; do not synthesize a replacement for the missing historical migration. Once authoritative state and a recovery point exist, design a new, separately named additive migration for confirmed deltas. Use staged nullable additions, deterministic reviewed backfills, validation queries, then constraints/tightening in a later migration. Use expand/migrate/contract for any field/table transition and retain compatibility until rollout is verified.
7. **Validate in isolation:** test migration from a clone/synthetic fixture matching the verified target schema and migration ledger; include legacy and duplicate/orphan/null edge cases, data-count/invariant checks, and a clean replay from an empty isolated database. Compare before/after catalog and row-level counts only on the isolated fixture. Review generated SQL and rehearse recovery before requesting any production authorization.
8. **Production gate:** require a reviewed implementation plan, target-specific approval, isolated validation results, tested restore/recovery path, maintenance/locking plan, and explicit go/no-go before any production operation. Deploy application compatibility before contract migrations where the rollout requires it.

## Validation, rollback and database isolation

- No `DATABASE_URL` may point to Production during design, validation, code generation or migration replay. Use a disposable isolated target with distinct credentials and verify target identity before connection.
- Clone only approved schema/metadata or synthetic/appropriately sanitized fixtures. Never use Preview as a presumed-safe target until its separation is proven. Do not copy production contract/customer data into a test database without separate data-handling authorization.
- For each future migration, record preconditions, locks/duration, expected DDL, row counts/invariants, idempotency behavior, and postconditions. Validate forward and recovery procedures against the isolated target.
- Prefer forward repair for irreversible schema changes. A rollback plan must specify whether it is a tested inverse migration or restore from a verified point-in-time backup. Do not claim rollback safety where data transformations discard information.
- Confirm backup scope, timestamp, retention, and restore procedure before an approved production migration. A backup's existence alone is not proof it is restorable.

## Explicit operations that must not be performed

- Do not connect to PostgreSQL as part of this lineage recovery; do not run Prisma migrate, `db push`, SQL DDL/DML, introspection against a live target, or any migration application.
- Do not create databases, apply migrations, baseline/resolve migrations, alter `_prisma_migrations`, edit/delete migration SQL or lock files, regenerate or substitute the missing original, or change `prisma7.config.ts`/Prisma schemas.
- Do not assume the SQLite migration was or was not applied, that both deployment environments are isolated, or that a backup exists/restores.
- Do not inspect or touch `.vercel/` or `diagnostics/`; do not expose credentials/secrets or application rows.
- Do not modify source code or generated Prisma files, commit/push, switch branches, deploy, or change provider infrastructure.

## Decision

**BLOCKED.** The original migration and checksum match are not established, the local baseline has no reachable introduction history, its source cannot be proven, and live target migration/schema state and isolation/recovery facts remain unknown. The work is **not ready for test migration design**. Reopen design only after the missing original source is recovered (or an explicit owner-approved evidence exception is documented) and authoritative, isolated target metadata plus a verified recovery position are available.

## Dated evidence update — 2026-12-08

This update adds findings from the subsequent read-only GitHub and Vercel metadata investigation, owner approval, and review of current official Prisma backup documentation. It preserves the preceding investigation and its findings as historical evidence. Where earlier statements below differ from this update, this dated update records the later evidence and current decision. No database, backup, Vercel setting, migration, or deployment was changed.

### Original migration source and owner-approved evidence exception

The original SQL for migration `20261202193528_init` has not been recovered. The follow-up investigation searched all seven reachable GitHub branches and their recursive Git trees, the exact original migration path history, GitHub code search for the exact recorded checksum, and available local project artifacts and Git history. The exact original path `prisma/migrations/20261202193528_init/migration.sql` has no commits in its reachable path history. The repository's committed `prisma/migrations/20260924063744_init/migration.sql` is the older SQLite-era migration; it is not the missing PostgreSQL migration. The PostgreSQL local baseline `prisma/migrations-postgresql/0_init/migration.sql` still has no reachable introduction commit, and its provenance remains unverified.

On **2026-12-08**, the owner explicitly approved proceeding with an evidence exception as the alternative to recovering the original migration source. Record the exception as:

> **OWNER-APPROVED EVIDENCE EXCEPTION — ORIGINAL MIGRATION SOURCE ONLY.**

This exception waives recovery of the original SQL as a prerequisite to preparing a future reconciliation design. It does not prove the missing SQL contents, prove that the current baseline is equivalent to the applied migration, authorize migration application or schema changes, waive Preview/Production isolation evidence or backup and recovery evidence, or authorize authentication implementation. This exception is not proof of migration integrity.

### Authoritative Vercel project and Prisma Postgres resource metadata

A read-only inspection of the authenticated Vercel account established the following:

| Item | Observed value |
|---|---|
| Team | `Perdurabo` |
| Project | `contract-lens` |
| Project ID | `prj_2nvA9tgJKLxMeiEbCMCATbmbXIUQ` |
| Prisma Postgres resource | `prisma-postgres-champagne-prism` |
| Vercel store ID | `store_zqfZHm85jaa4LkAB` |
| Integration configuration ID | `icfg_g7cfHWvGVJc5c6gChbpPbjtI` |
| Provider/product; resource status | Prisma Postgres; available |
| Billing state; plan; region | active; Free; `iad1` |

The resource metadata lists one connected project, `contract-lens`, with Preview and Production environments. Its listed project environment variables are `POSTGRES_URL`, `DATABASE_URL`, and `PRISMA_DATABASE_URL`. A read-only environment-variable metadata inspection with decryption disabled confirmed all three variables target both Preview and Production and refer to the same Vercel integration store. No values or credentials were decrypted or recorded.

This establishes that both Vercel environments are attached to the same Vercel Prisma Postgres integration resource. It does **not** establish whether they resolve to separate Prisma Postgres branches, separate database targets, or the same underlying database. The inspected Vercel metadata exposed no branch-level or database-level target identifiers. Do not claim isolation or shared data until Prisma provider-side branch/target metadata is inspected.

### Backup and recovery evidence

The observed Vercel resource plan is Free. The current official Prisma documentation states that Free has no automated database backups and no point-in-time recovery (PITR); Starter provides daily snapshots on days with database activity retained for seven days; Pro provides PITR up to seven days; and Business and Enterprise provide PITR up to thirty days. These plan facts were checked against [Prisma database backups](https://www.prisma.io/docs/postgres/database/backups) and [Prisma point-in-time recovery](https://www.prisma.io/docs/postgres/database/point-in-time-recovery) on **2026-12-08**.

Accordingly, provider-managed automated backup protection and PITR are unavailable on the observed Free plan. No manual `pg_dump` artifact, verified backup timestamp, backup scope, checksum, or successful restore test has been established. A separate manual backup may or may not exist; its existence remains unknown. No verified recovery position currently exists. Do not infer that a manual backup exists.

### Remaining authoritative evidence required

The following evidence remains mandatory before migration design can reopen:

1. **Prisma provider-side Preview/Production isolation:** inspect the actual database and branch/target identifiers in Prisma Console; establish whether Preview is isolated from Production; record non-secret identifiers and observation time. Do not copy connection strings or credentials.
2. **Recovery evidence:** inspect the provider database/backup view; establish whether an independently created manual backup exists; record timestamp, scope, location, integrity evidence, and retention; and establish an acceptable recovery path. If no backup exists, the recovery gate remains unsatisfied. Do not create or restore a backup without separate authorization.
3. **Live database metadata:** obtain actual Preview and Production migration ledgers and schema inventories, then compare them with the Prisma schema and available migration artifacts.

The available connected Vercel tools expose project, integration, and resource metadata, but did not expose Prisma database branch-level metadata, SQL queries, backup listings, or restore validation. This is a capability limitation; no provider evidence is inferred to fill those gaps.

### Deployment restriction

Retain the existing Vercel restriction recorded on **2026-12-05 at 20:41:41 UTC**: “Deployment rate limited — retry in 24 hours.” Expiry of that timer is not deployment authorization. Await Vercel's response. Do not create probe commits or retry deployments without explicit authorization.

### Current decision

**BLOCKED — NOT READY FOR TEST MIGRATION DESIGN.** The owner-approved evidence exception resolves only the missing-original-SQL prerequisite for preparing a future reconciliation design. Design remains blocked until authoritative Preview/Production database branch/target separation is established, live migration and schema metadata is reconciled, an acceptable recovery position is verified, and all remaining approval gates are satisfied. No authentication schema or migration may be applied before all required gates are satisfied and the owner separately authorizes implementation.

## W1 Static Reconciliation Findings — 2026-12-12

### 1. Evidence scope

This section records a static comparison of the locally available PostgreSQL
migration SQL and `prisma/schema.prisma`, based on the inspection output
provided on 2026-12-12.

This is repository-level evidence only. It does not establish the schema,
migration history, or data state of Vercel Preview, Vercel Production, or any
other remote database.

No Prisma migration, database DDL, baseline resolution, or production
database operation was performed as part of this inspection.

### 2. PostgreSQL baseline findings

The inspected `prisma/migrations-postgresql/0_init/migration.sql`
contains the baseline tables and relationships for the application,
identity, organization, workspace, document, chat, grant, reviewer,
and audit domains.

The inspected foreign keys include:

- Document to Organization, Workspace, and ContractLensPrincipal.
- Workspace to Organization.
- Organization to its optional default Workspace.
- Session and Account to User.
- ContractLensPrincipal to User.
- Membership to Principal and Organization.
- ResourceGrant, ShareGrant, and ReviewerAssignment relationships.
- DocumentChunk, Chat, Message, Citation, and ChatDocumentSource
  relationships.

The baseline includes both CASCADE and RESTRICT referential actions.
Those actions are part of the intended data-retention and deletion
semantics and must not be changed without an explicit design review.

The supplied inspection also showed primary keys, unique indexes,
and ordinary indexes for the inspected baseline entities.

This does not constitute a complete independent verification of every
column, index, constraint, or Prisma model in the baseline.

### 3. W1 MFA migration comparison

The inspected `1_w1_mfa_foundation/migration.sql` and Prisma models
show corresponding relationships:

- MfaFactor to ContractLensPrincipal.
- MfaChallenge to ContractLensPrincipal, Session, and MfaFactor.
- MfaEvidence to MfaChallenge, ContractLensPrincipal, Session,
  and MfaFactor.

The inspected migration includes the unique principal constraint on
MfaFactor and the unique challenge constraint on MfaEvidence, together
with the displayed indexes.

The Prisma schema does not declare an Organization relation for
MfaChallenge or MfaEvidence, despite storing organizationId values.
This is an explicit absence in the inspected model, not a SQL-versus-
Prisma mismatch.

Design question requiring review: the database foreign keys do not
enforce that MfaEvidence.factorId equals the factorId associated with
its referenced MfaChallenge. Application-level validation and tests
may enforce this invariant, but the inspected foreign keys alone do not.

### 4. W1 private document object migration comparison

The inspected `2_w1_private_document_objects/migration.sql` adds
the following Document fields:

- objectReferenceId
- objectChecksum
- objectSize
- processingChecksum
- processingProvenance

These correspond to the fields shown in the inspected Document model.
The objectReferenceId uniqueness constraint is also represented
in the Prisma model.

The migration creates DocumentUploadIntent with required fields for
principal, organization, workspace, document, object identity,
idempotency, checksum, size, content type, status, and timestamps.

The Prisma DocumentUploadIntent model does not declare relations for
principalId, organizationId, workspaceId, or documentId. The supplied
SQL likewise does not create foreign keys for those four fields.

This is therefore an explicit referential-integrity design gap to
evaluate, rather than a proven migration/schema mismatch.

Before designing any constraints, the intended ownership model,
deletion semantics, legacy-row handling, and data consistency rules
must be established. No foreign keys are authorized by this finding.

### 5. Migration configuration and lineage conflict

The inspected configuration selects:

- Schema: prisma/schema.prisma
- Migration directory: prisma/migrations-postgresql
- Datasource URL source: process.env["DATABASE_URL"]

The committed `prisma/migrations/migration_lock.toml` records
provider = "sqlite".

The separate local `prisma/migrations-postgresql/migration_lock.toml`
records provider = "postgresql".

The local PostgreSQL migration ledger evidence previously supplied
records migration 20261202193528_init with checksum
c91906314dfeda8dd4485dea7f92f38ba9406e554e5c050d625c46e70a6e1234.

That checksum differs from the supplied SHA-256 for the current local
PostgreSQL 0_init/migration.sql:
9F89B74FD8C3CF39827B632326C2350A71A3306C72DCC8BBC4A7672E6397AFA.

The original SQL corresponding to the recorded checksum remains
unrecovered in the evidence examined so far.

The local ledger does not establish which migration history is
recorded by either Vercel Preview or Production. The target identity
and separation of those environments also remain unverified.

Both migration directories and their histories must be preserved
until the authoritative lineage is established.

### 6. Outstanding design and evidence questions

The following remain unresolved:

1. Recover the original SQL corresponding to the local recorded
   migration checksum, or establish its provenance through reliable
   independent evidence.
2. Establish which physical database targets are used by Preview
   and Production and whether they are separate.
3. Obtain target-specific migration histories and catalog inventories
   through approved read-only inspection.
4. Determine whether DocumentUploadIntent requires database-enforced
   relationships to Principal, Organization, Workspace, and Document.
5. Determine whether MFA evidence requires a database-enforced
   factor/challenge consistency invariant.
6. Establish how existing records, null values, duplicate values,
   orphan references, and legacy documents would be handled before
   any future DDL is designed.
7. Establish a verified backup and a successful restore exercise
   before any production migration is considered.

### 7. Safety decision

No migration is approved for application to local `contractlens`,
Vercel Preview, or Vercel Production on the basis of this evidence.

Do not run migrate deploy, migrate dev, migrate resolve, db push,
reset, schema-changing SQL, or equivalent operations against those
targets as part of this reconciliation.

Do not delete, rename, rewrite, or merge either migration history.

The local contractlens database remains excluded from migration
testing until its role and disposability are independently established.

The four existing production documents remain protected.

W1 remains PARTIALLY EVIDENCED — NOT ACCEPTED. The public HTTP 503
upload gate remains closed.