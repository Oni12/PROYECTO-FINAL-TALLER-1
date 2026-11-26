import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_BASE_URL } from '../../../core/config/api.config';

export type EstadoDevolucionFiltro = 'ACTIVOS' | 'BAJAS' | 'TODOS';

export interface DevolucionDetalle {
  codinv: number;
  codt: number | null;
  titulo: string | null;
}

export interface Devolucion {
  codd: number;
  fecha: string;
  estado: number;
  login: string | null;
  copp: number | null;
  nombrePersona: string | null;
  ejemplares: DevolucionDetalle[];
}

export interface PaginaDevoluciones {
  contenido: Devolucion[];
  totalElementos: number;
  totalPaginas: number;
  pagina: number;
  tamano: number;
}

export interface DevolucionRequest {
  copp: number;
  ejemplares: number[];
}

/**
 * Cliente HTTP de devoluciones (B-13/B-14): listado paginado, registro y
 * anulacion. El alta recibe el prestamo y los ejemplares devueltos.
 */
@Injectable({ providedIn: 'root' })
export class DevolucionService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${API_BASE_URL}/api/devoluciones`;

  listar(
    copp: number | null,
    estado: EstadoDevolucionFiltro,
    pagina: number,
    filtro = '',
    desde = '',
    hasta = '',
  ): Observable<PaginaDevoluciones> {
    let params = new HttpParams().set('estado', estado).set('pagina', String(pagina));
    if (filtro.trim()) params = params.set('filtro', filtro.trim());
    if (copp !== null) params = params.set('copp', String(copp));
    if (desde.trim()) params = params.set('desde', desde.trim());
    if (hasta.trim()) params = params.set('hasta', hasta.trim());
    return this.http.get<PaginaDevoluciones>(this.endpoint, { params });
  }

  crear(request: DevolucionRequest): Observable<Devolucion> {
    return this.http.post<Devolucion>(this.endpoint, request);
  }

  anular(codd: number): Observable<Devolucion> {
    return this.http.patch<Devolucion>(`${this.endpoint}/${codd}/anular`, null);
  }
}
