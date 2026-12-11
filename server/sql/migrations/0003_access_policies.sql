-- 0003 · Acceso de mínimo privilegio (Supabase).
-- RLS activado en todas las tablas: con la API de datos de Supabase (roles anon/authenticated) no se ve nada.
-- El servidor usa el rol «hdp_app» (sin herencia, sin DDL) y solo él tiene política de acceso.
-- El rol y su contraseña se crean a mano, fuera del repositorio (ver README · Despliegue):
--   CREATE ROLE hdp_app LOGIN NOINHERIT PASSWORD '…';
--   ALTER ROLE hdp_app SET search_path = hdp; ALTER ROLE hdp_app SET statement_timeout = '8s';
-- Si el rol no existe (desarrollo local con PGlite), solo se activa RLS.
DO $$
DECLARE
  t text;
  has_app boolean := EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'hdp_app');
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'hdp' AND tablename <> 'schema_migrations' LOOP
    EXECUTE format('ALTER TABLE hdp.%I ENABLE ROW LEVEL SECURITY', t);
    IF has_app THEN
      EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON hdp.%I TO hdp_app', t);
      IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'hdp' AND tablename = t AND policyname = 'hdp_app_all') THEN
        EXECUTE format('CREATE POLICY hdp_app_all ON hdp.%I FOR ALL TO hdp_app USING (true) WITH CHECK (true)', t);
      END IF;
    END IF;
  END LOOP;
  IF has_app THEN
    GRANT USAGE ON SCHEMA hdp TO hdp_app;
    GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA hdp TO hdp_app;
    -- El servidor comprueba al arrancar que el esquema está al día (solo lectura).
    GRANT SELECT ON hdp.schema_migrations TO hdp_app;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'hdp' AND tablename = 'schema_migrations' AND policyname = 'hdp_app_read') THEN
      CREATE POLICY hdp_app_read ON hdp.schema_migrations FOR SELECT TO hdp_app USING (true);
    END IF;
  END IF;
  ALTER TABLE hdp.schema_migrations ENABLE ROW LEVEL SECURITY;
  -- Nada para los roles de la API pública de Supabase (si existen).
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON ALL TABLES IN SCHEMA hdp FROM anon, authenticated;
    REVOKE USAGE ON SCHEMA hdp FROM anon, authenticated;
  END IF;
END
$$;
