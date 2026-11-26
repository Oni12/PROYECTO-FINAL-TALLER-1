import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { finalize } from 'rxjs';

import { AuthService } from '../../core/services/auth.service';

/**
 * Pantalla 8.1 del enunciado: inicio de sesion con `Login` y `password`.
 * Consume `POST /auth/login` y luego `GET /auth/perfil` para conocer el
 * `codper` de la persona autenticada.
 */
@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, IonicModule],
  templateUrl: './login.page.html',
  styleUrl: './login.page.scss',
})
export class LoginPage implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly form = this.fb.nonNullable.group({
    username: ['', [Validators.required, Validators.maxLength(15)]],
    password: ['', [Validators.required, Validators.maxLength(200)]],
  });

  readonly cargando = signal(false);
  readonly error = signal('');

  ngOnInit(): void {
    if (this.auth.autenticado()) {
      this.router.navigateByUrl('/prestamos', { replaceUrl: true });
    }
  }

  ingresar(): void {
    if (this.cargando()) return;

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('Ingrese su login y su password.');
      return;
    }

    this.cargando.set(true);
    this.error.set('');

    this.auth
      .login(this.form.getRawValue())
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: () => this.router.navigateByUrl('/prestamos', { replaceUrl: true }),
        error: (error: HttpErrorResponse) => this.error.set(this.mensajeError(error)),
      });
  }

  campoInvalido(nombre: 'username' | 'password'): boolean {
    const control = this.form.controls[nombre];
    return control.invalid && (control.dirty || control.touched);
  }

  private mensajeError(error: HttpErrorResponse): string {
    const message = error.error?.message;
    if (typeof message === 'string' && message.trim()) return message;
    if (error.status === 0) {
      return 'No se pudo conectar con el servidor. Verifique que el backend esté encendido.';
    }
    if (error.status === 401 || error.status === 403) {
      return 'Login o password incorrectos.';
    }
    if (error.status === 400) return 'Revise los datos ingresados.';
    return 'No se pudo iniciar sesión. Intente nuevamente.';
  }
}
