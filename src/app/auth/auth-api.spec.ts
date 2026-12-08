import { provideHttpClient } from '@angular/common/http';
import {
    HttpTestingController,
    provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { AuthApi } from './auth-api';
import { SessionService } from './session.service';

describe('AuthApi.login', () => {
    let api: AuthApi;
    let http: HttpTestingController;
    let session: SessionService;

    beforeEach(() => {
        sessionStorage.clear();

        TestBed.configureTestingModule({
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
            ],
        });

        api = TestBed.inject(AuthApi);
        http = TestBed.inject(HttpTestingController);
        session = TestBed.inject(SessionService);
    });

    afterEach(() => {
        http.verify();
    });

    it('envía las credenciales y guarda la sesión de una cuenta activa', () => {
        api.login('admin@fixora.test', 'clave-valida').subscribe();

        const request = http.expectOne('/api/auth/login');

        expect(request.request.method).toBe('POST');
        expect(request.request.body).toEqual({
            email: 'admin@fixora.test',
            password: 'clave-valida',
        });

        request.flush({
            message: 'Inicio de sesión exitoso.',
            user: {
                id: '10',
                email: 'admin@fixora.test',
                role: 'administrador',
                status: 'activo',
            },
            tokens: {
                accessToken: 'access-token',
                refreshToken: 'refresh-token',
            },
        });

        expect(session.current()).toEqual({
            accessToken: 'access-token',
            refreshToken: 'refresh-token',
            role: 'administrador',
        });
    });

    it('no crea una sesión cuando la API pide el tercer factor', () => {
        let result: unknown;

        api.login('admin@fixora.test', 'clave-valida').subscribe((value) => {
            result = value;
        });

        http.expectOne('/api/auth/login').flush({
            nextStep: 'third-factor',
            challengeId: 'challenge-123',
        });

        expect(result).toEqual({
            nextStep: 'third-factor',
            challengeId: 'challenge-123',
        });
        expect(session.current()).toBeNull();
    });

    it('no guarda sesión cuando el inicio de sesión es rechazado', () => {
        let errorStatus = 0;

        api.login('admin@fixora.test', 'clave-incorrecta').subscribe({
            error: (err) => {
                errorStatus = err.status;
            },
        });

        http.expectOne('/api/auth/login').flush(
            { message: 'Credenciales inválidas.' },
            { status: 401, statusText: 'Unauthorized' },
        );

        expect(errorStatus).toBe(401);
        expect(session.current()).toBeNull();
        expect(sessionStorage.getItem('fixora-session')).toBeNull();
    });

    it('renueva los tokens mediante POST /api/auth/refresh y actualiza la sesión', () => {
        session.save({
            accessToken: 'old-access',
            refreshToken: 'old-refresh',
            role: 'proveedor',
        });

        let renewed: unknown;
        api.refresh().subscribe((tokens) => {
            renewed = tokens;
        });

        const request = http.expectOne('/api/auth/refresh');
        expect(request.request.method).toBe('POST');
        expect(request.request.body).toEqual({ refreshToken: 'old-refresh' });

        request.flush({
            tokens: {
                accessToken: 'new-access',
                refreshToken: 'new-refresh',
            },
        });

        expect(renewed).toEqual({
            accessToken: 'new-access',
            refreshToken: 'new-refresh',
        });
        expect(session.current()).toEqual({
            accessToken: 'new-access',
            refreshToken: 'new-refresh',
            role: 'proveedor',
        });
    });

    it('cierra sesión enviando el refresh token y limpia sessionStorage', () => {
        session.save({
            accessToken: 'access-token',
            refreshToken: 'refresh-token',
            role: 'proveedor',
        });

        api.logout().subscribe();

        const request = http.expectOne('/api/auth/logout');
        expect(request.request.method).toBe('POST');
        expect(request.request.body).toEqual({ refreshToken: 'refresh-token' });
        request.flush({ ok: true });

        expect(session.current()).toBeNull();
        expect(sessionStorage.getItem('fixora-session')).toBeNull();
    });

    it('limpia tokens y datos de sesión al cerrar sesión aunque la API falle', () => {
        session.save({
            accessToken: 'access-token',
            refreshToken: 'refresh-token',
            role: 'proveedor',
        });

        let failed = false;
        api.logout().subscribe({
            error: () => {
                failed = true;
            },
        });

        const request = http.expectOne('/api/auth/logout');
        expect(request.request.method).toBe('POST');
        expect(request.request.body).toEqual({ refreshToken: 'refresh-token' });
        request.flush(
            { message: 'Error interno.' },
            { status: 500, statusText: 'Internal Server Error' },
        );

        expect(failed).toBe(true);
        expect(session.current()).toBeNull();
        expect(sessionStorage.getItem('fixora-session')).toBeNull();
    });

    it('envía la solicitud de recuperación a POST /api/auth/forgot-password', () => {
        api.forgotPassword('  proveedor@fixora.test  ').subscribe();

        const request = http.expectOne('/api/auth/forgot-password');
        expect(request.request.method).toBe('POST');
        expect(request.request.body).toEqual({ email: 'proveedor@fixora.test' });
        request.flush({ message: 'Solicitud procesada.' });
    });

    it('envía el restablecimiento de contraseña a POST /api/auth/reset-password', () => {
        api.resetPassword('  proveedor@fixora.test ', ' 123456 ', 'NuevaPassword123!').subscribe();

        const request = http.expectOne('/api/auth/reset-password');
        expect(request.request.method).toBe('POST');
        expect(request.request.body).toEqual({
            email: 'proveedor@fixora.test',
            code: '123456',
            newPassword: 'NuevaPassword123!',
        });
        request.flush({ message: 'Contraseña actualizada.' });
    });
});