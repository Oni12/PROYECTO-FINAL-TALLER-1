import { Routes } from '@angular/router';

import { authGuard } from './core/guards/auth.guard';
import { administratorGuard } from './core/guards/administrator.guard';
import { librarianGuard } from './core/guards/librarian.guard';
import { LayoutComponent } from './features/dashboard/pages/layout/layout.component';
import { DashboardPageComponent } from './features/dashboard/pages/dashboard-page.component';
import { AboutPageComponent } from './features/dashboard/pages/about-page.component';
import { GestionUsuariosPageComponent } from './features/usuarios/pages/gestion-usuarios-page.component';

/**
 * Rutas de la aplicacion.
 *
 * <p>`/movil` queda fuera del layout porque es una pantalla a pantalla completa.
 * El resto son hijas de `LayoutComponent` y usan `loadComponent` para cargar
 * cada modulo por separado. Los guardas reflejan los permisos del backend:
 * `authGuard` (sesion), `librarianGuard` (administrador o bibliotecario) y
 * `administratorGuard` (solo administrador).</p>
 */
export const routes: Routes = [
  {
    path: 'movil',
    loadComponent: () =>
      import('./features/movil/pages/movil-page.component').then(
        (m) => m.MovilPageComponent,
      ),
  },
  {
    path: '',
    component: LayoutComponent,
    children: [
      {
        path: '',
        pathMatch: 'full',
        component: DashboardPageComponent,
      },
      {
        path: 'dashboard',
        canActivate: [authGuard],
        component: DashboardPageComponent,
      },
      {
        path: 'gestionUsuarios',
        canActivate: [authGuard, administratorGuard],
        component: GestionUsuariosPageComponent,
      },
      {
        path: 'roles',
        canActivate: [authGuard, administratorGuard],
        loadComponent: () =>
          import('./features/seguridad/pages/roles-page.component').then(
            (m) => m.RolesPageComponent,
          ),
        data: { menu: 'GESTIÓN DE SEGURIDAD', submenu: 'Gestión Roles', slug: 'roles' },
      },
      {
        path: 'menus',
        canActivate: [authGuard, administratorGuard],
        loadComponent: () =>
          import('./features/seguridad/pages/menus-page.component').then(
            (m) => m.MenusPageComponent,
          ),
        data: { menu: 'GESTIÓN DE SEGURIDAD', submenu: 'Gestión Menús', slug: 'menus' },
      },
      {
        path: 'asignar-procesos',
        canActivate: [authGuard, administratorGuard],
        loadComponent: () =>
          import('./features/seguridad/pages/asignacion-page.component').then(
            (m) => m.AsignacionPageComponent,
          ),
        data: {
          menu: 'GESTIÓN DE SEGURIDAD',
          submenu: 'Asignar Procesos a Menú',
          slug: 'asignar-procesos',
          tipo: 'procesos',
        },
      },
      {
        path: 'asignar-menus',
        canActivate: [authGuard, administratorGuard],
        loadComponent: () =>
          import('./features/seguridad/pages/asignacion-page.component').then(
            (m) => m.AsignacionPageComponent,
          ),
        data: {
          menu: 'GESTIÓN DE SEGURIDAD',
          submenu: 'Asignar Menús a Rol',
          slug: 'asignar-menus',
          tipo: 'menus',
        },
      },
      {
        path: 'asignar-roles',
        canActivate: [authGuard, administratorGuard],
        loadComponent: () =>
          import('./features/seguridad/pages/asignacion-page.component').then(
            (m) => m.AsignacionPageComponent,
          ),
        data: {
          menu: 'GESTIÓN DE SEGURIDAD',
          submenu: 'Asignar Roles a Usuario',
          slug: 'asignar-roles',
          tipo: 'roles',
        },
      },
      {
        path: 'visor/:codt/:codtipo',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./features/consultas/pages/visor-documento-page.component').then(
            (m) => m.VisorDocumentoPageComponent,
          ),
      },
      {
        path: 'areas',
        canActivate: [authGuard, librarianGuard],
        loadComponent: () =>
          import('./features/catalogos/pages/catalogo-page.component').then(
            (m) => m.CatalogoPageComponent,
          ),
        data: { tipo: 'areas' },
      },
      {
        path: 'editoriales',
        canActivate: [authGuard, librarianGuard],
        loadComponent: () =>
          import('./features/catalogos/pages/catalogo-page.component').then(
            (m) => m.CatalogoPageComponent,
          ),
        data: { tipo: 'editoriales' },
      },
      {
        path: 'tipos',
        canActivate: [authGuard, librarianGuard],
        loadComponent: () =>
          import('./features/catalogos/pages/catalogo-page.component').then(
            (m) => m.CatalogoPageComponent,
          ),
        data: { tipo: 'tipos' },
      },
      {
        path: 'autores',
        canActivate: [authGuard, librarianGuard],
        loadComponent: () =>
          import('./features/catalogos/pages/catalogo-page.component').then(
            (m) => m.CatalogoPageComponent,
          ),
        data: { tipo: 'autores' },
      },
      {
        path: 'textos',
        canActivate: [authGuard, librarianGuard],
        loadComponent: () =>
          import('./features/textos/pages/textos-page.component').then(
            (m) => m.TextosPageComponent,
          ),
      },
      {
        path: 'ejemplares',
        canActivate: [authGuard, librarianGuard],
        loadComponent: () =>
          import('./features/ejemplares/pages/ejemplares-page.component').then(
            (m) => m.EjemplaresPageComponent,
          ),
      },
      {
        path: 'prestamos',
        canActivate: [authGuard, librarianGuard],
        loadComponent: () =>
          import('./features/prestamos/pages/prestamos-page.component').then(
            (m) => m.PrestamosPageComponent,
          ),
      },
      {
        path: 'devoluciones',
        canActivate: [authGuard, librarianGuard],
        loadComponent: () =>
          import('./features/devoluciones/pages/devoluciones-page.component').then(
            (m) => m.DevolucionesPageComponent,
          ),
        data: { modo: 'gestion' },
      },
      {
        path: 'anular-devoluciones',
        canActivate: [authGuard, librarianGuard],
        loadComponent: () =>
          import('./features/devoluciones/pages/devoluciones-page.component').then(
            (m) => m.DevolucionesPageComponent,
          ),
        data: { modo: 'anular' },
      },
      {
        path: 'busquedas',
        canActivate: [authGuard, librarianGuard],
        loadComponent: () =>
          import('./features/consultas/pages/consultas-page.component').then(
            (m) => m.ConsultasPageComponent,
          ),
      },
      {
        path: 'usuarios',
        pathMatch: 'full',
        redirectTo: '/gestionUsuarios',
      },
      {
        path: 'inicio',
        pathMatch: 'full',
        redirectTo: '/inicio/bienvenida',
      },
      {
        path: 'inicio/:section',
        component: DashboardPageComponent,
      },
      {
        path: 'quienes-somos',
        pathMatch: 'full',
        redirectTo: '/quienes-somos/mision',
      },
      {
        path: 'quienes-somos/:section',
        component: AboutPageComponent,
      },
      {
        path: 'login',
        component: DashboardPageComponent,
      },
    ],
  },
  {
    path: '**',
    redirectTo: '',
  },
];
