import { Prestamo } from '../models/prestamo.models';

/**
 * Convierte una fecha del modelo (`YYYYMMDD`) a `dd/mm/aaaa`.
 * Devuelve un guion cuando el valor viene vacio o con otro formato.
 */
export function formatearFecha(fecha: string | null | undefined): string {
  if (!fecha || fecha.length !== 8) return '—';
  return `${fecha.slice(6, 8)}/${fecha.slice(4, 6)}/${fecha.slice(0, 4)}`;
}

export type EstadoVisible = 'Activo' | 'Vencido' | 'Devuelto' | 'Anulado';

/** Etiqueta legible del estado del prestamo. */
export function etiquetaPrestamo(prestamo: Prestamo): EstadoVisible {
  if (prestamo.estado === 0) return 'Anulado';
  if (prestamo.vencido) return 'Vencido';
  return prestamo.pendiente ? 'Activo' : 'Devuelto';
}

/** Color de Ionic asociado al estado del prestamo. */
export function colorPrestamo(prestamo: Prestamo): string {
  switch (etiquetaPrestamo(prestamo)) {
    case 'Activo':
      return 'success';
    case 'Vencido':
      return 'danger';
    case 'Anulado':
      return 'medium';
    default:
      return 'primary';
  }
}

/** Texto del tipo de prestamo manejado por el sistema. */
export function etiquetaTipoPrestamo(tipopres: number): string {
  return tipopres === 2 ? 'Préstamo especial' : 'Préstamo normal';
}
