/**
 * Calcula que numeros de pagina mostrar en el paginador.
 *
 * <p>Se muestran como maximo cinco botones centrados en la pagina actual y sin
 * salirse del rango disponible. Los componentes solo pintan el resultado.</p>
 *
 * @param pagina pagina actual (empieza en cero)
 * @param total  cantidad total de paginas
 */
export function paginasVisibles(pagina: number, total: number): number[] {
  if (total <= 1) return [];

  const cantidad = Math.min(5, total);
  const desde = Math.max(0, Math.min(pagina - 2, total - cantidad));
  return Array.from({ length: cantidad }, (_, indice) => desde + indice);
}
