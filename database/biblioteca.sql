--
-- PostgreSQL database dump
--

\restrict N2a12gbadueTLKzFQThbpgDWHGLd8lTyyUSTLIOfpCWAnQGN4Uog1KEpDpI3MS2

-- Dumped from database version 17.6
-- Dumped by pg_dump version 17.6

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

ALTER TABLE IF EXISTS ONLY public.usuarios DROP CONSTRAINT IF EXISTS fk_usuarios_personas;
ALTER TABLE IF EXISTS ONLY public.tipotex DROP CONSTRAINT IF EXISTS fk_tipotex_tipos;
ALTER TABLE IF EXISTS ONLY public.tipotex DROP CONSTRAINT IF EXISTS fk_tipotex_textos;
ALTER TABLE IF EXISTS ONLY public.textos DROP CONSTRAINT IF EXISTS fk_textos_editoriales;
ALTER TABLE IF EXISTS ONLY public.textos DROP CONSTRAINT IF EXISTS fk_textos_areas;
ALTER TABLE IF EXISTS ONLY public.telefonos DROP CONSTRAINT IF EXISTS fk_telefonos_personas;
ALTER TABLE IF EXISTS ONLY public.rolusu DROP CONSTRAINT IF EXISTS fk_rolusu_usuarios;
ALTER TABLE IF EXISTS ONLY public.rolusu DROP CONSTRAINT IF EXISTS fk_rolusu_roles;
ALTER TABLE IF EXISTS ONLY public.rolme DROP CONSTRAINT IF EXISTS fk_rolme_roles;
ALTER TABLE IF EXISTS ONLY public.rolme DROP CONSTRAINT IF EXISTS fk_rolme_menus;
ALTER TABLE IF EXISTS ONLY public.mprestamo DROP CONSTRAINT IF EXISTS fk_mprestamo_usuarios;
ALTER TABLE IF EXISTS ONLY public.mprestamo DROP CONSTRAINT IF EXISTS fk_mprestamo_datos;
ALTER TABLE IF EXISTS ONLY public.mepro DROP CONSTRAINT IF EXISTS fk_mepro_procesos;
ALTER TABLE IF EXISTS ONLY public.mepro DROP CONSTRAINT IF EXISTS fk_mepro_menus;
ALTER TABLE IF EXISTS ONLY public.mdevol DROP CONSTRAINT IF EXISTS fk_mdevol_usuarios;
ALTER TABLE IF EXISTS ONLY public.mdevol DROP CONSTRAINT IF EXISTS fk_mdevol_mprestamo;
ALTER TABLE IF EXISTS ONLY public.escriben DROP CONSTRAINT IF EXISTS fk_escriben_textos;
ALTER TABLE IF EXISTS ONLY public.escriben DROP CONSTRAINT IF EXISTS fk_escriben_autores;
ALTER TABLE IF EXISTS ONLY public.ejemplares DROP CONSTRAINT IF EXISTS fk_ejemplares_textos;
ALTER TABLE IF EXISTS ONLY public.ejemplares DROP CONSTRAINT IF EXISTS fk_ejemplares_resp;
ALTER TABLE IF EXISTS ONLY public.ejemplares DROP CONSTRAINT IF EXISTS fk_ejemplares_anula;
ALTER TABLE IF EXISTS ONLY public.dprestamo DROP CONSTRAINT IF EXISTS fk_dprestamo_mprestamo;
ALTER TABLE IF EXISTS ONLY public.dprestamo DROP CONSTRAINT IF EXISTS fk_dprestamo_ejemplares;
ALTER TABLE IF EXISTS ONLY public.ddevol DROP CONSTRAINT IF EXISTS fk_ddevol_mdevol;
ALTER TABLE IF EXISTS ONLY public.ddevol DROP CONSTRAINT IF EXISTS fk_ddevol_ejemplares;
ALTER TABLE IF EXISTS ONLY public.datos DROP CONSTRAINT IF EXISTS fk_datos_personas;
DROP INDEX IF EXISTS public.uq_usuarios_codper;
DROP INDEX IF EXISTS public.ix_usuarios_codper;
DROP INDEX IF EXISTS public.ix_tipotex_codtipo;
DROP INDEX IF EXISTS public.ix_textos_titulo;
DROP INDEX IF EXISTS public.ix_textos_estado;
DROP INDEX IF EXISTS public.ix_textos_code;
DROP INDEX IF EXISTS public.ix_textos_coda;
DROP INDEX IF EXISTS public.ix_rolusu_login;
DROP INDEX IF EXISTS public.ix_rolme_codm;
DROP INDEX IF EXISTS public.ix_mprestamo_login;
DROP INDEX IF EXISTS public.ix_mprestamo_ci;
DROP INDEX IF EXISTS public.ix_mepro_codp;
DROP INDEX IF EXISTS public.ix_mdevol_login;
DROP INDEX IF EXISTS public.ix_mdevol_copp;
DROP INDEX IF EXISTS public.ix_ejemplares_per_resp;
DROP INDEX IF EXISTS public.ix_ejemplares_per_anula;
DROP INDEX IF EXISTS public.ix_ejemplares_codt;
DROP INDEX IF EXISTS public.ix_dprestamo_codinv;
DROP INDEX IF EXISTS public.ix_ddevol_codinv;
ALTER TABLE IF EXISTS ONLY public.roles DROP CONSTRAINT IF EXISTS uq_roles_nombre;
ALTER TABLE IF EXISTS ONLY public.menus DROP CONSTRAINT IF EXISTS uq_menus_nombre;
ALTER TABLE IF EXISTS ONLY public.datos DROP CONSTRAINT IF EXISTS uq_datos_codper;
ALTER TABLE IF EXISTS ONLY public.usuarios DROP CONSTRAINT IF EXISTS pk_usuarios;
ALTER TABLE IF EXISTS ONLY public.tipotex DROP CONSTRAINT IF EXISTS pk_tipotex;
ALTER TABLE IF EXISTS ONLY public.tipos DROP CONSTRAINT IF EXISTS pk_tipos;
ALTER TABLE IF EXISTS ONLY public.textos DROP CONSTRAINT IF EXISTS pk_textos;
ALTER TABLE IF EXISTS ONLY public.telefonos DROP CONSTRAINT IF EXISTS pk_telefonos;
ALTER TABLE IF EXISTS ONLY public.rolusu DROP CONSTRAINT IF EXISTS pk_rolusu;
ALTER TABLE IF EXISTS ONLY public.rolme DROP CONSTRAINT IF EXISTS pk_rolme;
ALTER TABLE IF EXISTS ONLY public.roles DROP CONSTRAINT IF EXISTS pk_roles;
ALTER TABLE IF EXISTS ONLY public.procesos DROP CONSTRAINT IF EXISTS pk_procesos;
ALTER TABLE IF EXISTS ONLY public.personas DROP CONSTRAINT IF EXISTS pk_personas;
ALTER TABLE IF EXISTS ONLY public.mprestamo DROP CONSTRAINT IF EXISTS pk_mprestamo;
ALTER TABLE IF EXISTS ONLY public.mepro DROP CONSTRAINT IF EXISTS pk_mepro;
ALTER TABLE IF EXISTS ONLY public.menus DROP CONSTRAINT IF EXISTS pk_menus;
ALTER TABLE IF EXISTS ONLY public.mdevol DROP CONSTRAINT IF EXISTS pk_mdevol;
ALTER TABLE IF EXISTS ONLY public.escriben DROP CONSTRAINT IF EXISTS pk_escriben;
ALTER TABLE IF EXISTS ONLY public.ejemplares DROP CONSTRAINT IF EXISTS pk_ejemplares;
ALTER TABLE IF EXISTS ONLY public.editoriales DROP CONSTRAINT IF EXISTS pk_editoriales;
ALTER TABLE IF EXISTS ONLY public.dprestamo DROP CONSTRAINT IF EXISTS pk_dprestamo;
ALTER TABLE IF EXISTS ONLY public.ddevol DROP CONSTRAINT IF EXISTS pk_ddevol;
ALTER TABLE IF EXISTS ONLY public.datos DROP CONSTRAINT IF EXISTS pk_datos;
ALTER TABLE IF EXISTS ONLY public.autores DROP CONSTRAINT IF EXISTS pk_autores;
ALTER TABLE IF EXISTS ONLY public.areas DROP CONSTRAINT IF EXISTS pk_areas;
DROP TABLE IF EXISTS public.usuarios;
DROP TABLE IF EXISTS public.tipotex;
DROP TABLE IF EXISTS public.tipos;
DROP TABLE IF EXISTS public.textos;
DROP TABLE IF EXISTS public.telefonos;
DROP TABLE IF EXISTS public.rolusu;
DROP TABLE IF EXISTS public.rolme;
DROP TABLE IF EXISTS public.roles;
DROP TABLE IF EXISTS public.procesos;
DROP TABLE IF EXISTS public.personas;
DROP TABLE IF EXISTS public.mprestamo;
DROP TABLE IF EXISTS public.mepro;
DROP TABLE IF EXISTS public.menus;
DROP TABLE IF EXISTS public.mdevol;
DROP TABLE IF EXISTS public.escriben;
DROP TABLE IF EXISTS public.ejemplares;
DROP TABLE IF EXISTS public.editoriales;
DROP TABLE IF EXISTS public.dprestamo;
DROP TABLE IF EXISTS public.ddevol;
DROP TABLE IF EXISTS public.datos;
DROP TABLE IF EXISTS public.autores;
DROP TABLE IF EXISTS public.areas;
DROP PROCEDURE IF EXISTS public.sp_habilitar_persona(IN p_codper integer);
DROP PROCEDURE IF EXISTS public.sp_baja_logica_persona(IN p_codper integer);
DROP PROCEDURE IF EXISTS public.sp_anular_prestamo(IN p_copp integer);
DROP FUNCTION IF EXISTS public.fn_prestamos_pendientes(p_ci integer);
DROP FUNCTION IF EXISTS public.fn_persona_nombre_completo(p_codper integer);
DROP FUNCTION IF EXISTS public.fn_ejemplares_prestados(p_codt integer);
DROP FUNCTION IF EXISTS public.fn_ejemplares_disponibles(p_codt integer);
--
-- Name: fn_ejemplares_disponibles(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.fn_ejemplares_disponibles(p_codt integer) RETURNS integer
    LANGUAGE sql STABLE
    AS $$
    SELECT COUNT(*)::INTEGER
    FROM ejemplares e
    WHERE e.codt = p_codt
      AND e.estado = 1
      AND NOT EXISTS (
          SELECT 1 FROM dprestamo d
          WHERE d.codinv = e.codinv
            AND d.estado = 1
      );
$$;


--
-- Name: fn_ejemplares_prestados(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.fn_ejemplares_prestados(p_codt integer) RETURNS integer
    LANGUAGE sql STABLE
    AS $$
    SELECT COUNT(DISTINCT d.codinv)::INTEGER
    FROM dprestamo d
    JOIN ejemplares e ON e.codinv = d.codinv
    WHERE e.codt = p_codt
      AND e.estado = 1
      AND d.estado = 1;
$$;


--
-- Name: fn_persona_nombre_completo(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.fn_persona_nombre_completo(p_codper integer) RETURNS text
    LANGUAGE sql STABLE
    AS $$
    SELECT trim(regexp_replace(
               coalesce(nombre, '') || ' ' ||
               coalesce(ap, '') || ' ' ||
               coalesce(am, ''), '\s+', ' ', 'g'))
    FROM personas
    WHERE codper = p_codper;
$$;


--
-- Name: fn_prestamos_pendientes(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.fn_prestamos_pendientes(p_ci integer) RETURNS integer
    LANGUAGE sql STABLE
    AS $$
    SELECT COUNT(*)::INTEGER
    FROM mprestamo m
    WHERE m.ci = p_ci
      AND m.estado = 1
      AND EXISTS (
          SELECT 1 FROM dprestamo d
          WHERE d.copp = m.copp
            AND d.estado = 1
      );
$$;


--
-- Name: sp_anular_prestamo(integer); Type: PROCEDURE; Schema: public; Owner: -
--

CREATE PROCEDURE public.sp_anular_prestamo(IN p_copp integer)
    LANGUAGE plpgsql
    AS $$
BEGIN
    UPDATE dprestamo SET estado = 0 WHERE copp = p_copp;
    UPDATE mprestamo SET estado = 0 WHERE copp = p_copp;
END;
$$;


--
-- Name: sp_baja_logica_persona(integer); Type: PROCEDURE; Schema: public; Owner: -
--

CREATE PROCEDURE public.sp_baja_logica_persona(IN p_codper integer)
    LANGUAGE plpgsql
    AS $$
BEGIN
    UPDATE personas SET estado = 0 WHERE codper = p_codper;
    UPDATE usuarios SET estado = 0 WHERE codper = p_codper;
END;
$$;


--
-- Name: sp_habilitar_persona(integer); Type: PROCEDURE; Schema: public; Owner: -
--

CREATE PROCEDURE public.sp_habilitar_persona(IN p_codper integer)
    LANGUAGE plpgsql
    AS $$
BEGIN
    UPDATE personas SET estado = 1 WHERE codper = p_codper;
END;
$$;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: areas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.areas (
    coda integer NOT NULL,
    nombre character varying(40) NOT NULL,
    estado integer NOT NULL
);


--
-- Name: areas_coda_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.areas ALTER COLUMN coda ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME public.areas_coda_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: autores; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.autores (
    coda integer NOT NULL,
    nombre character varying(60) NOT NULL,
    ap character varying(40),
    am character varying(40),
    genero character varying(1),
    estado integer NOT NULL
);


--
-- Name: autores_coda_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.autores ALTER COLUMN coda ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME public.autores_coda_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: datos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.datos (
    ci integer NOT NULL,
    codper integer NOT NULL
);


--
-- Name: ddevol; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.ddevol (
    codd integer NOT NULL,
    codinv integer NOT NULL
);


--
-- Name: dprestamo; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.dprestamo (
    copp integer NOT NULL,
    codinv integer NOT NULL,
    estado integer NOT NULL
);


--
-- Name: editoriales; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.editoriales (
    code integer NOT NULL,
    nombre character varying(40) NOT NULL,
    estado integer NOT NULL
);


--
-- Name: editoriales_code_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.editoriales ALTER COLUMN code ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME public.editoriales_code_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: ejemplares; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.ejemplares (
    codinv integer NOT NULL,
    estado integer NOT NULL,
    codt integer NOT NULL,
    per_resp character varying(15) NOT NULL,
    per_anula character varying(15)
);


--
-- Name: ejemplares_codinv_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.ejemplares ALTER COLUMN codinv ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME public.ejemplares_codinv_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: escriben; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.escriben (
    coda integer NOT NULL,
    codt integer NOT NULL
);


--
-- Name: mdevol; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.mdevol (
    codd integer NOT NULL,
    fecha character varying(8) NOT NULL,
    estado integer NOT NULL,
    login character varying(15) NOT NULL,
    copp integer NOT NULL
);


--
-- Name: mdevol_codd_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.mdevol ALTER COLUMN codd ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME public.mdevol_codd_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: menus; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.menus (
    codm integer NOT NULL,
    nombre character varying(40) NOT NULL,
    estado integer DEFAULT 1 NOT NULL,
    CONSTRAINT ck_menus_estado CHECK ((estado = ANY (ARRAY[0, 1])))
);


--
-- Name: menus_codm_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.menus ALTER COLUMN codm ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME public.menus_codm_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: mepro; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.mepro (
    codm integer NOT NULL,
    codp integer NOT NULL
);


--
-- Name: mprestamo; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.mprestamo (
    copp integer NOT NULL,
    fecha character varying(8) NOT NULL,
    fini character varying(8) NOT NULL,
    ffin character varying(8) NOT NULL,
    tipopres integer NOT NULL,
    estado integer NOT NULL,
    ci integer NOT NULL,
    login character varying(15) NOT NULL
);


--
-- Name: mprestamo_copp_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.mprestamo ALTER COLUMN copp ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME public.mprestamo_copp_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: personas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.personas (
    codper integer NOT NULL,
    nombre character varying(60) NOT NULL,
    ap character varying(40),
    am character varying(40),
    genero character varying(1) NOT NULL,
    estado integer DEFAULT 1 NOT NULL,
    tipoper character varying(1) NOT NULL,
    foto character varying(40),
    CONSTRAINT ck_personas_estado CHECK ((estado = ANY (ARRAY[0, 1]))),
    CONSTRAINT ck_personas_genero CHECK (((genero IS NULL) OR ((genero)::text = ANY ((ARRAY['F'::character varying, 'M'::character varying])::text[])))),
    CONSTRAINT ck_personas_tipoper CHECK (((tipoper IS NULL) OR ((tipoper)::text = ANY ((ARRAY['A'::character varying, 'P'::character varying])::text[]))))
);


--
-- Name: procesos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.procesos (
    codp integer NOT NULL,
    nombre character varying(40) NOT NULL,
    enlace character varying(60) NOT NULL,
    estado integer DEFAULT 1 NOT NULL,
    CONSTRAINT ck_procesos_estado CHECK ((estado = ANY (ARRAY[0, 1])))
);


--
-- Name: procesos_codp_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.procesos ALTER COLUMN codp ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME public.procesos_codp_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: roles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.roles (
    codr integer NOT NULL,
    nombre character varying(40) NOT NULL,
    estado integer DEFAULT 1 NOT NULL,
    CONSTRAINT ck_roles_estado CHECK ((estado = ANY (ARRAY[0, 1])))
);


--
-- Name: roles_codr_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.roles ALTER COLUMN codr ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME public.roles_codr_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: rolme; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.rolme (
    codr integer NOT NULL,
    codm integer NOT NULL
);


--
-- Name: rolusu; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.rolusu (
    codr integer NOT NULL,
    login character varying(15) NOT NULL
);


--
-- Name: telefonos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.telefonos (
    codper integer NOT NULL,
    numero character varying(20) NOT NULL
);


--
-- Name: textos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.textos (
    codt integer NOT NULL,
    titulo character varying(150) NOT NULL,
    resumen character varying(1000),
    isbn character varying(20),
    edicion integer,
    fechapub character varying(8),
    coda integer NOT NULL,
    code integer NOT NULL,
    estado integer DEFAULT 1 NOT NULL
);


--
-- Name: textos_codt_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.textos ALTER COLUMN codt ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME public.textos_codt_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: tipos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.tipos (
    codtipo integer NOT NULL,
    nombre character varying(40) NOT NULL,
    estado integer NOT NULL,
    sw integer NOT NULL
);


--
-- Name: tipos_codtipo_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.tipos ALTER COLUMN codtipo ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME public.tipos_codtipo_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: tipotex; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.tipotex (
    codt integer NOT NULL,
    codtipo integer NOT NULL,
    docum character varying(200)
);


--
-- Name: usuarios; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.usuarios (
    login character varying(15) NOT NULL,
    passwd character varying(200) NOT NULL,
    estado integer NOT NULL,
    codper integer NOT NULL,
    session_version integer DEFAULT 0 NOT NULL,
    CONSTRAINT ck_usuarios_estado CHECK ((estado = ANY (ARRAY[0, 1])))
);


--
-- Data for Name: areas; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.areas (coda, nombre, estado) FROM stdin;
2	Ciencias Exactas e Ingeniería	1
1	Literatura y Educación	1
\.


--
-- Data for Name: autores; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.autores (coda, nombre, ap, am, genero, estado) FROM stdin;
1	Gabriel	García	Márquez	M	1
2	Isabel	Allende	Llona	F	0
18	Jorge Luis	Borges	\N	M	1
\.


--
-- Data for Name: datos; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.datos (ci, codper) FROM stdin;
111522	1
222333	2
444555	3
777888	4
12411792	10
\.


--
-- Data for Name: ddevol; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.ddevol (codd, codinv) FROM stdin;
2	4
4	6
5	5
6	3
7	3
8	5
9	5
\.


--
-- Data for Name: dprestamo; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.dprestamo (copp, codinv, estado) FROM stdin;
6	6	0
5	1	0
7	1	0
8	1	0
9	1	1
10	4	1
14	6	0
13	5	0
12	3	0
17	6	0
15	3	0
18	3	1
16	5	0
19	6	1
19	5	0
20	5	1
\.


--
-- Data for Name: editoriales; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.editoriales (code, nombre, estado) FROM stdin;
1	Fondo de Cultura Económica	1
2	Editorial Universitaria UAJMS	1
\.


--
-- Data for Name: ejemplares; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.ejemplares (codinv, estado, codt, per_resp, per_anula) FROM stdin;
1	1	1	admin	\N
3	1	3	admin	\N
4	1	1	admin	\N
5	1	2	admin	\N
8	1	2	admin	\N
6	1	3	admin	\N
2	0	2	admin	admin
\.


--
-- Data for Name: escriben; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.escriben (coda, codt) FROM stdin;
1	3
2	2
18	1
\.


--
-- Data for Name: mdevol; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.mdevol (codd, fecha, estado, login, copp) FROM stdin;
2	20261126	0	admin	10
4	20261126	1	admin	14
5	20261126	1	admin	13
6	20261126	1	admin	12
7	20261126	1	admin	15
8	20261127	1	admin	16
9	20261127	1	admin	19
\.


--
-- Data for Name: menus; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.menus (codm, nombre, estado) FROM stdin;
10	Gestión de Seguridad	1
11	Gestión de Inventario	1
12	Gestión de Préstamos	1
13	Búsquedas y Consultas	1
\.


--
-- Data for Name: mepro; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.mepro (codm, codp) FROM stdin;
10	29
10	30
10	31
10	32
10	33
10	34
11	35
11	36
11	37
11	38
11	39
11	40
12	41
12	42
12	43
13	44
13	32
\.


--
-- Data for Name: mprestamo; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.mprestamo (copp, fecha, fini, ffin, tipopres, estado, ci, login) FROM stdin;
6	20261125	20261125	20261202	2	0	777888	estudiante
5	20261125	20261125	20261202	2	0	444555	bibliotecario
7	20261125	20261125	20261202	2	0	444555	bibliotecario
8	20261126	20261126	20261203	2	0	444555	bibliotecario
9	20261126	20261126	20261203	2	1	444555	bibliotecario
10	20261124	20261124	20261203	2	1	12411792	jonatan
12	20261126	20261126	20261203	2	1	12411792	jonatan
13	20261126	20261126	20261203	2	1	111522	admin
14	20261126	20261126	20261203	2	1	111522	admin
15	20261126	20261126	20261203	2	1	111522	admin
16	20261126	20261126	20261203	2	1	111522	admin
17	20261126	20261126	20261203	2	0	111522	admin
18	20261126	20261126	20261203	2	1	111522	admin
19	20261127	20261127	20261204	2	1	111522	admin
20	20261127	20261127	20261204	2	1	777888	estudiante
\.


--
-- Data for Name: personas; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.personas (codper, nombre, ap, am, genero, estado, tipoper, foto) FROM stdin;
2	Jose	Peralta	Mendieta	M	1	A	\N
1	Jonatan	Mejia	Torrez	M	1	A	dinosaurio.jpg
4	Santiago	Valdez	\N	M	1	P	Pampoi.jpg
10	Jonatan	\N	Mejia	M	1	A	mafalda.jpg
3	Anibal	\N	Gamarra	M	1	A	Anibal.jpg
\.


--
-- Data for Name: procesos; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.procesos (codp, nombre, enlace, estado) FROM stdin;
29	Gestión Usuarios	/usuarios	1
30	Gestión Roles	/roles	1
31	Gestión Menús	/menus	1
32	Asignar Procesos a Menú	/asignar-procesos	1
33	Asignar Menús a Rol	/asignar-menus	1
34	Asignar Roles a Usuario	/asignar-roles	1
35	Gestión Áreas	/areas	1
36	Gestión Editoriales	/editoriales	1
37	Gestión Tipos de Material	/tipos	1
38	Gestión Autores	/autores	1
39	Gestión Textos	/textos	1
40	Gestión Ejemplares	/ejemplares	1
41	Gestión Préstamos	/prestamos	1
42	Gestión Devoluciones	/devoluciones	1
43	Anular Devoluciones	/anular-devoluciones	1
44	Buscar Ejemplares Digitales	/busquedas	1
\.


--
-- Data for Name: roles; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.roles (codr, nombre, estado) FROM stdin;
1	ADMINISTRADOR	1
2	BIBLIOTECARIO	1
3	ESTUDIANTE	1
\.


--
-- Data for Name: rolme; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.rolme (codr, codm) FROM stdin;
1	10
2	11
1	11
2	12
1	12
3	13
2	13
1	13
\.


--
-- Data for Name: rolusu; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.rolusu (codr, login) FROM stdin;
2	bibliotecario
1	admin
3	estudiante
2	admin
3	admin
\.


--
-- Data for Name: telefonos; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.telefonos (codper, numero) FROM stdin;
3	1233242342
\.


--
-- Data for Name: textos; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.textos (codt, titulo, resumen, isbn, edicion, fechapub, coda, code, estado) FROM stdin;
2	La casa de los espíritus	Novela que recorre cuatro generaciones de la familia Trueba.	9788401242287	1	19820101	1	2	1
3	Cien años de soledad	Novela del realismo magico sobre la familia Buendia en Macondo.	9789500752312	1	19670530	1	1	1
1	El Aleph	Coleccion de cuentos sobre el infinito, la memoria y el tiempo.	9788420633134	2	19490601	2	1	1
\.


--
-- Data for Name: tipos; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.tipos (codtipo, nombre, estado, sw) FROM stdin;
2	Recurso digital	1	1
1	Libro impreso	1	1
\.


--
-- Data for Name: tipotex; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.tipotex (codt, codtipo, docum) FROM stdin;
2	1	\N
3	2	https://biblioteca.uajms.edu.bo/textos/cien-anos-de-soledad.pdf
1	1	\N
1	2	muestra-1.pdf
2	2	muestra-2.pdf
3	1	muestra-3.pdf
\.


--
-- Data for Name: usuarios; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.usuarios (login, passwd, estado, codper, session_version) FROM stdin;
abc	$2a$10$pVDxbYfWRvfQ0nrHDV/GUu83NxMfjI07NTnipD94sS7ECvcbGems2	1	2	0
bibliotecario	$2a$10$A.SPIez/AjfTu7poIzRvb.3KFqHeJI88IxAosTW9nVgcQBScxoLNi	1	3	3
jonatan	$2a$10$TZCQ4yYL.iwp/t7XHF3dKubZA3.DNufXveLAWYE3E98q0wMvbch0W	1	10	0
estudiante	$2a$10$pVDxbYfWRvfQ0nrHDV/GUu83NxMfjI07NTnipD94sS7ECvcbGems2	1	4	4
admin	$2a$10$WVr0QWIEQx.znr1FV3f/QOFruU.RM7jlomnERHNg1mKVKpoKD6imi	1	1	27
\.


--
-- Name: areas_coda_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.areas_coda_seq', 20, true);


--
-- Name: autores_coda_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.autores_coda_seq', 18, true);


--
-- Name: editoriales_code_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.editoriales_code_seq', 8, true);


--
-- Name: ejemplares_codinv_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.ejemplares_codinv_seq', 10, true);


--
-- Name: mdevol_codd_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.mdevol_codd_seq', 9, true);


--
-- Name: menus_codm_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.menus_codm_seq', 22, true);


--
-- Name: mprestamo_copp_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.mprestamo_copp_seq', 20, true);


--
-- Name: procesos_codp_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.procesos_codp_seq', 44, true);


--
-- Name: roles_codr_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.roles_codr_seq', 17, true);


--
-- Name: textos_codt_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.textos_codt_seq', 10, true);


--
-- Name: tipos_codtipo_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.tipos_codtipo_seq', 12, true);


--
-- Name: areas pk_areas; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.areas
    ADD CONSTRAINT pk_areas PRIMARY KEY (coda);


--
-- Name: autores pk_autores; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.autores
    ADD CONSTRAINT pk_autores PRIMARY KEY (coda);


--
-- Name: datos pk_datos; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.datos
    ADD CONSTRAINT pk_datos PRIMARY KEY (ci);


--
-- Name: ddevol pk_ddevol; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ddevol
    ADD CONSTRAINT pk_ddevol PRIMARY KEY (codd, codinv);


--
-- Name: dprestamo pk_dprestamo; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.dprestamo
    ADD CONSTRAINT pk_dprestamo PRIMARY KEY (copp, codinv);


--
-- Name: editoriales pk_editoriales; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.editoriales
    ADD CONSTRAINT pk_editoriales PRIMARY KEY (code);


--
-- Name: ejemplares pk_ejemplares; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ejemplares
    ADD CONSTRAINT pk_ejemplares PRIMARY KEY (codinv);


--
-- Name: escriben pk_escriben; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.escriben
    ADD CONSTRAINT pk_escriben PRIMARY KEY (coda, codt);


--
-- Name: mdevol pk_mdevol; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mdevol
    ADD CONSTRAINT pk_mdevol PRIMARY KEY (codd);


--
-- Name: menus pk_menus; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.menus
    ADD CONSTRAINT pk_menus PRIMARY KEY (codm);


--
-- Name: mepro pk_mepro; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mepro
    ADD CONSTRAINT pk_mepro PRIMARY KEY (codm, codp);


--
-- Name: mprestamo pk_mprestamo; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mprestamo
    ADD CONSTRAINT pk_mprestamo PRIMARY KEY (copp);


--
-- Name: personas pk_personas; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personas
    ADD CONSTRAINT pk_personas PRIMARY KEY (codper);


--
-- Name: procesos pk_procesos; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.procesos
    ADD CONSTRAINT pk_procesos PRIMARY KEY (codp);


--
-- Name: roles pk_roles; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.roles
    ADD CONSTRAINT pk_roles PRIMARY KEY (codr);


--
-- Name: rolme pk_rolme; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rolme
    ADD CONSTRAINT pk_rolme PRIMARY KEY (codr, codm);


--
-- Name: rolusu pk_rolusu; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rolusu
    ADD CONSTRAINT pk_rolusu PRIMARY KEY (codr, login);


--
-- Name: telefonos pk_telefonos; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.telefonos
    ADD CONSTRAINT pk_telefonos PRIMARY KEY (codper, numero);


--
-- Name: textos pk_textos; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.textos
    ADD CONSTRAINT pk_textos PRIMARY KEY (codt);


--
-- Name: tipos pk_tipos; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tipos
    ADD CONSTRAINT pk_tipos PRIMARY KEY (codtipo);


--
-- Name: tipotex pk_tipotex; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tipotex
    ADD CONSTRAINT pk_tipotex PRIMARY KEY (codt, codtipo);


--
-- Name: usuarios pk_usuarios; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usuarios
    ADD CONSTRAINT pk_usuarios PRIMARY KEY (login);


--
-- Name: datos uq_datos_codper; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.datos
    ADD CONSTRAINT uq_datos_codper UNIQUE (codper);


--
-- Name: menus uq_menus_nombre; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.menus
    ADD CONSTRAINT uq_menus_nombre UNIQUE (nombre);


--
-- Name: roles uq_roles_nombre; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.roles
    ADD CONSTRAINT uq_roles_nombre UNIQUE (nombre);


--
-- Name: ix_ddevol_codinv; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_ddevol_codinv ON public.ddevol USING btree (codinv);


--
-- Name: ix_dprestamo_codinv; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_dprestamo_codinv ON public.dprestamo USING btree (codinv);


--
-- Name: ix_ejemplares_codt; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_ejemplares_codt ON public.ejemplares USING btree (codt);


--
-- Name: ix_ejemplares_per_anula; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_ejemplares_per_anula ON public.ejemplares USING btree (per_anula);


--
-- Name: ix_ejemplares_per_resp; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_ejemplares_per_resp ON public.ejemplares USING btree (per_resp);


--
-- Name: ix_mdevol_copp; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_mdevol_copp ON public.mdevol USING btree (copp);


--
-- Name: ix_mdevol_login; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_mdevol_login ON public.mdevol USING btree (login);


--
-- Name: ix_mepro_codp; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_mepro_codp ON public.mepro USING btree (codp);


--
-- Name: ix_mprestamo_ci; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_mprestamo_ci ON public.mprestamo USING btree (ci);


--
-- Name: ix_mprestamo_login; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_mprestamo_login ON public.mprestamo USING btree (login);


--
-- Name: ix_rolme_codm; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_rolme_codm ON public.rolme USING btree (codm);


--
-- Name: ix_rolusu_login; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_rolusu_login ON public.rolusu USING btree (login);


--
-- Name: ix_textos_coda; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_textos_coda ON public.textos USING btree (coda);


--
-- Name: ix_textos_code; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_textos_code ON public.textos USING btree (code);


--
-- Name: ix_textos_estado; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_textos_estado ON public.textos USING btree (estado);


--
-- Name: ix_textos_titulo; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_textos_titulo ON public.textos USING btree (lower((titulo)::text));


--
-- Name: ix_tipotex_codtipo; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_tipotex_codtipo ON public.tipotex USING btree (codtipo);


--
-- Name: ix_usuarios_codper; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_usuarios_codper ON public.usuarios USING btree (codper);


--
-- Name: uq_usuarios_codper; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_usuarios_codper ON public.usuarios USING btree (codper);


--
-- Name: datos fk_datos_personas; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.datos
    ADD CONSTRAINT fk_datos_personas FOREIGN KEY (codper) REFERENCES public.personas(codper) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: ddevol fk_ddevol_ejemplares; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ddevol
    ADD CONSTRAINT fk_ddevol_ejemplares FOREIGN KEY (codinv) REFERENCES public.ejemplares(codinv) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: ddevol fk_ddevol_mdevol; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ddevol
    ADD CONSTRAINT fk_ddevol_mdevol FOREIGN KEY (codd) REFERENCES public.mdevol(codd) ON DELETE CASCADE;


--
-- Name: dprestamo fk_dprestamo_ejemplares; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.dprestamo
    ADD CONSTRAINT fk_dprestamo_ejemplares FOREIGN KEY (codinv) REFERENCES public.ejemplares(codinv) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: dprestamo fk_dprestamo_mprestamo; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.dprestamo
    ADD CONSTRAINT fk_dprestamo_mprestamo FOREIGN KEY (copp) REFERENCES public.mprestamo(copp) ON DELETE CASCADE;


--
-- Name: ejemplares fk_ejemplares_anula; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ejemplares
    ADD CONSTRAINT fk_ejemplares_anula FOREIGN KEY (per_anula) REFERENCES public.usuarios(login) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: ejemplares fk_ejemplares_resp; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ejemplares
    ADD CONSTRAINT fk_ejemplares_resp FOREIGN KEY (per_resp) REFERENCES public.usuarios(login) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: ejemplares fk_ejemplares_textos; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ejemplares
    ADD CONSTRAINT fk_ejemplares_textos FOREIGN KEY (codt) REFERENCES public.textos(codt) ON DELETE RESTRICT;


--
-- Name: escriben fk_escriben_autores; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.escriben
    ADD CONSTRAINT fk_escriben_autores FOREIGN KEY (coda) REFERENCES public.autores(coda) ON DELETE CASCADE;


--
-- Name: escriben fk_escriben_textos; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.escriben
    ADD CONSTRAINT fk_escriben_textos FOREIGN KEY (codt) REFERENCES public.textos(codt) ON DELETE CASCADE;


--
-- Name: mdevol fk_mdevol_mprestamo; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mdevol
    ADD CONSTRAINT fk_mdevol_mprestamo FOREIGN KEY (copp) REFERENCES public.mprestamo(copp) ON DELETE RESTRICT;


--
-- Name: mdevol fk_mdevol_usuarios; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mdevol
    ADD CONSTRAINT fk_mdevol_usuarios FOREIGN KEY (login) REFERENCES public.usuarios(login) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: mepro fk_mepro_menus; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mepro
    ADD CONSTRAINT fk_mepro_menus FOREIGN KEY (codm) REFERENCES public.menus(codm) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: mepro fk_mepro_procesos; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mepro
    ADD CONSTRAINT fk_mepro_procesos FOREIGN KEY (codp) REFERENCES public.procesos(codp) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: mprestamo fk_mprestamo_datos; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mprestamo
    ADD CONSTRAINT fk_mprestamo_datos FOREIGN KEY (ci) REFERENCES public.datos(ci) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: mprestamo fk_mprestamo_usuarios; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mprestamo
    ADD CONSTRAINT fk_mprestamo_usuarios FOREIGN KEY (login) REFERENCES public.usuarios(login) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: rolme fk_rolme_menus; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rolme
    ADD CONSTRAINT fk_rolme_menus FOREIGN KEY (codm) REFERENCES public.menus(codm) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: rolme fk_rolme_roles; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rolme
    ADD CONSTRAINT fk_rolme_roles FOREIGN KEY (codr) REFERENCES public.roles(codr) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: rolusu fk_rolusu_roles; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rolusu
    ADD CONSTRAINT fk_rolusu_roles FOREIGN KEY (codr) REFERENCES public.roles(codr) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: rolusu fk_rolusu_usuarios; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rolusu
    ADD CONSTRAINT fk_rolusu_usuarios FOREIGN KEY (login) REFERENCES public.usuarios(login) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: telefonos fk_telefonos_personas; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.telefonos
    ADD CONSTRAINT fk_telefonos_personas FOREIGN KEY (codper) REFERENCES public.personas(codper) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: textos fk_textos_areas; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.textos
    ADD CONSTRAINT fk_textos_areas FOREIGN KEY (coda) REFERENCES public.areas(coda) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: textos fk_textos_editoriales; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.textos
    ADD CONSTRAINT fk_textos_editoriales FOREIGN KEY (code) REFERENCES public.editoriales(code) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: tipotex fk_tipotex_textos; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tipotex
    ADD CONSTRAINT fk_tipotex_textos FOREIGN KEY (codt) REFERENCES public.textos(codt) ON DELETE CASCADE;


--
-- Name: tipotex fk_tipotex_tipos; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tipotex
    ADD CONSTRAINT fk_tipotex_tipos FOREIGN KEY (codtipo) REFERENCES public.tipos(codtipo) ON DELETE RESTRICT;


--
-- Name: usuarios fk_usuarios_personas; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usuarios
    ADD CONSTRAINT fk_usuarios_personas FOREIGN KEY (codper) REFERENCES public.personas(codper) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- PostgreSQL database dump complete
--

\unrestrict N2a12gbadueTLKzFQThbpgDWHGLd8lTyyUSTLIOfpCWAnQGN4Uog1KEpDpI3MS2

