import { HttpClient, HttpParams, HttpResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin, map, of, switchMap } from 'rxjs';

import { API_BASE_URL } from '../../../core/config/api.config';

export type EstadoTextoFiltro = 'ACTIVOS' | 'BAJAS' | 'TODOS';

export interface FiltrosTexto {
  coda?: number | null;
  code?: number | null;
  codtipo?: number | null;
}

export interface TextoAutor {
  coda: number;
  nombreCompleto: string;
}

export interface TextoTipo {
  codtipo: number;
  tipoNombre: string;
  sw: number;
  docum: string | null;
}

export interface Texto {
  codt: number;
  titulo: string;
  resumen: string | null;
  isbn: string | null;
  edicion: number | null;
  fechapub: string | null;
  estado: number;
  coda: number;
  areaNombre: string;
  code: number;
  editorialNombre: string;
  autores: TextoAutor[];
  tipos: TextoTipo[];
}

export interface PaginaTextos {
  contenido: Texto[];
  totalElementos: number;
  totalPaginas: number;
  pagina: number;
  tamano: number;
}

export interface TextoTipoRequest {
  codtipo: number;
  docum: string | null;
}

export interface TextoRequest {
  titulo: string;
  resumen: string;
  isbn: string;
  edicion: number | null;
  fechapub: string | null;
  coda: number;
  code: number;
  autores: number[];
  tipos: TextoTipoRequest[];
}

/**
 * Cliente HTTP de textos (B-10). Ademas del CRUD incluye la subida del documento
 * digital de un tipo y la descarga para el visor B-20.1.
 */
@Injectable({ providedIn: 'root' })
export class TextoService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${API_BASE_URL}/api/textos`;

  listar(
    filtro: string,
    estado: EstadoTextoFiltro,
    pagina: number,
    filtros: FiltrosTexto = {},
  ): Observable<PaginaTextos> {
    let params = new HttpParams().set('estado', estado).set('pagina', String(pagina));
    if (filtro.trim()) params = params.set('filtro', filtro.trim());
    if (filtros.coda != null) params = params.set('coda', String(filtros.coda));
    if (filtros.code != null) params = params.set('code', String(filtros.code));
    if (filtros.codtipo != null) params = params.set('codtipo', String(filtros.codtipo));
    return this.http.get<PaginaTextos>(this.endpoint, { params });
  }

  listarTodos(estado: EstadoTextoFiltro = 'ACTIVOS'): Observable<Texto[]> {
    return this.listar('', estado, 0).pipe(
      switchMap((primera) => {
        if (primera.totalPaginas <= 1) return of(primera.contenido);

        const restantes = Array.from({ length: primera.totalPaginas - 1 }, (_, index) =>
          this.listar('', estado, index + 1),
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

  obtener(codt: number): Observable<Texto> {
    return this.http.get<Texto>(`${this.endpoint}/${codt}`);
  }

  crear(request: TextoRequest): Observable<Texto> {
    return this.http.post<Texto>(this.endpoint, request);
  }

  actualizar(codt: number, request: TextoRequest): Observable<Texto> {
    return this.http.put<Texto>(`${this.endpoint}/${codt}`, request);
  }

  eliminar(codt: number): Observable<void> {
    return this.http.delete<void>(`${this.endpoint}/${codt}`);
  }

  cambiarEstado(codt: number, activo: boolean): Observable<Texto> {
    const params = new HttpParams().set('activo', String(activo));
    return this.http.patch<Texto>(`${this.endpoint}/${codt}/estado`, null, { params });
  }

  subirDocumento(codt: number, codtipo: number, archivo: File): Observable<TextoTipo> {
    const formData = new FormData();
    formData.append('archivo', archivo);
    return this.http.post<TextoTipo>(`${this.endpoint}/${codt}/documentos/${codtipo}`, formData);
  }

  urlDocumento(codt: number, codtipo: number): string {
    return `${this.endpoint}/${codt}/documentos/${codtipo}`;
  }

  descargarDocumento(codt: number, codtipo: number): Observable<HttpResponse<Blob>> {
    return this.http.get(`${this.endpoint}/${codt}/documentos/${codtipo}`, {
      responseType: 'blob',
      observe: 'response',
    });
  }
}
