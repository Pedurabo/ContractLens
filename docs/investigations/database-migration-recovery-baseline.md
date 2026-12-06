# ContractLens — Database, Migration and Recovery Investigation Record

**Record date:** 2026-12-06  
**Repository:** `Pedurabo/ContractLens`  
**Evidence branch:** `docs/database-migration-investigation`  
**Status:** Read-only investigation; baseline incomplete; implementation blocked  
**Purpose:** Preserve established findings and prevent repeated requests for evidence already supplied.

## 1. Scope and authority

This record consolidates the information already supplied by the project owner and the evidence inspected during the read-only investigation. It is a documentation-only record.

The following restrictions remain in force:

- P0 remains frozen. This record does not unfreeze P0.
- No application code, dependency, Prisma schema, migration, database, deployment, environment-variable, provider configuration, or production changes are authorized by this record.
- No migration, schema push, database write, backup creation, backup restoration, deployment, or Vercel retry is authorized.
- Do not expose or copy credentials, connection strings, contract contents, or customer records into this investigation.
- Vercel's deployment rate-limit restriction remains separate and must not be overridden by this investigation.
- Authentication and tenant-isolation implementation must not begin until the migration, live schema, environment-isolation, and recovery gates below are satisfied.

The project sequence remains: establish a safe database/migration baseline; complete the required local Next.js compatibility review; then implement Better Auth core authentication and tenant isolation. SSO and SCIM follow later.

## 2. Executive status

| Investigation area | Current finding | Evidence status |
|---|---|---|
| Production database provider | Project documentation identifies PostgreSQL / Prisma Postgres | Repository evidence |
| Vercel database resource | One Prisma Postgres resource is connected to the `contract-lens` project | Live Vercel resource metadata and UI |
| Preview vs Production | Both environments are attached to that same Vercel resource; whether they resolve to separate database branches/targets is not established | Live resource metadata; target-level confirmation pending |
| Prisma migration history | Live `public._prisma_migrations` has not been inspected | Unknown |
| Live PostgreSQL schema | Tables, columns, constraints, foreign keys, and indexes have not been inventoried | Unknown |
| Repository migration baseline | Only committed initial migration uses SQLite-style SQL; migration lock declares SQLite | Repository evidence |
| Live migration reconciliation | Whether the SQLite migration was ever applied, or how live PostgreSQL was provisioned, is not established | Unknown |
| Manual backups | Provider backup view has not been inspected | Unknown |
| Automated backups / PITR | Prior planning evidence indicates the resource is on the Free plan without automated backups or PITR; current provider backup capabilities and any manual backup still require direct confirmation | Planning evidence; provider confirmation pending |
| Authentication readiness | Blocked pending the above evidence and a migration-safe reconciliation plan | Decision |

**Important interpretation:** A single Vercel resource connected to both Preview and Production does not, by itself, prove that both environments use the same database branch or underlying data. Conversely, it does not prove isolation. Do not report either conclusion until the provider's target/branch metadata is checked.

## 3. Live Vercel resource evidence

The Vercel resource page inspected during this investigation was:

https://vercel.com/perdurabo/contract-lens/integrations/prisma/icfg_g7cfHWvGVJc5c6gChbpPbjtI/resources/storage/store_zqfZHm85jaa4LkAB/guides

Observed metadata:

- Provider: Prisma Postgres.
- Resource name: `prisma-postgres-champagne-prism`.
- Resource status: Available.
- Plan displayed: Free.
- Connected Vercel project: `contract-lens`.
- Connected environments shown: Preview and Production.
- Region metadata shown: `iad1`.
- One resource was found for the project in the inspected Vercel resource metadata.

The resource page provides an **Open in Prisma Postgres** link. The provider console must be used to inspect database branch/target configuration and the Backups view. Avoid opening the data browser or querying application rows.

No database credentials, connection strings, or secret values are recorded here.

## 4. Repository evidence inspected on `main`

The following repository files were inspected. Their SHAs are retained to make the evidence traceable to the inspected revision.

| File | Blob SHA | Finding |
|---|---|---|
| `README.md` | `d9147d60f2029376305f954b00ee4d4498567725` | Documents PostgreSQL / Prisma Postgres for production and describes PostgreSQL-backed application data |
| `lib/prisma.ts` | `ee00cb5598844a87daaa8fc15892806c0e1dd841` | Uses `PrismaPg` from `@prisma/adapter-pg` and requires `DATABASE_URL` |
| `prisma/schema.prisma` | `addf11df95b5a87afa8b509074d14f16be960f79` | Declares PostgreSQL datasource; contains Document, DocumentChunk, Chat, Message, and Citation models |
| `prisma7.config.ts` | `831a20fa83a22b5b1735aa34a78ec276f7c05e4c` | Configures Prisma schema and migrations directory and uses `DATABASE_URL` |
| `package.json` | `91339394e6cdd7a420d423638c5efb83b2fce200` | Next.js 16.3.6, React 19.2.8, Prisma packages in the 7.10.0 range; no Better Auth dependency was present in this inspected revision |
| `prisma/migrations/migration_lock.toml` | `2a5a44419d4f3670b4e8716bf276377e3c696134` | Declares `provider = "sqlite"` |
| `prisma/migrations/20260924063744_init/migration.sql` | `42d14e2941e5bb4b13b48c4ec8d57379f1030881` | Initial migration contains SQLite-style SQL and creates the five application models and associated indexes/foreign keys |

### 4.1 Schema model inventory in the inspected Prisma schema

