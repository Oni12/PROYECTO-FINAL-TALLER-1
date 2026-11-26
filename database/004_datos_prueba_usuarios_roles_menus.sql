-- Datos de prueba para la aplicacion de biblioteca.
-- Ejecutar despues de 002_modelo_roles_menus_procesos.sql.
-- bibliotecario y estudiante usan la clave 123 codificada con BCrypt; admin conserva sus datos previos.
-- Reemplaza las cuentas indicadas y el catálogo completo de menús/procesos;
-- verifica colisiones antes de escribir y conserva los demás datos personales.
BEGIN;

LOCK TABLE personas, datos, usuarios, roles, rolusu, menus, rolme, procesos, mepro
  IN EXCLUSIVE MODE;

CREATE TEMPORARY TABLE demo_users (
  login VARCHAR(15) PRIMARY KEY,
  nombre VARCHAR(60) NOT NULL,
  ap VARCHAR(40),
  am VARCHAR(40),
  ci INTEGER NOT NULL UNIQUE,
  genero VARCHAR(1) NOT NULL,
  tipoper VARCHAR(1) NOT NULL
) ON COMMIT DROP;

INSERT INTO demo_users (login, nombre, ap, am, ci, genero, tipoper) VALUES
  ('bibliotecario',  'Maria Elena',   'Torres',  NULL,        444555, 'F', 'A'),
  ('estudiante',     'Carlos Alberto','Gomez',   NULL,        777888, 'M', 'P');

CREATE TEMPORARY TABLE demo_processes (
  menu_nombre VARCHAR(40) NOT NULL,
  proceso_nombre VARCHAR(40) NOT NULL,
  enlace VARCHAR(60) NOT NULL,
  orden SMALLINT NOT NULL,
  PRIMARY KEY (menu_nombre, proceso_nombre, enlace)
) ON COMMIT DROP;

INSERT INTO demo_processes (menu_nombre, proceso_nombre, enlace, orden) VALUES
  ('Gestión de Seguridad', 'Gestión Usuarios', '/gestionUsuarios', 1),
  ('Gestión de Seguridad', 'Gestión Roles', '/roles', 2),
  ('Gestión de Seguridad', 'Gestión Menús', '/menus', 3),
  ('Gestión de Seguridad', 'Asignar Procesos a Menú', '/asignar-procesos', 4),
  ('Gestión de Seguridad', 'Asignar Menús a Rol', '/asignar-menus', 5),
  ('Gestión de Seguridad', 'Asignar Roles a Usuario', '/asignar-roles', 6),
  ('Gestión de Inventario', 'Gestión Áreas', '/areas', 7),
  ('Gestión de Inventario', 'Gestión Editoriales', '/editoriales', 8),
  ('Gestión de Inventario', 'Gestión Tipos de Material', '/tipos', 9),
  ('Gestión de Inventario', 'Gestión Autores', '/autores', 10),
  ('Gestión de Inventario', 'Gestión Textos', '/textos', 11),
  ('Gestión de Inventario', 'Gestión Ejemplares', '/ejemplares', 12),
  ('Gestión de Préstamos', 'Gestión Préstamos', '/prestamos', 13),
  ('Gestión de Préstamos', 'Gestión Devoluciones', '/devoluciones', 14),
  ('Gestión de Préstamos', 'Anular Devoluciones', '/anular-devoluciones', 15),
  ('Búsquedas y Consultas', 'Buscar Ejemplares Digitales', '/busquedas', 16);

CREATE TEMPORARY TABLE demo_user_roles (
  login VARCHAR(15) NOT NULL,
  codr INTEGER NOT NULL,
  PRIMARY KEY (login, codr)
) ON COMMIT DROP;

INSERT INTO demo_user_roles (login, codr) VALUES
  ('admin', 1),
  ('admin', 2),
  ('admin', 3),
  ('bibliotecario', 2),
  ('estudiante', 3);

CREATE TEMPORARY TABLE demo_role_menus (
  codr INTEGER NOT NULL,
  menu_nombre VARCHAR(40) NOT NULL,
  PRIMARY KEY (codr, menu_nombre)
) ON COMMIT DROP;

