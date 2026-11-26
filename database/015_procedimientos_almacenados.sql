-- 015: procedimientos y funciones almacenadas del sistema bibliotecario.
-- Idempotente: se puede ejecutar varias veces sobre la misma base.
--
-- El proyecto usa JPA para el CRUD, pero delega en la base las consultas de
-- disponibilidad y el mantenimiento de bajas, tal como recomienda el enunciado
-- (seccion 3.10 y conclusiones).

CREATE OR REPLACE FUNCTION fn_ejemplares_disponibles(p_codt INTEGER)
RETURNS INTEGER AS $$
    SELECT COUNT(*)::INTEGER
    FROM ejemplares e
    WHERE e.codt = p_codt
      AND e.estado = 1
      AND NOT EXISTS (
          SELECT 1 FROM dprestamo d
          WHERE d.codinv = e.codinv
            AND d.estado = 1
      );
$$ LANGUAGE sql STABLE;

CREATE OR REPLACE FUNCTION fn_ejemplares_prestados(p_codt INTEGER)
RETURNS INTEGER AS $$
    SELECT COUNT(DISTINCT d.codinv)::INTEGER
    FROM dprestamo d
    JOIN ejemplares e ON e.codinv = d.codinv
    WHERE e.codt = p_codt
      AND e.estado = 1
      AND d.estado = 1;
$$ LANGUAGE sql STABLE;

CREATE OR REPLACE FUNCTION fn_persona_nombre_completo(p_codper INTEGER)
RETURNS TEXT AS $$
    SELECT trim(regexp_replace(
               coalesce(nombre, '') || ' ' ||
               coalesce(ap, '') || ' ' ||
               coalesce(am, ''), '\s+', ' ', 'g'))
    FROM personas
    WHERE codper = p_codper;
$$ LANGUAGE sql STABLE;

CREATE OR REPLACE FUNCTION fn_prestamos_pendientes(p_ci INTEGER)
RETURNS INTEGER AS $$
    SELECT COUNT(*)::INTEGER
    FROM mprestamo m
    WHERE m.ci = p_ci
      AND m.estado = 1
      AND EXISTS (
          SELECT 1 FROM dprestamo d
          WHERE d.copp = m.copp
            AND d.estado = 1
      );
$$ LANGUAGE sql STABLE;

CREATE OR REPLACE PROCEDURE sp_baja_logica_persona(p_codper INTEGER)
LANGUAGE plpgsql AS $$
BEGIN
    UPDATE personas SET estado = 0 WHERE codper = p_codper;
    UPDATE usuarios SET estado = 0 WHERE codper = p_codper;
END;
$$;

CREATE OR REPLACE PROCEDURE sp_habilitar_persona(p_codper INTEGER)
LANGUAGE plpgsql AS $$
BEGIN
    UPDATE personas SET estado = 1 WHERE codper = p_codper;
END;
$$;

CREATE OR REPLACE PROCEDURE sp_anular_prestamo(p_copp INTEGER)
LANGUAGE plpgsql AS $$
BEGIN
    UPDATE dprestamo SET estado = 0 WHERE copp = p_copp;
    UPDATE mprestamo SET estado = 0 WHERE copp = p_copp;
END;
$$;
