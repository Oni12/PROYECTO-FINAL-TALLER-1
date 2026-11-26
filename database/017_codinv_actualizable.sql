-- 017: permite cambiar el número de inventario de un ejemplar (B-11.2)
-- sin perder sus prestamos ni devoluciones asociados.
ALTER TABLE dprestamo DROP CONSTRAINT IF EXISTS fk_dprestamo_ejemplares;
ALTER TABLE dprestamo ADD CONSTRAINT fk_dprestamo_ejemplares
  FOREIGN KEY (codinv) REFERENCES ejemplares(codinv)
  ON UPDATE CASCADE ON DELETE RESTRICT;

ALTER TABLE ddevol DROP CONSTRAINT IF EXISTS fk_ddevol_ejemplares;
ALTER TABLE ddevol ADD CONSTRAINT fk_ddevol_ejemplares
  FOREIGN KEY (codinv) REFERENCES ejemplares(codinv)
  ON UPDATE CASCADE ON DELETE RESTRICT;
