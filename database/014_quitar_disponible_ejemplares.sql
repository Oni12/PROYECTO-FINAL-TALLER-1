-- Quita el atributo "disponible" de los ejemplares.
-- La disponibilidad de prestamo dejo de usarse en frontend y backend.
ALTER TABLE ejemplares DROP COLUMN IF EXISTS disponible;
