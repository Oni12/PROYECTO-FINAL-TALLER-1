/** Ejemplar (libro fisico) incluido en un prestamo. */
export interface PrestamoDetalle {
  codinv: number;
  codt: number | null;
  titulo: string | null;
  estado: number;
  devuelto: boolean;
}

export interface DevolucionResumen {
  codd: number;
  fecha: string;
  estado: number;
}

/**
 * Prestamo devuelto por `GET /api/consultas/prestamos-por-usuario/{codper}`.
 * Las fechas llegan en formato `YYYYMMDD`.
 */
export interface Prestamo {
  copp: number;
  fecha: string;
  fini: string;
  ffin: string;
  tipopres: number;
  estado: number;
  ci: number | null;
  nombrePersona: string | null;
  login: string | null;
  pendiente: boolean;
  vencido: boolean;
  ejemplares: PrestamoDetalle[];
  devoluciones: DevolucionResumen[];
}

export interface HistorialUsuario {
  codper: number;
  nombreCompleto: string;
  ci: number;
  prestamos: Prestamo[];
}
