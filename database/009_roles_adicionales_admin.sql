-- Agrega los roles de bibliotecario y estudiante a la cuenta admin existente.
-- Es idempotente y conserva los roles y asignaciones de todas las demás cuentas.
BEGIN;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM usuarios WHERE LOWER(login) = 'admin') THEN
    RAISE EXCEPTION 'No existe la cuenta admin; cargue primero las cuentas de la aplicación.';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM roles WHERE nombre = 'ADMINISTRADOR')
     OR NOT EXISTS (SELECT 1 FROM roles WHERE nombre = 'BIBLIOTECARIO')
     OR NOT EXISTS (SELECT 1 FROM roles WHERE nombre = 'ESTUDIANTE') THEN
    RAISE EXCEPTION 'Faltan roles; ejecute primero database/004_datos_prueba_usuarios_roles_menus.sql.';
  END IF;
END $$;

INSERT INTO rolusu (codr, login)
SELECT r.codr, u.login
FROM roles r
CROSS JOIN usuarios u
WHERE r.nombre IN ('ADMINISTRADOR', 'BIBLIOTECARIO', 'ESTUDIANTE')
  AND LOWER(u.login) = 'admin'
ON CONFLICT DO NOTHING;

COMMIT;
