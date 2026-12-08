import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { vi } from 'vitest';

import { App } from './app';
import { SessionService } from './auth/session.service';

describe('App', () => {
  beforeEach(async () => {
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
  });

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render the app name', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('header a')?.textContent).toContain('Fixora');
  });

  it('limpia la sesión y redirige con replaceUrl al cerrar sesión aunque falle la API', () => {
    const session = TestBed.inject(SessionService);
    const router = TestBed.inject(Router);
    const http = TestBed.inject(HttpTestingController);
    const navigateSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    session.save({ accessToken: 'a', refreshToken: 'r', role: 'proveedor' });

    const fixture = TestBed.createComponent(App);
    fixture.componentInstance.logout();

    const req = http.expectOne('/api/auth/logout');
    expect(req.request.body).toEqual({ refreshToken: 'r' });
    req.flush({ message: 'Error' }, { status: 500, statusText: 'Server Error' });

    expect(session.current()).toBeNull();
    expect(navigateSpy).toHaveBeenCalledWith('/login', { replaceUrl: true });
  });
});
