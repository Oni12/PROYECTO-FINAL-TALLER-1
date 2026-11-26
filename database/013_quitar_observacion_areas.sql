-- Quita el atributo "observaciones" del catalogo de areas.
-- El campo dejo de usarse en frontend y backend.
ALTER TABLE areas DROP COLUMN IF EXISTS observacion;
