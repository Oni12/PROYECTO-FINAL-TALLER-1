-- 016: estado logico de los textos de la pantalla B-10.
-- 1 = activo, 0 = dado de baja. Las bases nuevas ya crean la columna en 010,
-- por eso este ajuste es idempotente.
ALTER TABLE textos ADD COLUMN IF NOT EXISTS estado INTEGER NOT NULL DEFAULT 1;

CREATE INDEX IF NOT EXISTS ix_textos_estado ON textos (estado);
