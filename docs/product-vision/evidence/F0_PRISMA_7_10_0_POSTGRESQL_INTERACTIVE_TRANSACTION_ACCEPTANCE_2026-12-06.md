# F0 Prisma 7.10.0 / PostgreSQL interactive-transaction acceptance — 2026-12-06

**Result: PASS.** The exact ContractLens-installed Prisma 7.10.0 + `@prisma/adapter-pg` 7.10.0 stack successfully executed native PostgreSQL interactive transaction commit and rollback against a separately created disposable PostgreSQL 17 database.

## Scope and environment

- Repository working directory: `D:\\2026 projects\\ContractLens-Current`.
- Locked application toolchain previously verified from the local lockfile and installed dependency tree: `prisma@7.10.0`, `@prisma/client@7.10.0`, `@prisma/adapter-pg@7.10.0`, `pg@8.23.0`.
- Node.js: `v22.17.0`.
- Database engine: PostgreSQL 17.
- Disposable cluster data directory: `C:\\Users\\HP\\AppData\\Local\\ContractLens-F0-Postgres17-Disposable\\data`.
- Disposable cluster listener: `127.0.0.1:55432` only.
- Synthetic database: `contractlens_f0_tx_test`.
- Test role: `f0_test_admin`.
- Credentials were entered interactively by the owner, were not supplied to the assistant or recorded in this evidence, and the temporary `DATABASE_URL` environment variable was removed after execution.
- The pre-existing PostgreSQL Windows service on port 5433 and its data directory were not used or modified.
- No ContractLens customer data, application schema, migration history, Preview database or Production database was accessed.

## Executed acceptance checks

The owner executed the test from PowerShell using the actual generated Prisma client at `src/generated/prisma/client.ts` and the application's `PrismaPg` driver adapter. Node's native TypeScript stripping and a narrowly scoped extension-resolution hook were used to load the generated TypeScript ESM client. The test instantiated `PrismaClient({ adapter })`, called `$connect()`, and then performed database-backed operations.

| Check | Observed result |
|---|---|
| Prisma client + PrismaPg connection to disposable PostgreSQL database | PASS |
| Create disposable transaction-probe table | PASS |
| Interactive transaction inserting `commit-001` commits | PASS |
| Interactive transaction inserting `rollback-001` throws the deliberate rollback sentinel and rolls back | PASS |
| Follow-up query returns exactly the committed row and no rolled-back row | PASS |
| Disposable probe table dropped | PASS |
| Node process exit code | `0` |

The owner-provided terminal output included:

```text
PASS: Prisma client connected through PrismaPg.
PASS: Prisma interactive transaction committed.
PASS: Prisma interactive transaction rolled back.
PASS: Database verification confirms commit persisted and rollback did not.
F0_RESULT=PASS
PASS: Disposable probe table cleaned up.
Prisma transaction test exit code: 0
```

## Acceptance conclusion

**The F0 exact-stack native interactive-transaction compatibility gate is COMPLETE / PASS.** The ContractLens-locked Prisma 7.10.0 PostgreSQL adapter stack demonstrated both commit and rollback semantics against an independently isolated disposable PostgreSQL database.

The test establishes the transaction capability required by Better Auth's Prisma adapter/SCIM integration path at the Prisma driver-adapter level. It does **not** constitute an end-to-end Better Auth or SCIM integration test, does not enable SCIM, and does not authorise authentication implementation.

## Remaining boundary

The PostgreSQL runtime/schema versus SQLite migration lock/initial SQL inconsistency remains unresolved under the existing P0 freeze. This remains the outstanding F0/P0 implementation blocker. Do not inspect customer records, access the existing PostgreSQL service, reconcile or apply migrations, install packages, change application source/schema, enable SCIM, alter environments/secrets, connect providers, deploy, or touch production resources without the separately required authorisation and safe migration decision.

P1-A Design 1.0 remains APPROVED / CLOSED. Overall P1 Enterprise Foundations remains IN PROGRESS. This evidence closes only the exact-stack Prisma/PostgreSQL interactive-transaction acceptance milestone.
