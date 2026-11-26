-- Agrega el almacenamiento de números telefónicos asociado a cada persona.
-- Ejecutar después de las migraciones 001–007.
BEGIN;

CREATE TABLE IF NOT EXISTS telefonos (
  codper INTEGER NOT NULL,
  numero VARCHAR(20) NOT NULL,
  CONSTRAINT pk_telefonos PRIMARY KEY (codper, numero),
  CONSTRAINT fk_telefonos_personas FOREIGN KEY (codper)
    REFERENCES personas (codper) ON UPDATE CASCADE ON DELETE CASCADE
);

COMMIT;
