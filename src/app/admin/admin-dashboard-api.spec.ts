import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AdminDashboardApi } from './admin-dashboard-api';
describe('AdminDashboardApi', () => {
  let api: AdminDashboardApi;
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(AdminDashboardApi);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());
  it('delega el periodo predeterminado al servidor sin enviar fechas vacías', () => {
    api.get({ from: '', to: '' }).subscribe();
    const request = http.expectOne('/api/admin/dashboard');
    expect(request.request.method).toBe('GET');
    expect(request.request.params.keys()).toEqual([]);
    request.flush({ data: {} });
  });
  it('envía fechas inclusivas y conserva importes monetarios y zona horaria de la API', () => {
    const data = {
      period: { from: '2026-11-01', to: '2026-11-30', timezone: 'America/Mexico_City' },
      commissions: { commission_amount: '123456.78' },
    };
    api
      .get({ from: '2026-11-01', to: '2026-11-30' })
      .subscribe((result) => expect(result).toEqual(data));
    const request = http.expectOne((req) => req.url === '/api/admin/dashboard');
    expect(request.request.params.get('from')).toBe('2026-11-01');
    expect(request.request.params.get('to')).toBe('2026-11-30');
    request.flush({ data });
  });
});
