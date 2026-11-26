-- Ejecutar despues de completar con datos reales genero, tipoper y CI
-- de todas las personas existentes. No asigna valores inventados.
BEGIN;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM personas p
    LEFT JOIN datos d ON d.codper = p.codper
    WHERE p.genero IS NULL OR p.tipoper IS NULL OR d.ci IS NULL
  ) THEN
    RAISE EXCEPTION
      'Complete genero (F/M), tipoper (A/P) y DATOS.CI de todas las personas antes de ejecutar esta migracion';
  END IF;
END $$;

ALTER TABLE personas
  ALTER COLUMN genero SET NOT NULL,
  ALTER COLUMN tipoper SET NOT NULL;

COMMIT;