INSERT INTO demo_role_menus (codr, menu_nombre) VALUES
  (1, 'Gestión de Seguridad'),
  (1, 'Gestión de Inventario'),
  (1, 'Gestión de Préstamos'),
  (1, 'Búsquedas y Consultas'),
  (2, 'Gestión de Inventario'),
  (2, 'Gestión de Préstamos'),
  (2, 'Búsquedas y Consultas'),
  (3, 'Búsquedas y Consultas');

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM roles
    WHERE codr = 1 AND UPPER(nombre) NOT IN ('ADMIN', 'ADMINISTRADOR')
  ) OR EXISTS (
    SELECT 1 FROM roles
    WHERE codr = 2 AND UPPER(nombre) NOT IN ('USER', 'BIBLIOTECARIO')
  ) OR EXISTS (
    SELECT 1 FROM roles
    WHERE codr = 3 AND UPPER(nombre) <> 'ESTUDIANTE'
  ) THEN
    RAISE EXCEPTION 'Los CODR 1, 2 o 3 ya pertenecen a roles distintos; revise ROLES antes de cargar los datos de prueba.';
  END IF;

  IF EXISTS (SELECT 1 FROM roles WHERE UPPER(nombre) = 'ADMINISTRADOR' AND codr <> 1)
     OR EXISTS (SELECT 1 FROM roles WHERE UPPER(nombre) = 'BIBLIOTECARIO' AND codr <> 2)
     OR EXISTS (SELECT 1 FROM roles WHERE UPPER(nombre) = 'ESTUDIANTE' AND codr <> 3) THEN
    RAISE EXCEPTION 'Uno de los nombres de rol solicitados ya tiene otro CODR; revise ROLES antes de cargar los datos de prueba.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM usuarios u
    JOIN demo_users d ON LOWER(u.login) = d.login
    WHERE u.login <> d.login
  ) THEN
    RAISE EXCEPTION 'Hay logins con mayusculas/minusculas distintas que chocan con las cuentas de prueba; normalicelos primero.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM rolusu ru
    JOIN roles r USING (codr)
    WHERE ((r.codr = 1 AND LOWER(r.nombre) = 'admin')
        OR (r.codr = 2 AND LOWER(r.nombre) = 'user'))
      AND LOWER(ru.login) NOT IN ('admin', 'bibliotecario', 'estudiante', 'abc')
  ) THEN
    RAISE EXCEPTION 'Hay usuarios ajenos a la lista asignados a los roles heredados admin/user; reasignelos antes de convertir CODR 1 y 2.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM datos d
    JOIN demo_users wanted ON wanted.ci = d.ci
    LEFT JOIN usuarios u ON u.codper = d.codper
    WHERE LOWER(COALESCE(u.login, '')) <> wanted.login
  ) THEN
    RAISE EXCEPTION 'Una CI de prueba ya pertenece a otra persona; resuelva el conflicto antes de cargar los datos.';
  END IF;
END $$;

-- Conserva los datos previos de admin; solo completa el apellido materno historico si faltaba.
UPDATE personas p
SET am = 'Torrez'
FROM usuarios u
WHERE u.login = 'admin' AND u.codper = p.codper AND p.am IS NULL;
UPDATE roles SET nombre = 'ADMINISTRADOR', estado = 1 WHERE codr = 1;
UPDATE roles SET nombre = 'BIBLIOTECARIO', estado = 1 WHERE codr = 2;
INSERT INTO roles (codr, nombre, estado) VALUES
  (1, 'ADMINISTRADOR', 1),
  (2, 'BIBLIOTECARIO', 1),
  (3, 'ESTUDIANTE', 1)
ON CONFLICT (codr) DO UPDATE SET nombre = EXCLUDED.nombre, estado = 1;

CREATE TEMPORARY TABLE demo_person_map (
  login VARCHAR(15) PRIMARY KEY,
  codper INTEGER NOT NULL UNIQUE
) ON COMMIT DROP;

INSERT INTO demo_person_map (login, codper)
SELECT d.login, u.codper
FROM demo_users d
JOIN usuarios u ON LOWER(u.login) = d.login;

WITH pending AS (
  SELECT d.login, ROW_NUMBER() OVER (ORDER BY d.login)::BIGINT AS row_num
  FROM demo_users d
  WHERE NOT EXISTS (SELECT 1 FROM usuarios u WHERE LOWER(u.login) = d.login)
), last_person AS (
  SELECT COALESCE(MAX(codper), 0)::BIGINT AS codper FROM personas
)
INSERT INTO demo_person_map (login, codper)
SELECT pending.login, (last_person.codper + pending.row_num)::INTEGER
FROM pending CROSS JOIN last_person;

INSERT INTO personas (codper, nombre, ap, am, genero, estado, tipoper)
SELECT person_map.codper, demo.nombre, demo.ap, demo.am, demo.genero, 1, demo.tipoper
FROM demo_person_map person_map
JOIN demo_users demo USING (login)
WHERE NOT EXISTS (
  SELECT 1 FROM personas p WHERE p.codper = person_map.codper
);

