/**
 * Helpers de presentacion compartidos por las pantallas.
 * Mantener estos formatos en un solo lugar evita que dos tablas muestren la
 * misma fecha o el mismo estado de forma distinta.
 */

/**
 * Convierte una fecha del modelo ({@code YYYYMMDD}) a {@code dd/mm/aaaa}.
 * Devuelve un guion cuando el valor viene vacio o con otro formato.
 */
export function formatearFecha(fecha: string | null | undefined): string {
  if (!fecha || fecha.length !== 8) return '—';
  return `${fecha.slice(6, 8)}/${fecha.slice(4, 6)}/${fecha.slice(0, 4)}`;
}

/**
 * Etiqueta visible de un prestamo. El estado 0 manda sobre el resto: un prestamo
 * anulado no se muestra como vencido aunque su fecha final ya haya pasado.
 */
export function etiquetaPrestamo(
  estado: number,
  pendiente: boolean,
  vencido: boolean,
): string {
  if (estado === 0) return 'Anulado';
  if (vencido) return 'Vencido';
  return pendiente ? 'Activo' : 'Devuelto';
}

/**
 * Indica si un documento digital es una URL externa. Los datos heredados pueden
 * guardar una direccion en lugar de un archivo subido.
 */
export function esEnlaceExterno(docum: string | null | undefined): boolean {
  return !!docum && /^https?:\/\//i.test(docum);
}
