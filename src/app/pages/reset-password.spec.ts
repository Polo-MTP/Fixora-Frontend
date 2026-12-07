import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ResetPassword } from './reset-password';

describe('ResetPassword', () => {
  let http: HttpTestingController;

  beforeEach(async () => {
    sessionStorage.clear();

    await TestBed.configureTestingModule({
      imports: [ResetPassword],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    vi.useRealTimers();
    http.verify();
  });

  it('valida el formato del código de 6 dígitos y la coincidencia de contraseñas', () => {
    const fixture = TestBed.createComponent(ResetPassword);
    const component = fixture.componentInstance;

    component.email = 'proveedor@fixora.test';
    component.code = '12ab';
    component.newPassword = 'NuevaPassword123!';
    component.confirmPassword = 'NuevaPassword123!';
    component.submit();

    http.expectNone('/api/auth/reset-password');
    expect(component.errorMessage()).toContain('6 dígitos');

    component.code = '123456';
    component.confirmPassword = 'OtraPassword123!';
    component.submit();

    http.expectNone('/api/auth/reset-password');
    expect(component.errorMessage()).toContain('no coincide');
  });

  it('restablece la contraseña con código válido y limpia los datos sensibles', () => {
    const fixture = TestBed.createComponent(ResetPassword);
    const component = fixture.componentInstance;

    component.email = '  proveedor@fixora.test ';
    component.code = '123456';
    component.newPassword = 'NuevaPassword123!';
    component.confirmPassword = 'NuevaPassword123!';
    component.submit();

    const request = http.expectOne('/api/auth/reset-password');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      email: 'proveedor@fixora.test',
      code: '123456',
      newPassword: 'NuevaPassword123!',
    });
    request.flush({ message: 'Contraseña actualizada.' });

    expect(component.completed()).toBe(true);
    expect(component.code).toBe('');
    expect(component.newPassword).toBe('');
    expect(component.confirmPassword).toBe('');
    expect(sessionStorage.length).toBe(0);
  });

  it('muestra mensaje de código expirado cuando la API indica expiración', () => {
    const fixture = TestBed.createComponent(ResetPassword);
    const component = fixture.componentInstance;

    component.email = 'proveedor@fixora.test';
    component.code = '123456';
    component.newPassword = 'NuevaPassword123!';
    component.confirmPassword = 'NuevaPassword123!';
    component.submit();

    http
      .expectOne('/api/auth/reset-password')
      .flush(
        { code: 'CODE_EXPIRED', message: 'El código ha expirado.' },
        { status: 400, statusText: 'Bad Request' },
      );

    expect(component.completed()).toBe(false);
    expect(component.errorMessage()).toContain('ha expirado');
  });

  it('muestra mensaje de código incorrecto cuando la API rechaza el código', () => {
    const fixture = TestBed.createComponent(ResetPassword);
    const component = fixture.componentInstance;

    component.email = 'proveedor@fixora.test';
    component.code = '999999';
    component.newPassword = 'NuevaPassword123!';
    component.confirmPassword = 'NuevaPassword123!';
    component.submit();

    http
      .expectOne('/api/auth/reset-password')
      .flush(
        { code: 'INVALID_CODE', message: 'Código inválido.' },
        { status: 400, statusText: 'Bad Request' },
      );

    expect(component.completed()).toBe(false);
    expect(component.errorMessage()).toContain('incorrecto');
  });

  it('muestra mensaje de intentos excedidos ante 429 o código bloqueado', () => {
    const fixture = TestBed.createComponent(ResetPassword);
    const component = fixture.componentInstance;

    component.email = 'proveedor@fixora.test';
    component.code = '123456';
    component.newPassword = 'NuevaPassword123!';
    component.confirmPassword = 'NuevaPassword123!';
    component.submit();

    http
      .expectOne('/api/auth/reset-password')
      .flush(
        { code: 'MAX_ATTEMPTS', message: 'Demasiados intentos.' },
        { status: 429, statusText: 'Too Many Requests' },
      );

    expect(component.errorMessage()).toContain('máximo de intentos');
  });

  it('permite reenviar el código con contador de 60 segundos usando POST /api/auth/forgot-password', () => {
    vi.useFakeTimers();

    const fixture = TestBed.createComponent(ResetPassword);
    const component = fixture.componentInstance;

    try {
      component.email = 'proveedor@fixora.test';
      component.resendCode();

      const first = http.expectOne('/api/auth/forgot-password');
      expect(first.request.body).toEqual({ email: 'proveedor@fixora.test' });
      first.flush({ message: 'OK' });

      expect(component.resendCooldown()).toBe(60);
      expect(component.statusMessage()).toContain('nuevo código');

      component.resendCode();
      http.expectNone('/api/auth/forgot-password');

      vi.advanceTimersByTime(60_000);
      expect(component.resendCooldown()).toBe(0);

      component.resendCode();
      http.expectOne('/api/auth/forgot-password').flush({ message: 'OK' });
      expect(component.resendCooldown()).toBe(60);
    } finally {
      fixture.destroy();
    }
  });
});

