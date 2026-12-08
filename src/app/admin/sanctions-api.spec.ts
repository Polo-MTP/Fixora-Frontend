import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { SanctionsApi, type SanctionInput } from './sanctions-api';

describe('SanctionsApi', () => {
  let api: SanctionsApi;
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(SanctionsApi);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());
  it('consulta filtros y paginación y conserva IDs grandes como cadenas', () => {
    api
      .list({ userId: '9007199254740993', type: 'usuario_problematico', status: 'vigente' }, 2)
      .subscribe();
    const request = http.expectOne((req) => req.url === '/api/sanctions');
    expect(request.request.params.get('user_id')).toBe('9007199254740993');
    expect(request.request.params.get('page')).toBe('2');
    expect(request.request.params.get('type')).toBe('usuario_problematico');
    expect(request.request.params.get('status')).toBe('vigente');
    request.flush({ data: { items: [], pagination: { page: 2 } } });
  });
  it('omite filtros vacíos y consulta el reporte autenticado', () => {
    api.list({ userId: '', type: '', status: '' }).subscribe();
    const request = http.expectOne((req) => req.url === '/api/sanctions');
    expect(request.request.params.keys().sort()).toEqual(['limit', 'page']);
    request.flush({ data: { items: [], pagination: {} } });
    api.report('41').subscribe();
    http.expectOne('/api/reports/41').flush({ data: { id: '41', reported_id: '8' } });
  });
  it('aplica la sanción vinculada y retira usando solo el motivo', () => {
    const input: SanctionInput = {
      user_id: '8',
      report_id: '41',
      type: 'baja_reputacion',
      reason: 'Motivo documentado',
    };
    api.apply(input).subscribe();
    const apply = http.expectOne('/api/sanctions');
    expect(apply.request.method).toBe('POST');
    expect(apply.request.body).toEqual(input);
    apply.flush({ data: { id: '55' } });
    api.lift('55', 'Corrección verificada').subscribe();
    const lift = http.expectOne('/api/sanctions/55/lift');
    expect(lift.request.method).toBe('POST');
    expect(lift.request.body).toEqual({ reason: 'Corrección verificada' });
    lift.flush({ data: { id: '55', status: 'retirada' } });
  });
});
