import { HttpInterceptorFn } from '@angular/common/http';

import { readToken } from '../session/session.storage';

/**
 * Agrega el token JWT a todas las peticiones protegidas.
 * El login se excluye porque aun no existe una sesion activa.
 */
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  if (request.url.includes('/auth/login')) {
    return next(request);
  }

  const token = readToken();
  if (!token) {
    return next(request);
  }

  return next(
    request.clone({
      setHeaders: { Authorization: `Bearer ${token}` },
    }),
  );
};
