import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_BASE_URL } from '../../../core/config/api.config';
import { Prestamo } from '../../prestamos/services/prestamos.service';

export interface FormatoDigital {
  codtipo: number;
  tipoNombre: string;
  docum: string;
}

export interface TextoDigital {
  codt: number;
  titulo: string;
  areaNombre: string | null;
  editorialNombre: string | null;
  formatos: FormatoDigital[];
}

export interface Disponibilidad {
  codt: number;
  titulo: string;
  totalEjemplares: number;
  disponibles: number;
}

export interface HistorialUsuario {
  codper: number;
  nombreCompleto: string;
  ci: number;
  prestamos: Prestamo[];
}

/** Fila de "Ejemplares encontrados" en la pantalla B-20. */
export interface EjemplarDigital {
  codt: number;
  codtipo: number;
  titulo: string;
  autores: string | null;
  areaNombre: string | null;
  editorialNombre: string | null;
  fechapub: string | null;
  tipoNombre: string;
  docum: string;
}

export interface PaginaEjemplaresDigitales {
  contenido: EjemplarDigital[];
  totalElementos: number;
  totalPaginas: number;
  pagina: number;
  tamano: number;
}

export interface FiltrosEjemplaresDigitales {
  titulo?: string;
  autor?: string;
  coda?: number | null;
  code?: number | null;
  codtipo?: number | null;
  pagina?: number;
}

/**
 * Cliente HTTP de la pantalla B-20: textos digitales, disponibilidad, prestamos
 * vencidos e historial por persona.
 */
@Injectable({ providedIn: 'root' })
export class ConsultaService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${API_BASE_URL}/api/consultas`;

  textosDigitales(): Observable<TextoDigital[]> {
    return this.http.get<TextoDigital[]>(`${this.endpoint}/textos-digitales`);
  }

  ejemplaresDigitales(filtros: FiltrosEjemplaresDigitales): Observable<PaginaEjemplaresDigitales> {
    let params = new HttpParams().set('pagina', String(filtros.pagina ?? 0));
    const titulo = filtros.titulo?.trim();
    const autor = filtros.autor?.trim();
    if (titulo) params = params.set('titulo', titulo);
    if (autor) params = params.set('autor', autor);
    if (filtros.coda) params = params.set('coda', String(filtros.coda));
    if (filtros.code) params = params.set('code', String(filtros.code));
    if (filtros.codtipo) params = params.set('codtipo', String(filtros.codtipo));
    return this.http.get<PaginaEjemplaresDigitales>(`${this.endpoint}/ejemplares-digitales`, { params });
  }

  disponibilidad(codt: number): Observable<Disponibilidad> {
    const params = new HttpParams().set('codt', String(codt));
    return this.http.get<Disponibilidad>(`${this.endpoint}/disponibilidad`, { params });
  }

  prestamosVencidos(): Observable<Prestamo[]> {
    return this.http.get<Prestamo[]>(`${this.endpoint}/prestamos-vencidos`);
  }

  historialUsuario(codper: number): Observable<HistorialUsuario> {
    return this.http.get<HistorialUsuario>(`${this.endpoint}/prestamos-por-usuario/${codper}`);
  }
}
