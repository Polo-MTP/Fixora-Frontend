import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { RecoverPassword } from './recover-password';

describe('RecoverPassword', () => {
  let http: HttpTestingController;
  let router: Router;

  beforeEach(async () => {
    sessionStorage.clear();

    await TestBed.configureTestingModule({
      imports: [RecoverPassword],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    vi.useRealTimers();
    http.verify();
  });

  it('valida el correo antes de consultar la API', () => {
    const fixture = TestBed.createComponent(RecoverPassword);
    const component = fixture.componentInstance;

    component.email = 'correo-invalido';
    component.submit();

    http.expectNone('/api/auth/forgot-password');
    expect(component.errorMessage()).toBe('Escribe un correo electrónico válido.');
  });

  it('envía la solicitud de recuperación y muestra un mensaje genérico sin revelar si existe el correo', () => {
    const fixture = TestBed.createComponent(RecoverPassword);
    const component = fixture.componentInstance;

    component.email = '  proveedor@fixora.test  ';
    component.submit();

    const request = http.expectOne('/api/auth/forgot-password');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ email: 'proveedor@fixora.test' });
    request.flush({ message: 'OK' });

    expect(component.sent()).toBe(true);
    expect(component.statusMessage()).toContain('Si el correo está registrado');
    expect(sessionStorage.length).toBe(0);

    fixture.destroy();
  });

  it('controla el contador de reenvío de 60 segundos antes de permitir otro envío', () => {
    vi.useFakeTimers();

    const fixture = TestBed.createComponent(RecoverPassword);
    const component = fixture.componentInstance;

    try {
      component.email = 'proveedor@fixora.test';
      component.submit();

      http.expectOne('/api/auth/forgot-password').flush({ message: 'OK' });
      expect(component.resendCooldown()).toBe(60);

      // Bloqueado mientras corre el contador.
      component.resend();
      http.expectNone('/api/auth/forgot-password');

      vi.advanceTimersByTime(30_000);
      expect(component.resendCooldown()).toBe(30);

      component.resend();
      http.expectNone('/api/auth/forgot-password');

      vi.advanceTimersByTime(30_000);
      expect(component.resendCooldown()).toBe(0);

      // Permitido al terminar el contador usando el endpoint documentado.
      component.resend();
      const resendRequest = http.expectOne('/api/auth/forgot-password');
      expect(resendRequest.request.body).toEqual({ email: 'proveedor@fixora.test' });
      resendRequest.flush({ message: 'OK' });
      expect(component.resendCooldown()).toBe(60);
    } finally {
      fixture.destroy();
    }
  });

  it('navega a /restablecer-contrasena pasando el correo por estado de navegación', () => {
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(RecoverPassword);
    const component = fixture.componentInstance;

    component.email = 'proveedor@fixora.test';
    component.submit();
    http.expectOne('/api/auth/forgot-password').flush({ message: 'OK' });

    component.goToReset();
    expect(navigateSpy).toHaveBeenCalledWith(['/restablecer-contrasena'], {
      state: { email: 'proveedor@fixora.test' },
    });

    fixture.destroy();
  });

  it('muestra un mensaje claro ante límite de intentos (429)', () => {
    const fixture = TestBed.createComponent(RecoverPassword);
    const component = fixture.componentInstance;

    component.email = 'proveedor@fixora.test';
    component.submit();
    http
      .expectOne('/api/auth/forgot-password')
      .flush({ message: 'Too many requests' }, { status: 429, statusText: 'Too Many Requests' });

    expect(component.errorMessage()).toContain('Demasiados intentos');
    expect(component.sent()).toBe(false);
  });
});

