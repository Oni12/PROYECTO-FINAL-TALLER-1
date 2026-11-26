import { Routes } from '@angular/router';

import { authGuard } from './core/guards/auth.guard';

/**
 * Pantalla de inicio (login) y listado de prestamos de la persona autenticada.
 * Ambas paginas se cargan de forma diferida.
 */
export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./pages/login/login.page').then((m) => m.LoginPage),
  },
  {
    path: 'prestamos',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/prestamos/prestamos.page').then((m) => m.PrestamosPage),
  },
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  { path: '**', redirectTo: 'login' },
];