UPDATE personas p
SET nombre = demo.nombre,
    ap = demo.ap,
    am = demo.am,
    genero = demo.genero,
    estado = 1,
    tipoper = demo.tipoper
FROM demo_person_map person_map
JOIN demo_users demo USING (login)
WHERE p.codper = person_map.codper;

INSERT INTO datos (ci, codper)
SELECT demo.ci, person_map.codper
FROM demo_users demo
JOIN demo_person_map person_map USING (login)
ON CONFLICT (codper) DO UPDATE SET ci = EXCLUDED.ci;

-- Completa genero, tipoper y CI de 'admin' cuando faltan (por ejemplo en una
-- base nueva creada con 001). Nunca sobrescribe datos reales ya registrados.
UPDATE personas p
SET genero = COALESCE(p.genero, 'M'),
    tipoper = COALESCE(p.tipoper, 'A')
FROM usuarios u
WHERE u.codper = p.codper
  AND u.login = 'admin'
  AND (p.genero IS NULL OR p.tipoper IS NULL);

INSERT INTO datos (ci, codper)
SELECT 111522, p.codper
FROM personas p
JOIN usuarios u ON u.codper = p.codper
WHERE u.login = 'admin'
  AND NOT EXISTS (SELECT 1 FROM datos d WHERE d.codper = p.codper)
  AND NOT EXISTS (SELECT 1 FROM datos d WHERE d.ci = 111522);

-- BCryptPasswordEncoder, strength 10, clave de texto "123".
INSERT INTO usuarios (login, passwd, estado, codper)
SELECT person_map.login,
       '$2a$10$pVDxbYfWRvfQ0nrHDV/GUu83NxMfjI07NTnipD94sS7ECvcbGems2',
       1,
       person_map.codper
FROM demo_person_map person_map
ON CONFLICT (login) DO UPDATE
SET passwd = EXCLUDED.passwd,
    estado = 1,
    codper = EXCLUDED.codper;

-- Reemplaza los menús y procesos anteriores por el catálogo solicitado.
-- Conserva usuarios, personas, contraseñas y roles.
DELETE FROM mepro;
DELETE FROM rolme;
DELETE FROM menus;
DELETE FROM procesos;

INSERT INTO menus (nombre, estado)
SELECT menu_nombre, 1
FROM demo_processes
GROUP BY menu_nombre
ORDER BY MIN(orden)
ON CONFLICT (nombre) DO UPDATE SET estado = 1;

INSERT INTO procesos (nombre, enlace, estado)
SELECT demo.proceso_nombre, demo.enlace, 1
FROM demo_processes demo
ORDER BY demo.orden;

UPDATE procesos p
SET estado = 1
FROM demo_processes demo
WHERE p.nombre = demo.proceso_nombre AND p.enlace = demo.enlace;

DELETE FROM mepro mp
USING menus m
WHERE mp.codm = m.codm
  AND m.nombre IN (SELECT DISTINCT menu_nombre FROM demo_processes);

INSERT INTO mepro (codm, codp)
SELECT m.codm, p.codp
FROM demo_processes demo
JOIN menus m ON m.nombre = demo.menu_nombre
JOIN procesos p ON p.nombre = demo.proceso_nombre AND p.enlace = demo.enlace
ON CONFLICT DO NOTHING;

DELETE FROM rolme WHERE codr IN (1, 2, 3);
INSERT INTO rolme (codr, codm)
SELECT demo.codr, m.codm
FROM demo_role_menus demo
JOIN menus m ON m.nombre = demo.menu_nombre
ON CONFLICT DO NOTHING;

DELETE FROM rolusu ru
USING demo_user_roles demo
WHERE LOWER(ru.login) = demo.login;

-- Revoca el rol de prueba que antes se asignaba a abc, sin eliminar la cuenta.
DELETE FROM rolusu WHERE LOWER(login) = 'abc';

INSERT INTO rolusu (codr, login)
SELECT demo_user_roles.codr, demo_user_roles.login
FROM demo_user_roles
ON CONFLICT DO NOTHING;

SELECT setval(pg_get_serial_sequence('roles', 'codr'), GREATEST((SELECT MAX(codr) FROM roles), 1), true);
SELECT setval(pg_get_serial_sequence('menus', 'codm'), GREATEST((SELECT MAX(codm) FROM menus), 1), true);
SELECT setval(pg_get_serial_sequence('procesos', 'codp'), GREATEST((SELECT MAX(codp) FROM procesos), 1), true);

COMMIT;
