import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';

import { AuthService } from '../services/auth.service';

/**
 * Permite el acceso a ADMINISTRADOR y BIBLIOTECARIO. Se usa en catalogo,
 * material, prestamos, devoluciones y consultas.
 */
const ROLES_PERMITIDOS = new Set(['ADMINISTRADOR', 'BIBLIOTECARIO']);

export const librarianGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const isAllowed = authService.session()?.roles.some((role) =>
    ROLES_PERMITIDOS.has(role.nombre.trim().toLocaleUpperCase()),
  );

  return isAllowed ? true : router.parseUrl('/dashboard');
};
