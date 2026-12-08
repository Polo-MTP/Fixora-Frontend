import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  Router,
  RouterStateSnapshot,
  UrlTree,
  provideRouter,
} from '@angular/router';
import { Observable } from 'rxjs';

import { authGuard, guestGuard, roleGuard } from './session.guards';
import { SessionService } from './session.service';

describe('session guards', () => {
  let http: HttpTestingController;
  let session: SessionService;
  let router: Router;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    http = TestBed.inject(HttpTestingController);
    session = TestBed.inject(SessionService);
    router = TestBed.inject(Router);
  });

  afterEach(() => http.verify());

  function enter(role: string): { get: () => boolean | UrlTree | undefined } {
    let result: boolean | UrlTree | undefined;
    const route = { data: { roles: [role] } } as unknown as ActivatedRouteSnapshot;
    const state = { url: `/${role}` } as RouterStateSnapshot;
    const guard = TestBed.runInInjectionContext(() => roleGuard(route, state)) as Observable<
      boolean | UrlTree
    >;
    guard.subscribe((value) => {
      result = value;
    });
    return { get: () => result };
  }

  function enterProtected(url: string): { get: () => boolean | UrlTree | undefined } {
    let result: boolean | UrlTree | undefined;
    const route = { data: {} } as unknown as ActivatedRouteSnapshot;
    const state = { url } as RouterStateSnapshot;
    const guard = TestBed.runInInjectionContext(() => authGuard(route, state)) as Observable<
      boolean | UrlTree
    >;
    guard.subscribe((value) => {
      result = value;
    });
    return { get: () => result };
  }

  function enterGuest(): { get: () => boolean | UrlTree | undefined } {
    let result: boolean | UrlTree | undefined;
    const route = { data: {} } as unknown as ActivatedRouteSnapshot;
    const state = { url: '/login' } as RouterStateSnapshot;
    const guard = TestBed.runInInjectionContext(() => guestGuard(route, state)) as Observable<
      boolean | UrlTree
    >;
    guard.subscribe((value) => {
      result = value;
    });
    return { get: () => result };
  }

  it('sends unauthenticated visitors to login with the destination', () => {
    const result = enter('administrador').get() as UrlTree;
    expect(router.serializeUrl(result)).toBe('/login?returnUrl=%2Fadministrador');

    const protectedResult = enterProtected('/inicio').get() as UrlTree;
    expect(router.serializeUrl(protectedResult)).toBe('/login?returnUrl=%2Finicio');
  });

  it('uses the current API role to allow or deny access', () => {
    session.save({ accessToken: 'access', refreshToken: 'refresh', role: 'administrador' });
    const denied = enter('administrador');
    http.expectOne('/api/me').flush({ data: { user: { role: 'cliente' } } });
    expect(router.serializeUrl(denied.get() as UrlTree)).toBe('/sin-permiso');
    expect(session.current()?.role).toBe('cliente');

    const allowed = enter('cliente');
    http.expectOne('/api/me').flush({ data: { user: { role: 'cliente' } } });
    expect(allowed.get()).toBe(true);
  });

  it('clears the session and redirects to login when /api/me returns 401', () => {
    session.save({ accessToken: 'expired', refreshToken: 'refresh', role: 'proveedor' });
    const result = enter('proveedor');
    http.expectOne('/api/me').flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(session.current()).toBeNull();
    expect(router.serializeUrl(result.get() as UrlTree)).toBe('/login?returnUrl=%2Fproveedor');
  });

  it('allows unauthenticated users to visit /login', () => {
    expect(enterGuest().get()).toBe(true);
    http.expectNone('/api/me');
  });

  it('redirects authenticated users away from /login according to their role', () => {
    session.save({ accessToken: 'access', refreshToken: 'refresh', role: 'proveedor' });
    const result = enterGuest();
    http.expectOne('/api/me').flush({ data: { user: { role: 'proveedor', status: 'ACTIVO' } } });

    expect(router.serializeUrl(result.get() as UrlTree)).toBe('/proveedor');
  });

  it('redirects pending providers away from /login to /estado-solicitud', () => {
    session.save({ accessToken: 'access', refreshToken: 'refresh', role: 'proveedor' });
    const result = enterGuest();
    http.expectOne('/api/me').flush({
      data: { user: { role: 'proveedor', status: 'POR_APROBAR' } },
    });

    expect(router.serializeUrl(result.get() as UrlTree)).toBe('/estado-solicitud');
  });

  it('allows /login and clears stale session if /api/me rejects the token', () => {
    session.save({ accessToken: 'stale', refreshToken: 'stale-refresh', role: 'proveedor' });
    const result = enterGuest();
    http.expectOne('/api/me').flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(session.current()).toBeNull();
    expect(result.get()).toBe(true);
  });
});
