import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Subscription, finalize, interval, take } from 'rxjs';

import { AuthApi } from '../auth/auth-api';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RESEND_COOLDOWN_SECONDS = 60;
const GENERIC_SENT_MESSAGE =
  'Si el correo está registrado, recibirás un código de 6 dígitos en unos minutos.';

@Component({
  selector: 'app-recover-password',
  imports: [FormsModule, RouterLink],
  templateUrl: './recover-password.html',
  styleUrl: './recover-password.css',
})
export class RecoverPassword {
  private readonly auth = inject(AuthApi);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private cooldownSub?: Subscription;

  email = '';

  readonly loading = signal(false);
  readonly sent = signal(false);
  readonly submittedEmail = signal('');
  readonly statusMessage = signal('');
  readonly errorMessage = signal('');
  readonly resendCooldown = signal(0);

  constructor() {
    this.destroyRef.onDestroy(() => this.cooldownSub?.unsubscribe());
  }

  get isEmailValid(): boolean {
    return EMAIL_PATTERN.test(this.email.trim());
  }

  submit(): void {
    const email = this.email.trim();
    if (this.loading()) return;

    if (!EMAIL_PATTERN.test(email)) {
      this.errorMessage.set('Escribe un correo electrónico válido.');
      return;
    }

    this.requestCode(email);
  }

  resend(): void {
    const email = (this.submittedEmail() || this.email).trim();
    if (this.loading() || this.resendCooldown() > 0 || !EMAIL_PATTERN.test(email)) return;

    this.requestCode(email);
  }

  goToReset(): void {
    const email = (this.submittedEmail() || this.email).trim();
    void this.router.navigate(['/restablecer-contrasena'], {
      state: email ? { email } : undefined,
    });
  }

  private requestCode(email: string): void {
    this.loading.set(true);
    this.errorMessage.set('');
    this.statusMessage.set('');

    this.auth
      .forgotPassword(email)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: () => {
          this.sent.set(true);
          this.submittedEmail.set(email);
          this.statusMessage.set(GENERIC_SENT_MESSAGE);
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
            'No se pudo procesar tu solicitud. Intenta de nuevo en unos momentos.',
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
}

