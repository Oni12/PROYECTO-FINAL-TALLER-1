import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin, map, of, switchMap } from 'rxjs';

import { API_BASE_URL } from '../../../core/config/api.config';

export type EstadoEjemplarFiltro = 'ACTIVOS' | 'BAJAS' | 'TODOS';

export interface Ejemplar {
  codinv: number;
  estado: number;
  disponible: boolean;
  codt: number | null;
  titulo: string | null;
  perResp: string | null;
  perAnula: string | null;
}

export interface PaginaEjemplares {
  contenido: Ejemplar[];
  totalElementos: number;
  totalPaginas: number;
  pagina: number;
  tamano: number;
}

export interface EjemplarRequest {
  codt: number;
}

/**
 * Cliente HTTP de ejemplares (B-11). `listarActivos` trae todas las paginas para
 * el selector de ejemplares al registrar un prestamo.
 */
@Injectable({ providedIn: 'root' })
export class EjemplarService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${API_BASE_URL}/api/ejemplares`;

  listar(
    filtro: string,
    estado: EstadoEjemplarFiltro,
    pagina: number,
    codt: number | null = null,
  ): Observable<PaginaEjemplares> {
    let params = new HttpParams().set('estado', estado).set('pagina', String(pagina));
    if (filtro.trim()) params = params.set('filtro', filtro.trim());
    if (codt != null) params = params.set('codt', String(codt));
    return this.http.get<PaginaEjemplares>(this.endpoint, { params });
  }

  listarActivos(): Observable<Ejemplar[]> {
    return this.listar('', 'ACTIVOS', 0).pipe(
      switchMap((primera) => {
        if (primera.totalPaginas <= 1) return of(primera.contenido);

        const restantes = Array.from({ length: primera.totalPaginas - 1 }, (_, index) =>
          this.listar('', 'ACTIVOS', index + 1),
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

  crear(request: EjemplarRequest): Observable<Ejemplar> {
    return this.http.post<Ejemplar>(this.endpoint, request);
  }

  actualizar(codinv: number, request: EjemplarRequest): Observable<Ejemplar> {
    return this.http.put<Ejemplar>(`${this.endpoint}/${codinv}`, request);
  }

  cambiarNumero(codinv: number, nuevo: number): Observable<Ejemplar> {
    const params = new HttpParams().set('nuevo', String(nuevo));
    return this.http.patch<Ejemplar>(`${this.endpoint}/${codinv}/numero`, null, { params });
  }

  cambiarEstado(codinv: number, activo: boolean): Observable<Ejemplar> {
    const params = new HttpParams().set('activo', String(activo));
    return this.http.patch<Ejemplar>(`${this.endpoint}/${codinv}/estado`, null, { params });
  }
}
