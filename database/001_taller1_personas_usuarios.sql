-- Primera entrega de Taller I: modelo mínimo de autenticación.
-- PostgreSQL 17+ | Ejecutar conectado a la base de datos biblioteca.
-- Este script es intencionalmente destructivo y deja únicamente dos tablas.

BEGIN;

-- 1. Limpieza explícita de objetos del prototipo anterior.
DROP TABLE IF EXISTS estudiantes CASCADE;
DROP TABLE IF EXISTS libros CASCADE;
DROP TABLE IF EXISTS prestamos CASCADE;
DROP TABLE IF EXISTS devoluciones CASCADE;
DROP TABLE IF EXISTS inventario CASCADE;
DROP TABLE IF EXISTS categorias CASCADE;
DROP TABLE IF EXISTS autores CASCADE;
DROP TABLE IF EXISTS editoriales CASCADE;
DROP TABLE IF EXISTS usuario_rol CASCADE;
DROP TABLE IF EXISTS rol_proceso CASCADE;
DROP TABLE IF EXISTS proceso CASCADE;
DROP TABLE IF EXISTS menu CASCADE;
DROP TABLE IF EXISTS rol CASCADE;
DROP TABLE IF EXISTS usuario CASCADE;
DROP TABLE IF EXISTS personal CASCADE;
DROP TABLE IF EXISTS usuarios CASCADE;
DROP TABLE IF EXISTS personas CASCADE;

-- Salvaguarda para cualquier tabla pública no contemplada en la lista anterior.
DO $$
DECLARE
  tabla RECORD;
BEGIN
  FOR tabla IN
    SELECT tablename
    FROM pg_catalog.pg_tables
    WHERE schemaname = 'public'
  LOOP
    EXECUTE format('DROP TABLE IF EXISTS public.%I CASCADE', tabla.tablename);
  END LOOP;
END $$;

-- 2. Tabla padre: personas.
CREATE TABLE personas (
  codper INTEGER NOT NULL,
  nombre VARCHAR(50) NOT NULL,
  ap VARCHAR(50),
  CONSTRAINT pk_personas PRIMARY KEY (codper)
);

-- 3. Tabla hija: usuarios.
CREATE TABLE usuarios (
  login VARCHAR(15) NOT NULL,
  passwd VARCHAR(200) NOT NULL,
  estado INTEGER NOT NULL,
  codper INTEGER NOT NULL,
  CONSTRAINT pk_usuarios PRIMARY KEY (login),
  CONSTRAINT ck_usuarios_estado CHECK (estado IN (0, 1)),
  CONSTRAINT fk_usuarios_personas
    FOREIGN KEY (codper)
    REFERENCES personas (codper)
    ON UPDATE CASCADE
    ON DELETE RESTRICT
);

CREATE INDEX ix_usuarios_codper ON usuarios (codper);

-- 4. Registro inicial para probar el login.
-- Password en texto: Admin123!
-- Hash BCrypt (10 rounds): $2a$10$WVr0QWIEQx.znr1FV3f/QOFruU.RM7jlomnERHNg1mKVKpoKD6imi
INSERT INTO personas (codper, nombre, ap)
VALUES (1, 'Jonatan', 'Mejia');

INSERT INTO usuarios (login, passwd, estado, codper)
VALUES (
  'admin',
  '$2a$10$WVr0QWIEQx.znr1FV3f/QOFruU.RM7jlomnERHNg1mKVKpoKD6imi',
  1,
  1
);

COMMIT;
