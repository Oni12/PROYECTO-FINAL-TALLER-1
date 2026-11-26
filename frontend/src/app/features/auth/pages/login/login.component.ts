import { HttpErrorResponse } from '@angular/common/http';
import { Component, EventEmitter, Output, inject } from '@angular/core';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';

import { LoginResponse } from '../../../../core/models/auth.models';
import { AuthService } from '../../../../core/services/auth.service';

const notBlankValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  return typeof control.value === 'string' && control.value.trim().length === 0
    ? { blank: true }
    : null;
};

/**
 * Pagina de login que se muestra en la ruta `/login`; envuelve el modal de
 * autenticacion sobre el layout.
 */
@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css',
})
export class LoginComponent {
  private readonly authService = inject(AuthService);

  @Output() readonly cancelled = new EventEmitter<void>();
  @Output() readonly authenticated = new EventEmitter<LoginResponse>();

  readonly loginForm = new FormGroup({
    username: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, notBlankValidator, Validators.maxLength(15)],
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, notBlankValidator, Validators.maxLength(128)],
    }),
  });

  loginError = '';
  isLoggingIn = false;

  get usernameControl(): FormControl<string> {
    return this.loginForm.controls.username;
  }

  get passwordControl(): FormControl<string> {
    return this.loginForm.controls.password;
  }

  submit(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isLoggingIn = true;
    this.loginError = '';

    this.authService.login(this.loginForm.getRawValue()).subscribe({
      next: (response) => {
        this.isLoggingIn = false;
        this.authenticated.emit(response);
      },
      error: (error: unknown) => {
        this.isLoggingIn = false;
        this.loginError = this.getLoginErrorMessage(error);
      },
    });
  }

  cancel(): void {
    this.cancelled.emit();
  }

  private getLoginErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 0) {
        return 'No se pudo conectar con el backend. Verifica que esté ejecutándose en el puerto 8080.';
      }

      const payload = this.getErrorPayload(error.error);
      if (typeof payload?.message === 'string') {
        return payload.message;
      }

      if (error.status === 401) {
        return 'Usuario o contraseña incorrectos';
      }
    }

    return 'No fue posible iniciar sesión. Intenta nuevamente.';
  }

  private getErrorPayload(errorBody: unknown): { message?: unknown } | null {
    if (typeof errorBody === 'object' && errorBody !== null) {
      return errorBody as { message?: unknown };
    }

    if (typeof errorBody === 'string') {
      try {
        const parsed: unknown = JSON.parse(errorBody);
        return typeof parsed === 'object' && parsed !== null
          ? (parsed as { message?: unknown })
          : null;
      } catch {
        return null;
      }
    }

    return null;
  }
}
