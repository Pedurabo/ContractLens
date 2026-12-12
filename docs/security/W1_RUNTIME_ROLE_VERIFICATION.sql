-- Read-only runtime-role capability check.
-- Connect using the candidate application runtime role itself. This script
-- performs SELECTs only and does not inspect application rows or secrets.
-- Expected: superuser/bypass-RLS/create-role/create-database false;
-- database CONNECT and public-schema USAGE true; database/schema CREATE false.

SELECT
  current_database() AS database_name,
  current_user AS effective_role,
  r.rolsuper AS is_superuser,
  r.rolbypassrls AS bypasses_row_level_security,
  r.rolcreaterole AS can_create_roles,
  r.rolcreatedb AS can_create_databases,
  has_database_privilege(current_user, current_database(), 'CONNECT') AS can_connect,
  has_database_privilege(current_user, current_database(), 'CREATE') AS can_create_in_database,
  has_schema_privilege(current_user, 'public', 'USAGE') AS can_use_public_schema,
  has_schema_privilege(current_user, 'public', 'CREATE') AS can_create_in_public_schema
FROM pg_roles AS r
WHERE r.rolname = current_user;

-- Capability inventory only. Review the tables and sequences against the
-- application query inventory; unexpected write access is a failure. This
-- does not prove deployed configuration uses this role.
SELECT
  n.nspname AS schema_name,
  c.relname AS object_name,
  c.relkind AS object_kind,
  has_table_privilege(current_user, c.oid, 'SELECT') AS can_select,
  has_table_privilege(current_user, c.oid, 'INSERT') AS can_insert,
  has_table_privilege(current_user, c.oid, 'UPDATE') AS can_update,
  has_table_privilege(current_user, c.oid, 'DELETE') AS can_delete,
  has_table_privilege(current_user, c.oid, 'TRUNCATE') AS can_truncate,
  has_table_privilege(current_user, c.oid, 'REFERENCES') AS can_reference,
  has_table_privilege(current_user, c.oid, 'TRIGGER') AS can_create_trigger
FROM pg_class AS c
JOIN pg_namespace AS n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relkind IN ('r', 'p')
ORDER BY c.relkind, c.relname;

SELECT
  n.nspname AS schema_name,
  c.relname AS sequence_name,
  has_sequence_privilege(current_user, c.oid, 'USAGE') AS can_use,
  has_sequence_privilege(current_user, c.oid, 'SELECT') AS can_select,
  has_sequence_privilege(current_user, c.oid, 'UPDATE') AS can_advance
FROM pg_class AS c
JOIN pg_namespace AS n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relkind = 'S'
ORDER BY c.relname;
