import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

interface HomeSection {
  title: string;
  text: string;
}

const HOME_SECTIONS: Record<string, HomeSection> = {
  bienvenida: {
    title: 'Bienvenido a la Biblioteca',
    text: 'Este portal reúne las opciones de acceso y gestión de los servicios bibliotecarios. Explora el menú para conocer sus secciones y procesos disponibles.',
  },
};

/**
 * Portada y contenido de "Inicio" (B-1). Las secciones de texto se resuelven
 * con el parametro `:section` de la ruta.
 */
@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  templateUrl: './dashboard-page.component.html',
  styleUrl: './dashboard-page.component.css',
})
export class DashboardPageComponent {
  private readonly authService = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  readonly session = this.authService.session;
  readonly section = signal(HOME_SECTIONS['bienvenida']);

  constructor() {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      this.section.set(HOME_SECTIONS[params.get('section') ?? ''] ?? HOME_SECTIONS['bienvenida']);
    });
  }

  get processCount(): number {
    return this.session()?.menus.reduce((total, menu) => total + menu.procesos.length, 0) ?? 0;
  }

  get menuCount(): number {
    return this.session()?.menus.length ?? 0;
  }
}
