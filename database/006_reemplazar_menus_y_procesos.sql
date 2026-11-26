-- Reemplaza el catálogo de menús y procesos y define los accesos de los tres roles.
-- Ejecutar despues de database/004_datos_prueba_usuarios_roles_menus.sql.
-- Conserva personas, usuarios, contraseñas y roles; reemplaza sus asociaciones
-- de menú/proceso; admin recibe los tres roles y las otras cuentas conservan su rol respectivo.
-- También quita la asignación de rol demo anterior de abc, sin borrar esa cuenta.
BEGIN;

LOCK TABLE usuarios, roles, rolusu, menus, rolme, procesos, mepro
  IN EXCLUSIVE MODE;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM roles WHERE nombre = 'ADMINISTRADOR')
     OR NOT EXISTS (SELECT 1 FROM roles WHERE nombre = 'BIBLIOTECARIO')
     OR NOT EXISTS (SELECT 1 FROM roles WHERE nombre = 'ESTUDIANTE') THEN
    RAISE EXCEPTION 'Ejecute primero database/004_datos_prueba_usuarios_roles_menus.sql para preparar los tres roles.';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM usuarios WHERE LOWER(login) = 'admin')
     OR NOT EXISTS (SELECT 1 FROM usuarios WHERE LOWER(login) = 'bibliotecario')
     OR NOT EXISTS (SELECT 1 FROM usuarios WHERE LOWER(login) = 'estudiante') THEN
    RAISE EXCEPTION 'Se requieren las cuentas admin, bibliotecario y estudiante antes de asignar los menús.';
  END IF;
END $$;

DELETE FROM mepro;
DELETE FROM rolme;
DELETE FROM menus;
DELETE FROM procesos;

INSERT INTO menus (nombre, estado) VALUES
  ('Gestión de Seguridad', 1),
  ('Gestión de Inventario', 1),
  ('Gestión de Préstamos', 1),
  ('Búsquedas y Consultas', 1);

WITH catalogo(orden, menu_nombre, proceso_nombre, enlace) AS (
  VALUES
    (1, 'Gestión de Seguridad', 'Gestión Usuarios', '/gestionUsuarios'),
    (2, 'Gestión de Seguridad', 'Gestión Roles', '/roles'),
    (3, 'Gestión de Seguridad', 'Gestión Menús', '/menus'),
    (4, 'Gestión de Seguridad', 'Asignar Procesos a Menú', '/asignar-procesos'),
    (5, 'Gestión de Seguridad', 'Asignar Menús a Rol', '/asignar-menus'),
    (6, 'Gestión de Seguridad', 'Asignar Roles a Usuario', '/asignar-roles'),
    (7, 'Gestión de Inventario', 'Gestión Áreas', '/areas'),
    (8, 'Gestión de Inventario', 'Gestión Editoriales', '/editoriales'),
    (9, 'Gestión de Inventario', 'Gestión Tipos de Material', '/tipos'),
    (10, 'Gestión de Inventario', 'Gestión Autores', '/autores'),
    (11, 'Gestión de Inventario', 'Gestión Textos', '/textos'),
    (12, 'Gestión de Inventario', 'Gestión Ejemplares', '/ejemplares'),
    (13, 'Gestión de Préstamos', 'Gestión Préstamos', '/prestamos'),
    (14, 'Gestión de Préstamos', 'Gestión Devoluciones', '/devoluciones'),
    (15, 'Gestión de Préstamos', 'Anular Devoluciones', '/anular-devoluciones'),
    (16, 'Búsquedas y Consultas', 'Buscar Ejemplares Digitales', '/busquedas')
), procesos_nuevos AS (
  INSERT INTO procesos (nombre, enlace, estado)
  SELECT proceso_nombre, enlace, 1 FROM catalogo ORDER BY orden
  RETURNING codp, nombre, enlace
)
INSERT INTO mepro (codm, codp)
SELECT m.codm, p.codp
FROM catalogo c
JOIN menus m ON m.nombre = c.menu_nombre
JOIN procesos_nuevos p ON p.nombre = c.proceso_nombre AND p.enlace = c.enlace;

WITH accesos(rol_nombre, menu_nombre) AS (
  VALUES
    ('ADMINISTRADOR', 'Gestión de Seguridad'),
    ('ADMINISTRADOR', 'Gestión de Inventario'),
    ('ADMINISTRADOR', 'Gestión de Préstamos'),
    ('ADMINISTRADOR', 'Búsquedas y Consultas'),
    ('BIBLIOTECARIO', 'Gestión de Inventario'),
    ('BIBLIOTECARIO', 'Gestión de Préstamos'),
    ('BIBLIOTECARIO', 'Búsquedas y Consultas'),
    ('ESTUDIANTE', 'Búsquedas y Consultas')
)
INSERT INTO rolme (codr, codm)
SELECT r.codr, m.codm
FROM accesos a
JOIN roles r ON r.nombre = a.rol_nombre
JOIN menus m ON m.nombre = a.menu_nombre;

DELETE FROM rolusu ru
USING usuarios u
WHERE ru.login = u.login
  AND LOWER(u.login) IN ('admin', 'bibliotecario', 'estudiante', 'abc');

INSERT INTO rolusu (codr, login)
SELECT r.codr, u.login
FROM (VALUES
  ('ADMINISTRADOR', 'admin'),
  ('BIBLIOTECARIO', 'admin'),
  ('ESTUDIANTE', 'admin'),
  ('BIBLIOTECARIO', 'bibliotecario'),
  ('ESTUDIANTE', 'estudiante')
) AS asignaciones(rol_nombre, login)
JOIN roles r ON r.nombre = asignaciones.rol_nombre
JOIN usuarios u ON LOWER(u.login) = asignaciones.login;

DO $$
BEGIN
  IF (SELECT COUNT(*) FROM menus) <> 4
     OR (SELECT COUNT(*) FROM procesos) <> 16
     OR (SELECT COUNT(*) FROM mepro) <> 16 THEN
    RAISE EXCEPTION 'El catálogo debe quedar con 4 menús y 16 procesos asociados.';
  END IF;

  IF (SELECT COUNT(*) FROM rolme rm JOIN roles r USING (codr)
      WHERE r.nombre = 'ADMINISTRADOR') <> 4
     OR (SELECT COUNT(*) FROM rolme rm JOIN roles r USING (codr)
         WHERE r.nombre = 'BIBLIOTECARIO') <> 3
     OR (SELECT COUNT(*) FROM rolme rm JOIN roles r USING (codr)
         WHERE r.nombre = 'ESTUDIANTE') <> 1 THEN
    RAISE EXCEPTION 'La asignación de menús por rol no coincide con la configuración solicitada.';
  END IF;
END $$;

COMMIT;
