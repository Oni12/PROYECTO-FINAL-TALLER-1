import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';

import { AuthService } from '../services/auth.service';

/**
 * Exige el rol ADMINISTRADOR. Se usa en las rutas de seguridad (B-15 a B-19) y
 * en la gestion de usuarios (B-4).
 */
export const administratorGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const isAdministrator = authService.session()?.roles.some(
    (role) => role.nombre.trim().toLocaleUpperCase() === 'ADMINISTRADOR',
  );

  return isAdministrator ? true : router.parseUrl('/dashboard');
};
