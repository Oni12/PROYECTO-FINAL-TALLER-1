import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, finalize, map, of, switchMap } from 'rxjs';

import { getApiBaseUrl } from '../config/api.config';
import {
  AuthSession,
  LoginRequest,
  LoginResponse,
  UserContextResponse,
} from '../models/auth.models';
import {
  clearStoredSession,
  readSession,
  readToken,
  writeSession,
} from '../session/session.storage';

/**
 * Autenticacion del modulo movil.
 *
 * Encadena `POST /auth/login` con `GET /auth/perfil` para obtener el `codper`
 * que usa el listado de prestamos. La sesion se conserva en `localStorage`
 * para que el usuario no tenga que ingresar de nuevo al cerrar la aplicacion.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly sessionSignal = signal<AuthSession | null>(readSession());

  /** Sesion actual (solo lectura). */
  readonly session = this.sessionSignal.asReadonly();
  readonly autenticado = computed(() => this.sessionSignal() !== null);

  login(credentials: LoginRequest): Observable<AuthSession> {
    return this.http
      .post<LoginResponse>(`${getApiBaseUrl()}/auth/login`, credentials)
      .pipe(
        switchMap((login) =>
          this.http
            .get<UserContextResponse>(`${getApiBaseUrl()}/auth/perfil`, {
              headers: { Authorization: `Bearer ${login.token}` },
            })
            .pipe(
              map((context) => {
                const session: AuthSession = { ...login, ...context };
                writeSession(session);
                this.sessionSignal.set(session);
                return session;
              }),
            ),
        ),
      );
  }

  /** Cierra la sesion en el backend y siempre limpia el almacenamiento local. */
  logout(): Observable<void> {
    return this.http.post<void>(`${getApiBaseUrl()}/auth/logout`, {}).pipe(
      catchError(() => of(void 0)),
      finalize(() => this.limpiarSesion()),
    );
  }

  /** Descarta la sesion local sin llamar al backend. */
  limpiarSesion(): void {
    clearStoredSession();
    this.sessionSignal.set(null);
  }

  getToken(): string | null {
    return this.sessionSignal()?.token ?? readToken();
  }
}
