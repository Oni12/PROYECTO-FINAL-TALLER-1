import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin, map, of, switchMap } from 'rxjs';

import { API_BASE_URL } from '../../../core/config/api.config';

export type CatalogoTipo = 'areas' | 'editoriales' | 'tipos' | 'autores';
export type EstadoCatalogoFiltro = 'ACTIVOS' | 'BAJAS' | 'TODOS';

export interface CatalogoItem {
  id: number;
  nombre: string;
  nombreCompleto: string;
  estado: number;
  apellidoPaterno: string | null;
  apellidoMaterno: string | null;
  genero: string | null;
  sw: number | null;
}

export interface PaginaCatalogo {
  contenido: CatalogoItem[];
  totalElementos: number;
  totalPaginas: number;
  pagina: number;
  tamano: number;
}

export interface CatalogoRequest {
  nombre: string;
  apellidoPaterno?: string;
  apellidoMaterno?: string;
  genero?: 'F' | 'M' | '';
  sw?: number;
}

interface AreaRaw {
  coda: number;
  nombre: string;
  estado: number;
}

interface EditorialRaw {
  code: number;
  nombre: string;
  estado: number;
}

interface TipoRaw {
  codtipo: number;
  nombre: string;
  estado: number;
  sw: number;
}

interface AutorRaw {
  coda: number;
  nombre: string;
  apellidoPaterno: string | null;
  apellidoMaterno: string | null;
  genero: string | null;
  estado: number;
  nombreCompleto: string;
}

type CatalogoRaw = AreaRaw | EditorialRaw | TipoRaw | AutorRaw;

interface PaginaRaw {
  contenido: CatalogoRaw[];
  totalElementos: number;
  totalPaginas: number;
  pagina: number;
  tamano: number;
}

/**
 * Cliente de los catalogos B-6 a B-9 (areas, editoriales, tipos y autores).
 * Un mismo servicio cubre los cuatro recursos porque comparten contrato de
 * listado, alta, modificacion y baja logica; `CatalogoTipo` elige el endpoint.
 */
@Injectable({ providedIn: 'root' })
export class CatalogoService {
  private readonly http = inject(HttpClient);

  listar(
    tipo: CatalogoTipo,
    filtro: string,
    estado: EstadoCatalogoFiltro,
    pagina: number,
  ): Observable<PaginaCatalogo> {
    let params = new HttpParams().set('pagina', String(pagina)).set('estado', estado);
    const term = filtro.trim();
    if (term) params = params.set('filtro', term);

    return this.http
      .get<PaginaRaw>(`${API_BASE_URL}/api/${tipo}`, { params })
      .pipe(map((response) => this.mapearPagina(tipo, response)));
  }

  listarTodos(tipo: CatalogoTipo, estado: EstadoCatalogoFiltro = 'ACTIVOS'): Observable<CatalogoItem[]> {
    return this.listar(tipo, '', estado, 0).pipe(
      switchMap((primera) => {
        if (primera.totalPaginas <= 1) return of(primera.contenido);

        const restantes = Array.from({ length: primera.totalPaginas - 1 }, (_, index) =>
          this.listar(tipo, '', estado, index + 1),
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

  crear(tipo: CatalogoTipo, request: CatalogoRequest): Observable<CatalogoItem> {
    return this.http
      .post<CatalogoRaw>(`${API_BASE_URL}/api/${tipo}`, this.cuerpo(tipo, request))
      .pipe(map((raw) => this.mapearItem(tipo, raw)));
  }

  actualizar(tipo: CatalogoTipo, id: number, request: CatalogoRequest): Observable<CatalogoItem> {
    return this.http
      .put<CatalogoRaw>(`${API_BASE_URL}/api/${tipo}/${id}`, this.cuerpo(tipo, request))
      .pipe(map((raw) => this.mapearItem(tipo, raw)));
  }

  cambiarEstado(tipo: CatalogoTipo, id: number, activo: boolean): Observable<CatalogoItem> {
    const params = new HttpParams().set('activo', String(activo));
    return this.http
      .patch<CatalogoRaw>(`${API_BASE_URL}/api/${tipo}/${id}/estado`, null, { params })
      .pipe(map((raw) => this.mapearItem(tipo, raw)));
  }

  eliminar(tipo: CatalogoTipo, id: number): Observable<void> {
    return this.http.delete<void>(`${API_BASE_URL}/api/${tipo}/${id}`);
  }

  private cuerpo(tipo: CatalogoTipo, request: CatalogoRequest): Record<string, unknown> {
    if (tipo === 'areas') {
      return {
        nombre: request.nombre.trim(),
      };
    }
    if (tipo === 'editoriales') {
      return { nombre: request.nombre.trim() };
    }
    if (tipo === 'tipos') {
      return { nombre: request.nombre.trim(), sw: request.sw ?? 0 };
    }
    return {
      nombre: request.nombre.trim(),
      apellidoPaterno: request.apellidoPaterno?.trim() || null,
      apellidoMaterno: request.apellidoMaterno?.trim() || null,
      genero: request.genero || null,
    };
  }

  private mapearPagina(tipo: CatalogoTipo, response: PaginaRaw): PaginaCatalogo {
    return {
      contenido: response.contenido.map((raw) => this.mapearItem(tipo, raw)),
      totalElementos: response.totalElementos,
      totalPaginas: response.totalPaginas,
      pagina: response.pagina,
      tamano: response.tamano,
    };
  }

  private mapearItem(tipo: CatalogoTipo, raw: CatalogoRaw): CatalogoItem {
    if (tipo === 'areas') {
      const area = raw as AreaRaw;
      return {
        id: area.coda,
        nombre: area.nombre,
        nombreCompleto: area.nombre,
        estado: area.estado,
        apellidoPaterno: null,
        apellidoMaterno: null,
        genero: null,
        sw: null,
      };
    }
    if (tipo === 'editoriales') {
      const editorial = raw as EditorialRaw;
      return {
        id: editorial.code,
        nombre: editorial.nombre,
        nombreCompleto: editorial.nombre,
        estado: editorial.estado,
        apellidoPaterno: null,
        apellidoMaterno: null,
        genero: null,
        sw: null,
      };
    }
    if (tipo === 'tipos') {
      const tipoTexto = raw as TipoRaw;
      return {
        id: tipoTexto.codtipo,
        nombre: tipoTexto.nombre,
        nombreCompleto: tipoTexto.nombre,
        estado: tipoTexto.estado,
        apellidoPaterno: null,
        apellidoMaterno: null,
        genero: null,
        sw: tipoTexto.sw,
      };
    }
    const autor = raw as AutorRaw;
    return {
      id: autor.coda,
      nombre: autor.nombre,
      nombreCompleto: autor.nombreCompleto,
      estado: autor.estado,
      apellidoPaterno: autor.apellidoPaterno,
      apellidoMaterno: autor.apellidoMaterno,
      genero: autor.genero,
      sw: null,
    };
  }
}
