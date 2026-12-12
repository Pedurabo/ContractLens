# W1 production read-only inspection guide

## Target identity supplied by the owner

The supplied Console view showed:

- Workspace: `PerduraboFree`
- Project: `prisma-postgres-champagne-prism`
- Database ID: `mp2zhagszcvw6nsjviz4jkc9`
- Branch: `main`
- Branch ID: `br_vy6vk0ftv5x9a0x37ao7e6p5`
- The project showed one active branch and no deployments.
- The Backups page showed **No Backups Available**.

These are target details supplied by the owner, not inspection results. Preview/Production isolation remains unverified.

## Run the inspection in Prisma Studio

1. Open Prisma Studio for this project and select the `main` branch. Verify the target identity above in the Console.
2. Open Studio's SQL editor.
3. Open `docs/security/W1_PRODUCTION_READ_ONLY_INSPECTION.sql` in a text editor and copy the entire file into the Studio SQL editor.
4. Execute it as one inspection batch, retaining the opening `BEGIN TRANSACTION READ ONLY` and final `ROLLBACK`.
5. If Studio does not permit multiple statements in one execution, use its supported batch execution feature. Do not split the task into separate manually prepared inspection requests.

The batch reports database identity, migration-ledger presence, public schema metadata, and summary counts. It does not select application table rows.

## Capture and export complete results

Capture or export every result set: identity, ledger presence, object inventory, columns, constraints, indexes, RLS status, policies, triggers, and summary. Use Studio's result export/download control if available, retaining headers and all rows. If results appear in separate panes or pages, export each set and retain them together in execution order. Do not omit empty result sets or truncate long definitions. Retain a screenshot showing the selected `main` branch and execution context without exposing credentials. Record any execution error verbatim after removing secrets.

Do not claim inspection results until the owner has executed the SQL and captured the complete result sets.

## Optional migration ledger query

The batch checks only whether `public."_prisma_migrations"` exists. If the result confirms it exists, this optional query may be run in the supported SQL editor batch:

```sql
SELECT migration_name, checksum, started_at, finished_at, rolled_back_at, applied_steps_count
FROM public."_prisma_migrations"
ORDER BY started_at NULLS FIRST, migration_name;
```

If the relation is absent, skip this optional query; the batch already reports absence. Do not execute it blindly when the table is absent.

## Safety and acceptance status

- The SQL is read-only and must not be used to apply migrations.
- Never share connection strings, credentials, contract contents, or customer data.
- Preview/Production isolation remains unverified; the Console view showed no available backups.
- W1 acceptance remains blocked, and the HTTP 503 upload gate remains closed.
