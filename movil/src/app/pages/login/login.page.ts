import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { IonicModule, AlertController } from '@ionic/angular';
import { finalize } from 'rxjs';

import { getApiBaseUrl, guardarApiBaseUrl } from '../../core/config/api.config';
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
  private readonly alert = inject(AlertController);

  readonly form = this.fb.nonNullable.group({
    username: ['', [Validators.required, Validators.maxLength(15)]],
    password: ['', [Validators.required, Validators.maxLength(200)]],
  });

  readonly cargando = signal(false);
  readonly error = signal('');
  /** Direccion del backend que se esta usando en este momento. */
  readonly servidor = signal(getApiBaseUrl());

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

  /** Abre un cuadro para cambiar la direccion del backend sin recompilar el APK. */
  async configurarServidor(): Promise<void> {
    const alerta = await this.alert.create({
      header: 'Direccion del servidor',
      message:
        'Tunel: https://algo.trycloudflare.com  ·  Wi-Fi: http://192.168.1.20:8080  ·  ' +
        'Deje el campo vacio para volver a la direccion incluida en el APK.',
      inputs: [
        {
          name: 'direccion',
          type: 'url',
          value: getApiBaseUrl(),
          placeholder: 'https://... o http://IP:8080',
        },
      ],
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Guardar',
          handler: (datos: { direccion?: string }) => {
            let direccion = (datos.direccion ?? '').trim();
            if (direccion && !/^https?:\/\//i.test(direccion)) {
              direccion = `http://${direccion}`;
            }
            guardarApiBaseUrl(direccion);
            this.servidor.set(getApiBaseUrl());
            this.error.set('');
          },
        },
      ],
    });

    await alerta.present();
  }

  private mensajeError(error: HttpErrorResponse): string {
    const message = error.error?.message;
    if (typeof message === 'string' && message.trim()) return message;
    if (error.status === 0) {
      return `No se pudo conectar con ${this.servidor() || 'el servidor'}. Revise la red o cambie la direccion en «Servidor».`;
    }
    if (error.status === 401 || error.status === 403) {
      return 'Login o password incorrectos.';
    }
    if (error.status === 400) return 'Revise los datos ingresados.';
    return 'No se pudo iniciar sesión. Intente nuevamente.';
  }
}
