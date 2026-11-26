import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';

import { AuthService } from '../../../core/services/auth.service';
import { etiquetaPrestamo, formatearFecha } from '../../../shared/utils/formato';
import { HistorialUsuario, ConsultaService } from '../../consultas/services/consultas.service';

/**
 * Modulo 8 del enunciado: pantalla de inicio (login) y listado de los prestamos
 * de la persona autenticada, con el detalle de los libros que tiene cada uno.
 */
@Component({
  selector: 'app-movil-page',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './movil-page.component.html',
  styleUrl: './movil-page.component.css',
})
export class MovilPageComponent implements OnInit, OnDestroy {
  private readonly auth = inject(AuthService);
  private readonly consultas = inject(ConsultaService);
  private loginRequest?: Subscription;
  private historialRequest?: Subscription;

  readonly session = this.auth.session;
  readonly cargando = signal(false);
  readonly ingresando = signal(false);
  readonly error = signal('');
  readonly errorLogin = signal('');
  readonly historial = signal<HistorialUsuario | null>(null);
  readonly abierto = signal<number | null>(null);

  credenciales = { username: '', password: '' };

  ngOnInit(): void {
    if (this.session()) this.cargarPrestamos();
  }

  ngOnDestroy(): void {
    this.loginRequest?.unsubscribe();
    this.historialRequest?.unsubscribe();
  }

  ingresar(): void {
    if (this.ingresando()) return;
    const username = this.credenciales.username.trim();
    const password = this.credenciales.password;
    if (!username || !password) {
      this.errorLogin.set('Ingresa tu usuario y tu clave.');
      return;
    }

    this.ingresando.set(true);
    this.errorLogin.set('');
    this.loginRequest = this.auth.login({ username, password }).subscribe({
      next: () => {
        this.ingresando.set(false);
        this.credenciales = { username: '', password: '' };
        this.cargarPrestamos();
      },
      error: (error: HttpErrorResponse) => {
        this.ingresando.set(false);
        this.errorLogin.set(this.mensajeError(error, 'No se pudo iniciar sesión.'));
      },
    });
  }

  salir(): void {
    this.auth.logout().subscribe({
      next: () => this.limpiar(),
      error: () => {
        this.limpiar();
      },
    });
  }

  alternarDetalle(copp: number): void {
    this.abierto.set(this.abierto() === copp ? null : copp);
  }

  estadoVisible(estado: number, pendiente: boolean, vencido: boolean): string {
    return etiquetaPrestamo(estado, pendiente, vencido);
  }

  fechaVisible(fecha: string | null): string {
    return formatearFecha(fecha);
  }

  private cargarPrestamos(): void {
    const actual = this.session();
    if (!actual) return;

    this.historialRequest?.unsubscribe();
    this.cargando.set(true);
    this.error.set('');
    this.historialRequest = this.consultas.historialUsuario(actual.perfil.codper).subscribe({
      next: (historial) => {
        this.historial.set(historial);
        this.cargando.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.cargando.set(false);
        this.error.set(this.mensajeError(error, 'No se pudieron cargar tus préstamos.'));
      },
    });
  }

  private limpiar(): void {
    this.historial.set(null);
    this.abierto.set(null);
    this.error.set('');
  }

  private mensajeError(error: HttpErrorResponse, fallback: string): string {
    const message = error.error?.message;
    if (typeof message === 'string' && message.trim()) return message;
    if (error.status === 0) return 'No se pudo conectar con el servidor.';
    if (error.status === 401 || error.status === 403) return 'Usuario o clave incorrectos.';
    return fallback;
  }
}
