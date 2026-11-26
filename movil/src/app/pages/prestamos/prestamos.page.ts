import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AlertController, IonicModule } from '@ionic/angular';
import { Subscription, finalize, firstValueFrom } from 'rxjs';

import { Prestamo } from '../../core/models/prestamo.models';
import { AuthService } from '../../core/services/auth.service';
import { PrestamosService } from '../../core/services/prestamos.service';
import {
  colorPrestamo,
  etiquetaPrestamo,
  etiquetaTipoPrestamo,
  formatearFecha,
} from '../../core/utils/formato';

/**
 * Pantalla posterior al login: lista los prestamos de la persona autenticada.
 * Al tocar un prestamo se despliega su detalle con los libros incluidos.
 */
@Component({
  selector: 'app-prestamos',
  standalone: true,
  imports: [IonicModule],
  templateUrl: './prestamos.page.html',
  styleUrl: './prestamos.page.scss',
})
export class PrestamosPage implements OnInit, OnDestroy {
  private readonly auth = inject(AuthService);
  private readonly prestamosService = inject(PrestamosService);
  private readonly router = inject(Router);
  private readonly alert = inject(AlertController);
  private peticion?: Subscription;

  readonly session = this.auth.session;
  readonly cargando = signal(true);
  readonly error = signal('');
  readonly prestamos = signal<Prestamo[]>([]);

  readonly nombreUsuario = computed(
    () =>
      this.auth.session()?.perfil.nombreCompleto ||
      this.auth.session()?.username ||
      'Usuario',
  );

  readonly formatearFecha = formatearFecha;
  readonly etiquetaPrestamo = etiquetaPrestamo;
  readonly colorPrestamo = colorPrestamo;
  readonly etiquetaTipoPrestamo = etiquetaTipoPrestamo;

  ngOnInit(): void {
    const actual = this.session();
    if (!actual) {
      this.router.navigateByUrl('/login', { replaceUrl: true });
      return;
    }
    this.cargar();
  }

  ngOnDestroy(): void {
    this.peticion?.unsubscribe();
  }

  refrescar(event: Event): void {
    this.cargar(event);
  }

  reintentar(): void {
    this.cargar();
  }

  async salir(): Promise<void> {
    const alerta = await this.alert.create({
      header: 'Cerrar sesión',
      message: '¿Desea salir de la aplicación?',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: 'Salir', role: 'destructive' },
      ],
    });

    await alerta.present();
    const { role } = await alerta.onDidDismiss();
    if (role !== 'destructive') return;

    await firstValueFrom(this.auth.logout());
    this.router.navigateByUrl('/login', { replaceUrl: true });
  }

  private cargar(event?: Event): void {
    const codper = this.session()?.perfil.codper;
    if (!codper) {
      this.router.navigateByUrl('/login', { replaceUrl: true });
      return;
    }

    this.peticion?.unsubscribe();
    if (!event) {
      this.cargando.set(true);
    }
    this.error.set('');

    this.peticion = this.prestamosService
      .historialUsuario(codper)
      .pipe(
        finalize(() => {
          this.cargando.set(false);
          (event?.target as HTMLIonRefresherElement | undefined)?.complete();
        }),
      )
      .subscribe({
        next: (historial) => this.prestamos.set(historial.prestamos ?? []),
        error: (error: HttpErrorResponse) => this.error.set(this.mensajeError(error)),
      });
  }

  private mensajeError(error: HttpErrorResponse): string {
    if (error.status === 0) {
      return 'No se pudo conectar con el servidor. Revise la red y la dirección del backend.';
    }
    if (error.status === 401 || error.status === 403) {
      this.auth.limpiarSesion();
      this.router.navigateByUrl('/login', { replaceUrl: true });
      return 'La sesión expiró. Ingrese nuevamente.';
    }
    const message = error.error?.message;
    if (typeof message === 'string' && message.trim()) return message;
    return 'No se pudieron cargar los préstamos. Intente nuevamente.';
  }
}
