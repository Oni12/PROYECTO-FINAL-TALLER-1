import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin, map, of, switchMap } from 'rxjs';

import { API_BASE_URL } from '../../../core/config/api.config';

export type EstadoPrestamoFiltro = 'ACTIVOS' | 'BAJAS' | 'TODOS';

/** Filtro de la pantalla B-13: prestamos por devolver o ya devueltos. */
export type FiltroDevolucionPrestamo = 'PRESTADOS' | 'DEVUELTOS';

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

export interface PaginaPrestamos {
  contenido: Prestamo[];
  totalElementos: number;
  totalPaginas: number;
  pagina: number;
  tamano: number;
}

export interface PrestamoRequest {
  ci: number;
  login: string;
  tipopres: number;
  fecha: string;
  fini: string;
  ffin: string;
  ejemplares: number[];
}

/**
 * Cliente HTTP de prestamos (B-12/B-13). `listarTodos` recorre todas las paginas
 * para llenar el selector de prestamos pendientes de la pantalla de devoluciones.
 */
@Injectable({ providedIn: 'root' })
export class PrestamoService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${API_BASE_URL}/api/prestamos`;

  listar(
    filtro: string,
    estado: EstadoPrestamoFiltro,
    ci: number | null,
    pagina: number,
    desde = '',
    hasta = '',
    copp: number | null = null,
    devuelto: FiltroDevolucionPrestamo | null = null,
  ): Observable<PaginaPrestamos> {
    let params = new HttpParams().set('estado', estado).set('pagina', String(pagina));
    if (filtro.trim()) params = params.set('filtro', filtro.trim());
    if (ci !== null) params = params.set('ci', String(ci));
    if (copp !== null) params = params.set('copp', String(copp));
    if (devuelto !== null) params = params.set('devuelto', devuelto);
    if (desde.trim()) params = params.set('desde', desde.trim());
    if (hasta.trim()) params = params.set('hasta', hasta.trim());
    return this.http.get<PaginaPrestamos>(this.endpoint, { params });
  }

  listarTodos(estado: EstadoPrestamoFiltro = 'ACTIVOS'): Observable<Prestamo[]> {
    return this.listar('', estado, null, 0).pipe(
      switchMap((primera) => {
        if (primera.totalPaginas <= 1) return of(primera.contenido);

        const restantes = Array.from({ length: primera.totalPaginas - 1 }, (_, index) =>
          this.listar('', estado, null, index + 1),
        );
        return forkJoin(restantes).pipe(
          map((paginas) => [
            ...primera.contenido,
            ...paginas.flatMap((pagina) => pagina.contenido),
          ]),
        );
      }),
    );
  }

  crear(request: PrestamoRequest): Observable<Prestamo> {
    return this.http.post<Prestamo>(this.endpoint, request);
  }

  anular(copp: number): Observable<Prestamo> {
    return this.http.patch<Prestamo>(`${this.endpoint}/${copp}/anular`, null);
  }
}
