SELECT jsonb_build_object(
  'database_identity',
  jsonb_build_object(
    'database', current_database(),
    'user', current_user,
    'server_address', inet_server_addr()::text,
    'server_port', inet_server_port(),
    'postgres_version', version(),
    'inspected_at', now()
  ),
  'migration_ledger',
  jsonb_build_object(
    'exists', to_regclass('public."_prisma_migrations"') IS NOT NULL
  ),
  'tables',
  (SELECT COALESCE(jsonb_agg(jsonb_build_object('schema', schemaname, 'table', tablename) ORDER BY schemaname, tablename), '[]'::jsonb)
   FROM pg_tables WHERE schemaname NOT IN ('pg_catalog', 'information_schema')),
  'columns',
  (SELECT COALESCE(jsonb_agg(jsonb_build_object('schema', table_schema, 'table', table_name, 'column', column_name, 'position', ordinal_position, 'type', data_type, 'nullable', is_nullable, 'default', column_default) ORDER BY table_schema, table_name, ordinal_position), '[]'::jsonb)
   FROM information_schema.columns WHERE table_schema NOT IN ('pg_catalog', 'information_schema')),
  'constraints',
  (SELECT COALESCE(jsonb_agg(jsonb_build_object('schema', n.nspname, 'table', c.relname, 'name', con.conname, 'type', con.contype, 'definition', pg_get_constraintdef(con.oid)) ORDER BY n.nspname, c.relname, con.conname), '[]'::jsonb)
   FROM pg_constraint con JOIN pg_class c ON c.oid = con.conrelid JOIN pg_namespace n ON n.oid = c.relnamespace
   WHERE n.nspname NOT IN ('pg_catalog', 'information_schema')),
  'indexes',
  (SELECT COALESCE(jsonb_agg(jsonb_build_object('schema', schemaname, 'table', tablename, 'index', indexname, 'definition', indexdef) ORDER BY schemaname, tablename, indexname), '[]'::jsonb)
   FROM pg_indexes WHERE schemaname NOT IN ('pg_catalog', 'information_schema')),
  'row_level_security',
  (SELECT COALESCE(jsonb_agg(jsonb_build_object('schema', n.nspname, 'table', c.relname, 'enabled', c.relrowsecurity, 'forced', c.relforcerowsecurity) ORDER BY n.nspname, c.relname), '[]'::jsonb)
   FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
   WHERE c.relkind IN ('r', 'p') AND n.nspname NOT IN ('pg_catalog', 'information_schema')),
  'policies',
  (SELECT COALESCE(jsonb_agg(jsonb_build_object('schema', schemaname, 'table', tablename, 'policy', policyname, 'command', cmd, 'roles', roles, 'using', qual, 'check', with_check) ORDER BY schemaname, tablename, policyname), '[]'::jsonb)
   FROM pg_policies WHERE schemaname NOT IN ('pg_catalog', 'information_schema')),
  'triggers',
  (SELECT COALESCE(jsonb_agg(jsonb_build_object('schema', trigger_schema, 'table', event_object_table, 'trigger', trigger_name, 'event', event_manipulation, 'timing', action_timing, 'statement', action_statement) ORDER BY trigger_schema, event_object_table, trigger_name), '[]'::jsonb)
   FROM information_schema.triggers WHERE trigger_schema NOT IN ('pg_catalog', 'information_schema'))
) AS read_only_inspection;
