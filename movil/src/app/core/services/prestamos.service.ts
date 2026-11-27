import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { getApiBaseUrl } from '../config/api.config';
import { HistorialUsuario } from '../models/prestamo.models';

/**
 * Consultas del modulo movil. Reutiliza el endpoint B-20 del backend para
 * obtener los prestamos de una persona con el detalle de sus libros.
 */
@Injectable({ providedIn: 'root' })
export class PrestamosService {
  private readonly http = inject(HttpClient);

  historialUsuario(codper: number): Observable<HistorialUsuario> {
    return this.http.get<HistorialUsuario>(
      `${getApiBaseUrl()}/api/consultas/prestamos-por-usuario/${codper}`,
    );
  }
}
