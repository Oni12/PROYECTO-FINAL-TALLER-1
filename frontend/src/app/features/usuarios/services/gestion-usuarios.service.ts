import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin, map, of, switchMap } from 'rxjs';

import { API_BASE_URL } from '../../../core/config/api.config';

export type TipoPersonalFiltro = 'TODOS' | 'A' | 'P';
export type EstadoPersonalFiltro = 'ACTIVOS' | 'BAJAS' | 'TODOS';

export interface GestionUsuario {
  codper: number;
  nombre: string;
  apellidoPaterno: string | null;
  apellidoMaterno: string | null;
  nombreCompleto: string;
  ci: number | null;
  genero: string | null;
  tipoPersonal: string | null;
  estado: number;
  foto: string | null;
  login: string | null;
  tieneAcceso: boolean;
  telefonos: string[];
}

export interface PaginaGestionUsuarios {
  contenido: GestionUsuario[];
  totalElementos: number;
  totalPaginas: number;
  pagina: number;
  tamano: number;
}

export interface GestionUsuarioRequest {
  nombre: string;
  apellidoPaterno: string;
  apellidoMaterno: string;
  ci: number;
  genero: 'F' | 'M';
  tipoPersonal: 'A' | 'P';
  telefonos: string[];
}

export interface GestionUsuarioAccesoRequest {
  login: string;
  password: string;
}

export interface GestionUsuarioPasswordRequest {
  password: string;
}

/**
 * Cliente de la gestion de personas y credenciales (B-4). Incluye datos
 * personales, acceso (login/clave), estado, foto y listado completo para los
 * selectores de prestamos e historial.
 */
@Injectable({ providedIn: 'root' })
export class GestionUsuariosService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${API_BASE_URL}/api/usuarios`;

  listar(filtro: string, tipo: TipoPersonalFiltro, estado: EstadoPersonalFiltro, pagina: number) {
    let params = new HttpParams().set('tipoPersonal', tipo).set('estado', estado).set('pagina', pagina);
    if (filtro.trim()) params = params.set('filtro', filtro.trim());
    return this.http.get<PaginaGestionUsuarios>(this.endpoint, { params });
  }

  listarTodos(): Observable<GestionUsuario[]> {
    return this.listar('', 'TODOS', 'ACTIVOS', 0).pipe(
      switchMap((primera) => {
        if (primera.totalPaginas <= 1) return of(primera.contenido);

        const restantes = Array.from({ length: primera.totalPaginas - 1 }, (_, index) =>
          this.listar('', 'TODOS', 'ACTIVOS', index + 1),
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

  crear(request: GestionUsuarioRequest): Observable<GestionUsuario> {
    return this.http.post<GestionUsuario>(this.endpoint, request);
  }

  actualizar(codper: number, request: GestionUsuarioRequest): Observable<GestionUsuario> {
    return this.http.put<GestionUsuario>(`${this.endpoint}/${codper}`, request);
  }

  cambiarEstado(codper: number, activo: boolean): Observable<GestionUsuario> {
    return this.http.patch<GestionUsuario>(`${this.endpoint}/${codper}/estado`, { activo });
  }

  guardarAcceso(codper: number, request: GestionUsuarioAccesoRequest): Observable<GestionUsuario> {
    return this.http.put<GestionUsuario>(`${this.endpoint}/${codper}/acceso`, request);
  }

  actualizarPassword(codper: number, request: GestionUsuarioPasswordRequest): Observable<GestionUsuario> {
    return this.http.patch<GestionUsuario>(`${this.endpoint}/${codper}/acceso/password`, request);
  }

  guardarFoto(codper: number, file: File): Observable<GestionUsuario> {
    const data = new FormData();
    data.append('foto', file, file.name);
    return this.http.put<GestionUsuario>(`${this.endpoint}/${codper}/foto`, data);
  }

  obtenerFoto(codper: number): Observable<Blob> {
    return this.http.get(`${this.endpoint}/${codper}/foto`, { responseType: 'blob' });
  }
}
