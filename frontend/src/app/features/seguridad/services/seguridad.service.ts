import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin, map, of, switchMap } from 'rxjs';

import { API_BASE_URL } from '../../../core/config/api.config';

export type EstadoFiltro = 'ACTIVOS' | 'BAJAS' | 'TODOS';

export interface Rol {
  codr: number;
  nombre: string;
  estado: number;
  totalMenus: number;
  totalUsuarios: number;
}

export interface PaginaRoles {
  contenido: Rol[];
  totalElementos: number;
  totalPaginas: number;
  pagina: number;
  tamano: number;
}

export interface Menu {
  codm: number;
  nombre: string;
  estado: number;
  totalProcesos: number;
}

export interface PaginaMenus {
  contenido: Menu[];
  totalElementos: number;
  totalPaginas: number;
  pagina: number;
  tamano: number;
}

export interface Proceso {
  codp: number;
  nombre: string;
  enlace: string;
  estado: number;
}

export interface PaginaProcesos {
  contenido: Proceso[];
  totalElementos: number;
  totalPaginas: number;
  pagina: number;
  tamano: number;
}

export interface UsuarioAsignacion {
  login: string;
  nombreCompleto: string;
  estado: number;
  totalRoles: number;
}

export interface PaginaUsuariosAsignacion {
  contenido: UsuarioAsignacion[];
  totalElementos: number;
  totalPaginas: number;
  pagina: number;
  tamano: number;
}

/**
 * Cliente HTTP de las pantallas de seguridad (B-15 a B-19).
 *
 * <p>Los metodos de listado devuelven paginas con el contrato comun
 * `{contenido,totalElementos,totalPaginas,pagina,tamano}`. Los metodos
 * `listarTodos*` recorren todas las paginas para llenar las listas dobles de
 * asignacion, donde se necesita el catalogo completo.</p>
 */
@Injectable({ providedIn: 'root' })
export class SeguridadService {
  private readonly http = inject(HttpClient);

  private readonly rolesUrl = `${API_BASE_URL}/api/roles`;
  private readonly menusUrl = `${API_BASE_URL}/api/menus`;
  private readonly procesosUrl = `${API_BASE_URL}/api/procesos`;
  private readonly asignacionesUrl = `${API_BASE_URL}/api/asignaciones`;

  // ------------------------------------------------------------------- roles

  listarRoles(filtro: string, estado: EstadoFiltro, pagina: number): Observable<PaginaRoles> {
    let params = new HttpParams().set('pagina', String(pagina)).set('estado', estado);
    if (filtro.trim()) params = params.set('filtro', filtro.trim());
    return this.http.get<PaginaRoles>(this.rolesUrl, { params });
  }

  crearRol(nombre: string): Observable<Rol> {
    return this.http.post<Rol>(this.rolesUrl, { nombre });
  }

  actualizarRol(codr: number, nombre: string): Observable<Rol> {
    return this.http.put<Rol>(`${this.rolesUrl}/${codr}`, { nombre });
  }

  cambiarEstadoRol(codr: number, activo: boolean): Observable<Rol> {
    return this.http.patch<Rol>(`${this.rolesUrl}/${codr}/estado`, null, {
      params: { activo: String(activo) },
    });
  }

  // ------------------------------------------------------------------- menus

  listarMenus(filtro: string, estado: EstadoFiltro, pagina: number): Observable<PaginaMenus> {
    let params = new HttpParams().set('pagina', String(pagina)).set('estado', estado);
    if (filtro.trim()) params = params.set('filtro', filtro.trim());
    return this.http.get<PaginaMenus>(this.menusUrl, { params });
  }

  crearMenu(nombre: string): Observable<Menu> {
    return this.http.post<Menu>(this.menusUrl, { nombre });
  }

  actualizarMenu(codm: number, nombre: string): Observable<Menu> {
    return this.http.put<Menu>(`${this.menusUrl}/${codm}`, { nombre });
  }

  cambiarEstadoMenu(codm: number, activo: boolean): Observable<Menu> {
    return this.http.patch<Menu>(`${this.menusUrl}/${codm}/estado`, null, {
      params: { activo: String(activo) },
    });
  }

  // ---------------------------------------------------------------- procesos

  listarProcesos(filtro: string, pagina: number): Observable<PaginaProcesos> {
    let params = new HttpParams().set('pagina', String(pagina));
    if (filtro.trim()) params = params.set('filtro', filtro.trim());
    return this.http.get<PaginaProcesos>(this.procesosUrl, { params });
  }

  // ------------------------------------------------------------ asignaciones

  listarUsuarios(filtro: string, pagina: number): Observable<PaginaUsuariosAsignacion> {
    let params = new HttpParams().set('pagina', String(pagina));
    if (filtro.trim()) params = params.set('filtro', filtro.trim());
    return this.http.get<PaginaUsuariosAsignacion>(`${this.asignacionesUrl}/usuarios`, { params });
  }

  procesosDeMenu(codm: number): Observable<number[]> {
    return this.http.get<number[]>(`${this.asignacionesUrl}/menus/${codm}/procesos`);
  }

  asignarProceso(codm: number, codp: number, asignado: boolean): Observable<number[]> {
    return this.http.patch<number[]>(
      `${this.asignacionesUrl}/menus/${codm}/procesos/${codp}`,
      null,
      { params: { asignado: String(asignado) } },
    );
  }

  menusDeRol(codr: number): Observable<number[]> {
    return this.http.get<number[]>(`${this.asignacionesUrl}/roles/${codr}/menus`);
  }

  asignarMenu(codr: number, codm: number, asignado: boolean): Observable<number[]> {
    return this.http.patch<number[]>(
      `${this.asignacionesUrl}/roles/${codr}/menus/${codm}`,
      null,
      { params: { asignado: String(asignado) } },
    );
  }

  rolesDeUsuario(login: string): Observable<number[]> {
    return this.http.get<number[]>(
      `${this.asignacionesUrl}/usuarios/${encodeURIComponent(login)}/roles`,
    );
  }

  asignarRolAUsuario(login: string, codr: number, asignado: boolean): Observable<number[]> {
    return this.http.patch<number[]>(
      `${this.asignacionesUrl}/usuarios/${encodeURIComponent(login)}/roles/${codr}`,
      null,
      { params: { asignado: String(asignado) } },
    );
  }

  // ------------------------------------------------------------------ utils

  listarTodosLosRoles(): Observable<Rol[]> {
    return this.todasLasPaginas((pagina) => this.listarRoles('', 'TODOS', pagina));
  }

  listarTodosLosMenus(): Observable<Menu[]> {
    return this.todasLasPaginas((pagina) => this.listarMenus('', 'TODOS', pagina));
  }

  listarTodosLosProcesos(): Observable<Proceso[]> {
    return this.todasLasPaginas((pagina) => this.listarProcesos('', pagina));
  }

  listarTodosLosUsuarios(): Observable<UsuarioAsignacion[]> {
    return this.todasLasPaginas((pagina) => this.listarUsuarios('', pagina));
  }

  private todasLasPaginas<T>(
    consultar: (pagina: number) => Observable<{
      contenido: T[];
      totalPaginas: number;
    }>,
  ): Observable<T[]> {
    return consultar(0).pipe(
      switchMap((primera) => {
        if (primera.totalPaginas <= 1) return of(primera.contenido);
        const restantes = Array.from({ length: primera.totalPaginas - 1 }, (_, index) =>
          consultar(index + 1),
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
}
