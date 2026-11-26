import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';

import { AuthService } from '../services/auth.service';

/**
 * Exige una sesion iniciada. Si no hay sesion redirige a la portada, donde se
 * abre el dialogo de login.
 */
export const authGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  return authService.session() ? true : router.parseUrl('/');
};
