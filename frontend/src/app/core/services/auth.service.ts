import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, finalize, map, switchMap, tap } from 'rxjs';

import { API_BASE_URL } from '../config/api.config';
import {
  ActiveRoleResponse,
  AuthSession,
  LoginRequest,
  LoginResponse,
  ProfileResponse,
  UserContextResponse,
} from '../models/auth.models';

const SESSION_STORAGE_KEY = 'biblioteca.auth.session.v2';
const LEGACY_SESSION_STORAGE_KEY = 'biblioteca.auth.session';

/**
 * Sesion del usuario en el navegador.
 *
 * <p>Guarda el token, el perfil, los roles y los menus del rol activo en
 * `sessionStorage` para sobrevivir a una recarga. El login encadena
 * `/auth/login` con `/auth/perfil` para tener el contexto completo antes de
 * navegar.</p>
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  readonly session = signal<AuthSession | null>(this.restoreSession());

  login(credentials: LoginRequest): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(API_BASE_URL + '/auth/login', credentials)
      .pipe(
        switchMap((response) =>
          this.http
            .get<UserContextResponse>(API_BASE_URL + '/auth/perfil', {
              headers: { Authorization: `Bearer ${response.token}` },
            })
            .pipe(
              tap((context) =>
                this.saveSession({
                  ...response,
                  ...context,
                  rolActivo: null,
                  menus: [],
                }),
              ),
              map(() => response),
            ),
        ),
      );
  }

  activateRole(codr: number): Observable<ActiveRoleResponse> {
    return this.http
      .post<ActiveRoleResponse>(API_BASE_URL + '/auth/active-role', { codr })
      .pipe(
        tap((activeContext) => {
          const current = this.session();
          if (current) {
            this.saveSession({
              ...current,
              rolActivo: activeContext.rolActivo,
              menus: activeContext.menus,
            });
          }
        }),
      );
  }

  updateProfilePhoto(file: File): Observable<string> {
    const formData = new FormData();
    formData.append('foto', file, file.name);

    return this.http.put<ProfileResponse>(API_BASE_URL + '/auth/perfil/foto', formData).pipe(
      tap((profile) => {
        const current = this.session();
        if (current) {
          this.saveSession({ ...current, perfil: profile });
        }
      }),
      switchMap(() => this.getProfilePhoto()),
    );
  }

  getProfilePhoto(): Observable<string> {
    return this.http
      .get(API_BASE_URL + '/auth/perfil/foto', { responseType: 'blob' })
      .pipe(switchMap((photo) => this.blobToDataUrl(photo)));
  }

  private blobToDataUrl(blob: Blob): Observable<string> {
    return new Observable((subscriber) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          subscriber.next(reader.result);
          subscriber.complete();
        } else {
          subscriber.error(new Error('No se pudo convertir la foto.'));
        }
      };
      reader.onerror = () => subscriber.error(reader.error ?? new Error('No se pudo leer la foto.'));
      reader.readAsDataURL(blob);
      return () => reader.abort();
    });
  }

  logout(): Observable<void> {
    return this.http.post<void>(API_BASE_URL + '/auth/logout', {}).pipe(
      finalize(() => this.clearSession()),
    );
  }

  private clearSession(): void {
    this.session.set(null);
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
      sessionStorage.removeItem(LEGACY_SESSION_STORAGE_KEY);
    }
  }

  getToken(): string | null {
    return this.session()?.token ?? null;
  }

  private saveSession(session: AuthSession): void {
    this.session.set(session);
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
      sessionStorage.removeItem(LEGACY_SESSION_STORAGE_KEY);
    }
  }

  private restoreSession(): AuthSession | null {
    if (typeof sessionStorage === 'undefined') {
      return null;
    }

    try {
      const storedSession = sessionStorage.getItem(SESSION_STORAGE_KEY);
      if (storedSession) {
        const session = JSON.parse(storedSession) as AuthSession;
        return {
          ...session,
          rolActivo: session.rolActivo ?? null,
          menus: Array.isArray(session.menus) ? session.menus : [],
        };
      }

      const legacySession = sessionStorage.getItem(LEGACY_SESSION_STORAGE_KEY);
      if (!legacySession) {
        return null;
      }

      const previous = JSON.parse(legacySession) as LoginResponse & UserContextResponse;
      const migrated: AuthSession = {
        token: previous.token,
        username: previous.username,
        user: previous.user,
        cedula: previous.cedula,
        perfil: previous.perfil,
        roles: previous.roles,
        fecha: previous.fecha,
        rolActivo: null,
        menus: [],
      };
      sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(migrated));
      sessionStorage.removeItem(LEGACY_SESSION_STORAGE_KEY);
      return migrated;
    } catch {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
      sessionStorage.removeItem(LEGACY_SESSION_STORAGE_KEY);
      return null;
    }
  }
}
