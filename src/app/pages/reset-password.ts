import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Subscription, finalize, interval, take } from 'rxjs';

import { AuthApi } from '../auth/auth-api';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CODE_PATTERN = /^\d{6}$/;
const MIN_PASSWORD_LENGTH = 8;
const RESEND_COOLDOWN_SECONDS = 60;

@Component({
  selector: 'app-reset-password',
  imports: [FormsModule, RouterLink],
  templateUrl: './reset-password.html',
  styleUrl: './reset-password.css',
})
export class ResetPassword {
  private readonly auth = inject(AuthApi);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private cooldownSub?: Subscription;

  email = '';
  code = '';
  newPassword = '';
  confirmPassword = '';

  showNewPassword = false;
  showConfirmPassword = false;

  readonly loading = signal(false);
  readonly resending = signal(false);
  readonly completed = signal(false);
  readonly errorMessage = signal('');
  readonly statusMessage = signal('');
  readonly resendCooldown = signal(0);

  constructor() {
    const navState = this.router.getCurrentNavigation()?.extras.state as
      | { email?: unknown }
      | undefined;
    const browserState =
      typeof history !== 'undefined' ? (history.state as { email?: unknown } | null) : null;
    const initialEmail = navState?.email ?? browserState?.email;

    if (typeof initialEmail === 'string' && EMAIL_PATTERN.test(initialEmail.trim())) {
      this.email = initialEmail.trim();
    }

    this.destroyRef.onDestroy(() => this.cooldownSub?.unsubscribe());
  }

  get isEmailValid(): boolean {
    return EMAIL_PATTERN.test(this.email.trim());
  }

  get isCodeValid(): boolean {
    return CODE_PATTERN.test(this.code.trim());
  }

  get isPasswordValid(): boolean {
    return this.newPassword.length >= MIN_PASSWORD_LENGTH;
  }

  get passwordsMatch(): boolean {
    return this.newPassword.length > 0 && this.newPassword === this.confirmPassword;
  }

  get canSubmit(): boolean {
    return (
      !this.loading() &&
      !this.completed() &&
      this.isEmailValid &&
      this.isCodeValid &&
      this.isPasswordValid &&
      this.passwordsMatch
    );
  }

  submit(): void {
    if (this.loading() || this.completed()) return;

    this.errorMessage.set('');
    this.statusMessage.set('');

    if (!this.isEmailValid) {
      this.errorMessage.set('Escribe un correo electrónico válido.');
      return;
    }

    if (!this.isCodeValid) {
      this.errorMessage.set('Ingresa el código de 6 dígitos enviado a tu correo.');
      return;
    }

    if (!this.isPasswordValid) {
      this.errorMessage.set(
        `La nueva contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`,
      );
      return;
    }

    if (!this.passwordsMatch) {
      this.errorMessage.set('La confirmación de contraseña no coincide.');
      return;
    }

    this.loading.set(true);

    this.auth
      .resetPassword(this.email.trim(), this.code.trim(), this.newPassword)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: () => {
          this.completed.set(true);
          this.code = '';
          this.newPassword = '';
          this.confirmPassword = '';
          this.statusMessage.set(
            'Tu contraseña se restableció correctamente. Ya puedes iniciar sesión.',
          );
        },
        error: (error: unknown) => {
          this.errorMessage.set(this.mapResetError(error));
        },
      });
  }

  resendCode(): void {
    const email = this.email.trim();
    if (
      this.resending() ||
      this.loading() ||
      this.resendCooldown() > 0 ||
      !EMAIL_PATTERN.test(email)
    ) {
      return;
    }

    this.resending.set(true);
    this.errorMessage.set('');
    this.statusMessage.set('');

    this.auth
      .forgotPassword(email)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.resending.set(false)),
      )
      .subscribe({
        next: () => {
          this.statusMessage.set(
            'Si el correo está registrado, enviamos un nuevo código de 6 dígitos.',
          );
          this.startCooldown();
        },
        error: (error: unknown) => {
          if (error instanceof HttpErrorResponse && error.status === 429) {
            this.errorMessage.set(
              'Demasiados intentos. Espera unos minutos antes de solicitar otro código.',
            );
            return;
          }
          this.errorMessage.set(
            'No se pudo reenviar el código. Intenta de nuevo en unos momentos.',
          );
        },
      });
  }

  private startCooldown(): void {
    this.cooldownSub?.unsubscribe();
    this.resendCooldown.set(RESEND_COOLDOWN_SECONDS);

    this.cooldownSub = interval(1000)
      .pipe(take(RESEND_COOLDOWN_SECONDS), takeUntilDestroyed(this.destroyRef))
      .subscribe((elapsed) => {
        this.resendCooldown.set(RESEND_COOLDOWN_SECONDS - elapsed - 1);
      });
  }

  private mapResetError(error: unknown): string {
    if (!(error instanceof HttpErrorResponse)) {
      return 'No se pudo restablecer la contraseña. Intenta de nuevo.';
    }

    const body = error.error as { message?: unknown; code?: unknown } | null;
    const rawCode = typeof body?.code === 'string' ? body.code : '';
    const rawMessage = typeof body?.message === 'string' ? body.message : '';
    const detail = `${rawCode} ${rawMessage}`.toLowerCase();

    if (
      error.status === 429 ||
      /exced|intentos|too_many|rate.?limit|attempts|max/.test(detail)
    ) {
      return 'Has excedido el número máximo de intentos. Solicita un nuevo código.';
    }

    if (error.status === 410 || /expir|caduc|vencid/.test(detail)) {
      return 'El código ha expirado. Solicita un nuevo código para continuar.';
    }

    if (
      error.status === 400 ||
      error.status === 422 ||
      /inval|incorrect|wrong|c[oó]digo|no v[aá]lido/.test(detail)
    ) {
      return 'El código es incorrecto o ya no es válido. Verifícalo o solicita uno nuevo.';
    }

    return 'No se pudo restablecer la contraseña. Verifica los datos e intenta de nuevo.';
  }
}

