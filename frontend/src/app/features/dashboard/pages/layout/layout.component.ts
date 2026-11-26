import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { Router, RouterLink, RouterOutlet } from '@angular/router';

import { AuthService } from '../../../../core/services/auth.service';
import { UserModalComponent } from '../../../auth/components/user-modal/user-modal.component';
import { LoginComponent } from '../../../auth/pages/login/login.component';

/**
 * Estructura principal (B-1): encabezado con usuario, menu lateral con los
 * procesos del rol activo y el area de contenido de las rutas hijas.
 */
@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [RouterLink, RouterOutlet, UserModalComponent, LoginComponent],
  templateUrl: './layout.component.html',
  styleUrl: './layout.component.css',
})
export class LayoutComponent implements OnInit, OnDestroy {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly session = this.authService.session;
  readonly dateValue = new Date().toISOString().slice(0, 10);
  readonly currentDate = new Intl.DateTimeFormat('es-ES', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })
    .format(new Date())
    .toUpperCase();

  profileOpen = false;
  loginOpen = this.router.url.startsWith('/login');
  menuOpen = false;
  isChangingRole = false;
  roleChangeError = '';
  isLoggingOut = false;
  logoutError = '';
  avatarImage = 'avatar.png';
  private avatarLoadVersion = 0;

  ngOnInit(): void {
    this.loadProfilePhoto();
    this.activateFirstRoleIfNeeded();
  }

  ngOnDestroy(): void {
    this.avatarLoadVersion += 1;
  }

  setAvatarImage(image: string): void {
    this.avatarImage = image;
  }

  private loadProfilePhoto(): void {
    const current = this.session();
    const loadVersion = ++this.avatarLoadVersion;
    if (!current || !current.perfil.foto) {
      this.setAvatarImage('avatar.png');
      return;
    }

    this.authService.getProfilePhoto().subscribe({
      next: (photo) => {
        if (loadVersion !== this.avatarLoadVersion || this.session()?.token !== current.token) {
          return;
        }
        this.setAvatarImage(photo);
      },
      error: () => {
        if (loadVersion === this.avatarLoadVersion && this.session()?.token === current.token) {
          this.setAvatarImage('avatar.png');
        }
      },
    });
  }

  get displayName(): string {
    return this.session()?.perfil.nombreCompleto ?? 'Invitado';
  }

  get roles() {
    return this.session()?.roles ?? [];
  }

  get activeRoleCode(): number | '' {
    const current = this.session();
    return current?.rolActivo?.codr ?? current?.roles[0]?.codr ?? '';
  }

  get menus() {
    return (this.session()?.menus ?? []).filter(
      (menu) => menu.nombreMenu.trim().toLocaleLowerCase() !== 'inicio',
    );
  }

  onRoleChange(event: Event): void {
    const select = event.target as HTMLSelectElement;
    const codr = Number(select.value);
    const previousRole = this.session()?.rolActivo?.codr ?? '';
    if (!Number.isInteger(codr) || codr <= 0 || codr === previousRole) return;

    this.isChangingRole = true;
    this.roleChangeError = '';
    this.authService.activateRole(codr).subscribe({
      next: () => {
        this.isChangingRole = false;
      },
      error: () => {
        this.isChangingRole = false;
        select.value = String(previousRole || this.session()?.roles[0]?.codr || '');
        this.roleChangeError = 'No se pudieron cargar los menús de ese rol. Inténtalo de nuevo.';
      },
    });
  }

  toggleProfile(): void {
    this.profileOpen = !this.profileOpen;
  }

  toggleMenu(): void {
    this.menuOpen = !this.menuOpen;
  }

  closeMenu(): void {
    this.menuOpen = false;
  }

  openLogin(): void {
    this.profileOpen = false;
    this.loginOpen = true;
    void this.router.navigate(['/login']);
  }

  closeLogin(): void {
    this.loginOpen = false;
    if (this.router.url.startsWith('/login')) {
      void this.router.navigate(['/']);
    }
  }

  onAuthenticated(): void {
    this.loginOpen = false;
    this.loadProfilePhoto();
    this.activateFirstRoleIfNeeded();
    void this.router.navigate(['/dashboard']);
  }

  private activateFirstRoleIfNeeded(): void {
    const current = this.session();
    const firstRole = current?.roles[0];
    if (!current || current.rolActivo || !firstRole || this.isChangingRole) return;

    this.isChangingRole = true;
    this.roleChangeError = '';
    this.authService.activateRole(firstRole.codr).subscribe({
      next: () => {
        this.isChangingRole = false;
      },
      error: () => {
        this.isChangingRole = false;
        this.roleChangeError = 'No se pudo activar automáticamente el rol. Inténtalo de nuevo.';
      },
    });
  }

  logout(): void {
    if (this.isLoggingOut) return;

    this.isLoggingOut = true;
    this.logoutError = '';
    this.profileOpen = false;
    this.authService.logout().subscribe({
      next: () => {
        this.isLoggingOut = false;
        this.resetProfilePhoto();
        void this.router.navigate(['/']);
      },
      error: () => {
        this.isLoggingOut = false;
        this.resetProfilePhoto();
        this.logoutError = 'Esta sesión se cerró en este dispositivo, pero no se pudo confirmar el cierre de las demás. Conéctate al servidor e inténtalo de nuevo.';
        void this.router.navigate(['/']);
      },
    });
  }

  closeProfile(): void {
    this.profileOpen = false;
  }

  private resetProfilePhoto(): void {
    this.avatarLoadVersion += 1;
    this.setAvatarImage('avatar.png');
  }
}
