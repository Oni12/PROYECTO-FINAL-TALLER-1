-- Actualiza la ruta del proceso sin reemplazar el catálogo ni perder asignaciones.
BEGIN;

UPDATE procesos
SET enlace = '/gestionUsuarios'
WHERE nombre = 'Gestión Usuarios'
  AND enlace = '/usuarios';

COMMIT;