- `Document`
- `DocumentChunk`
- `Chat`
- `Message`
- `Citation`

The inspected schema contains no user, account, session, tenant, membership, or role models. This is a repository snapshot finding, not a claim about the live PostgreSQL database.

### 4.2 Migration mismatch requiring reconciliation

The repository's current Prisma datasource and runtime adapter are PostgreSQL-oriented, while the committed migration lock and sole initial migration are SQLite-oriented.

This is a material migration-governance discrepancy. It must not be resolved by guessing, editing migration history, running `migrate dev`, `migrate deploy`, `db push`, or applying a replacement migration against a live database.

The presence of a committed migration file does not establish that it was applied to Preview or Production. There is currently no evidence in this record that it was applied to either environment, nor evidence that it was never applied.

## 5. Live database checks still outstanding

The following checks are read-only and must return metadata only.

### 5.1 Migration history

Check whether `public._prisma_migrations` exists. If it does, inspect only migration name and lifecycle timestamps/status fields, for example:

```sql
SELECT to_regclass('public._prisma_migrations') AS migration_table;
```

If present:

```sql
SELECT migration_name, started_at, finished_at, rolled_back_at, applied_steps_count
FROM public._prisma_migrations
ORDER BY started_at, migration_name;
```

Do not infer migration state from repository files alone.

### 5.2 PostgreSQL schema inventory

Inventory user-defined tables and columns using `information_schema.columns`; constraints and key relationships using `information_schema.table_constraints` and `information_schema.key_column_usage`; and indexes using `pg_indexes`.

Compare the resulting metadata with the current Prisma schema. Record missing, additional, renamed, type-mismatched, nullable/default-mismatched, constraint-mismatched, and index-mismatched objects.

Do not select application data or inspect contract/customer rows.

### 5.3 Preview / Production target separation

In the Prisma Postgres provider console, inspect environment/branch/target metadata for both Vercel environments. Record only non-secret identifiers or human-readable branch names sufficient to establish whether the targets are distinct. Never copy connection strings or credentials.

### 5.4 Backup and recovery

Inspect the provider's Backups view without creating, restoring, deleting, or modifying a backup. Record whether a manual backup exists, its timestamp, scope, and any displayed restore/retention metadata. Do not claim recoverability until a suitable backup and restoration path are evidenced.

## 6. Next.js compatibility review

A required local Next.js compatibility review remains part of the approved pre-implementation sequence. It is separate from the live database checks. The local working copy is `D:\\2026 projects\\ContractLens-Current`; it is inspection-only unless separately authorized.

The Anna integration folder is `D:\\2026 projects\\ContractLens-Anna`. Do not alter it as part of this database investigation.

## 7. Authentication and tenant-isolation gate

Better Auth core authentication and tenant isolation remain planned, not implemented or approved for immediate execution.

Before implementation, all of the following must be established:

1. Preview and Production database target/branch separation is explicitly understood and documented.
2. Live PostgreSQL migration history is inspected and reconciled with repository migration files.
3. Live PostgreSQL tables, columns, constraints, foreign keys, and indexes are inventoried and reconciled with Prisma.
4. Backup/recovery position is known and an acceptable recovery path is evidenced.
5. A migration-safe implementation plan is prepared that does not rewrite or falsify existing migration history.
6. The required local Next.js compatibility review is complete.

No authentication schema or migration may be applied before these gates are satisfied and the owner separately authorizes implementation.

## 8. Vercel deployment restriction

A Vercel deployment rejection was recorded on 2026-12-05 at 20:41:41 UTC:

`Deployment rate limited — retry in 24 hours.`

The restriction was still within its stated window at the last recorded check on 2026-12-06. Expiry of the timer does not itself authorize a deployment retry. Follow the owner's existing instruction to await Vercel's response; do not create probe commits or retry deployments without explicit authorization.

## 9. Investigation log

| Date | Activity | Result |
|---|---|---|
| 2026-12-06 | Inspected Vercel project/resource metadata and the visible Prisma Postgres resource page | One resource connected to Preview and Production; underlying branch/target separation unresolved |
| 2026-12-06 | Reviewed repository files on `main` listed above | PostgreSQL runtime/schema configuration conflicts with SQLite migration lock and initial migration |
| 2026-12-06 | Checked available connected tools for direct SQL/database and provider backup inspection | No direct SQL query or backup inspection capability was available through the connected tools |
| 2026-12-06 | Prepared read-only metadata inspection requirements | No SQL executed; no database or provider state changed |
| 2026-12-06 | Owner authorized a documentation-only GitHub record | This record created on a dedicated documentation branch; no application or infrastructure changes |

## 10. Resume instructions — do not repeat completed work

On resumption, treat Sections 3 and 4 as the existing evidence baseline. Do not ask the owner to resupply the repository facts, Vercel resource facts, project paths, or the migration mismatch already recorded here.

Resume only with the outstanding evidence in Sections 5.1–5.4. If the owner has already supplied those results in a later conversation, retrieve and reconcile that evidence rather than requesting it again.

After the live metadata is available, update this record with:
- exact evidence source and observation date;
- Preview and Production target/branch relationship;
- migration history result;
- actual schema inventory and Prisma reconciliation;
- manual backup/recovery finding;
- resulting blockers and next authorized action.

Keep facts, inferences, and unknowns clearly separated. Never convert an unknown into a negative finding.

---

**Change boundary:** Documentation only. No application source, dependencies, Prisma schema, migrations, database contents, environment variables, provider settings, or deployment configuration were changed.
