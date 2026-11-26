-- 012_datos_prueba.sql
-- Datos de prueba minimos del modelo bibliotecario: 2 areas, 2 tipos de texto,
-- 2 editoriales, 3 autores, 3 textos con sus tipotex y escriben, y 6 ejemplares
-- registrados por el usuario 'admin'. No inserta prestamos ni devoluciones.
-- PostgreSQL 17+ | Ejecutar conectado a la base de datos biblioteca.
-- Orden de ejecucion: 012 al final, despues de 010 y 011.
-- Idempotente: cada fila se inserta solo si no existe por su nombre natural y
-- los IDs se dejan a la identidad de PostgreSQL (no se fijan IDs).

SET client_encoding = 'UTF8';

BEGIN;

-- 1. Areas.
INSERT INTO areas (nombre, estado)
SELECT 'Literatura y Educación', 1
WHERE NOT EXISTS (
  SELECT 1 FROM areas WHERE lower(nombre) = lower('Literatura y Educación')
);

INSERT INTO areas (nombre, estado)
SELECT 'Ciencias Exactas e Ingeniería', 1
WHERE NOT EXISTS (
  SELECT 1 FROM areas WHERE lower(nombre) = lower('Ciencias Exactas e Ingeniería')
);

-- 2. Tipos de texto (sw = 1 marca el material digital).
INSERT INTO tipos (nombre, estado, sw)
SELECT 'Libro impreso', 1, 0
WHERE NOT EXISTS (
  SELECT 1 FROM tipos WHERE lower(nombre) = lower('Libro impreso')
);

INSERT INTO tipos (nombre, estado, sw)
SELECT 'Recurso digital', 1, 1
WHERE NOT EXISTS (
  SELECT 1 FROM tipos WHERE lower(nombre) = lower('Recurso digital')
);

-- 3. Editoriales.
INSERT INTO editoriales (nombre, estado)
SELECT 'Fondo de Cultura Económica', 1
WHERE NOT EXISTS (
  SELECT 1 FROM editoriales WHERE lower(nombre) = lower('Fondo de Cultura Económica')
);

INSERT INTO editoriales (nombre, estado)
SELECT 'Editorial Universitaria UAJMS', 1
WHERE NOT EXISTS (
  SELECT 1 FROM editoriales WHERE lower(nombre) = lower('Editorial Universitaria UAJMS')
);

-- 4. Autores.
INSERT INTO autores (nombre, ap, am, genero, estado)
SELECT 'Gabriel', 'García', 'Márquez', 'M', 1
WHERE NOT EXISTS (
  SELECT 1 FROM autores
  WHERE lower(nombre) = lower('Gabriel')
    AND lower(ap) = lower('García')
    AND lower(am) = lower('Márquez')
);

INSERT INTO autores (nombre, ap, am, genero, estado)
SELECT 'Isabel', 'Allende', 'Llona', 'F', 1
WHERE NOT EXISTS (
  SELECT 1 FROM autores
  WHERE lower(nombre) = lower('Isabel')
    AND lower(ap) = lower('Allende')
    AND lower(am) = lower('Llona')
);

INSERT INTO autores (nombre, ap, am, genero, estado)
SELECT 'Jorge Luis', 'Borges', NULL, 'M', 1
WHERE NOT EXISTS (
  SELECT 1 FROM autores
  WHERE lower(nombre) = lower('Jorge Luis')
    AND lower(ap) = lower('Borges')
    AND am IS NULL
);

-- 5. Textos (fechapub en formato YYYYMMDD).
INSERT INTO textos (titulo, resumen, isbn, edicion, fechapub, coda, code)
SELECT v.titulo, v.resumen, v.isbn, v.edicion, v.fechapub,
       (SELECT coda FROM areas WHERE nombre = v.area),
       (SELECT code FROM editoriales WHERE nombre = v.editorial)
FROM (VALUES
  ('Cien años de soledad',
   'Novela del realismo magico sobre la familia Buendia en Macondo.',
   '9789500752312', 1, '19670530',
   'Literatura y Educación', 'Fondo de Cultura Económica'),
  ('La casa de los espíritus',
   'Novela que recorre cuatro generaciones de la familia Trueba.',
   '9788401242287', 1, '19820101',
   'Literatura y Educación', 'Editorial Universitaria UAJMS'),
  ('El Aleph',
   'Coleccion de cuentos sobre el infinito, la memoria y el tiempo.',
   '9788420633134', 2, '19490601',
   'Ciencias Exactas e Ingeniería', 'Fondo de Cultura Económica')
) AS v(titulo, resumen, isbn, edicion, fechapub, area, editorial)
WHERE NOT EXISTS (
  SELECT 1 FROM textos t WHERE lower(t.titulo) = lower(v.titulo)
);

-- 6. Tipotex: cada texto es libro impreso; uno tambien es recurso digital.
INSERT INTO tipotex (codt, codtipo, docum)
SELECT t.codt, tp.codtipo, NULL
FROM textos t
CROSS JOIN tipos tp
WHERE lower(t.titulo) IN (
        lower('Cien años de soledad'),
        lower('La casa de los espíritus'),
        lower('El Aleph')
      )
  AND lower(tp.nombre) = lower('Libro impreso')
  AND NOT EXISTS (
    SELECT 1 FROM tipotex x
    WHERE x.codt = t.codt AND x.codtipo = tp.codtipo
  );

INSERT INTO tipotex (codt, codtipo, docum)
SELECT t.codt, tp.codtipo, 'https://biblioteca.uajms.edu.bo/textos/cien-anos-de-soledad.pdf'
FROM textos t
CROSS JOIN tipos tp
WHERE lower(t.titulo) = lower('Cien años de soledad')
  AND lower(tp.nombre) = lower('Recurso digital')
  AND NOT EXISTS (
    SELECT 1 FROM tipotex x
    WHERE x.codt = t.codt AND x.codtipo = tp.codtipo
  );

-- 7. Escriben: autoria de cada texto.
INSERT INTO escriben (coda, codt)
SELECT a.coda, t.codt
FROM (VALUES
  ('Cien años de soledad', 'Gabriel', 'García', 'Márquez'),
  ('La casa de los espíritus', 'Isabel', 'Allende', 'Llona'),
  ('El Aleph', 'Jorge Luis', 'Borges', NULL)
) AS v(titulo, autor_nombre, autor_ap, autor_am)
JOIN textos t
  ON lower(t.titulo) = lower(v.titulo)
JOIN autores a
  ON a.nombre = v.autor_nombre
 AND a.ap = v.autor_ap
 AND a.am IS NOT DISTINCT FROM v.autor_am
WHERE NOT EXISTS (
  SELECT 1 FROM escriben e WHERE e.coda = a.coda AND e.codt = t.codt
);

-- 8. Ejemplares: dos por texto, activos y sin anular, registrados por
--    'admin'. Si el login no existe no se inserta nada.
INSERT INTO ejemplares (estado, codt, per_resp)
SELECT 1, t.codt, 'admin'
FROM textos t
CROSS JOIN generate_series(1, 2) AS s(n)
WHERE lower(t.titulo) IN (
        lower('Cien años de soledad'),
        lower('La casa de los espíritus'),
        lower('El Aleph')
      )
  AND EXISTS (SELECT 1 FROM usuarios u WHERE u.login = 'admin')
  AND (SELECT count(*) FROM ejemplares e WHERE e.codt = t.codt) < s.n;

COMMIT;
