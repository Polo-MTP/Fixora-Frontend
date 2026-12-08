import { Component } from '@angular/core';
import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { AdminDashboardApi, type DashboardSummary } from '../../admin/admin-dashboard-api';
import { SupplierNotices } from '../../admin/supplier-notices';
import { AdminDashboard } from './admin-dashboard';

@Component({ selector: 'app-supplier-notices', template: '' })
class NoticeStub {}
const data: DashboardSummary = {
  period: { from: '2026-11-01', to: '2026-11-30', timezone: 'America/Mexico_City' },
  suppliers: {
    pending_review: 3,
    awaiting_documents: 2,
    approved_total: 20,
    received_in_period: 8,
  },
  services: {
    total: 5,
    emergencies: 2,
    by_status: {
      pendiente: 1,
      aceptada: 0,
      agendada: 0,
      en_camino: 0,
      llegado: 1,
      completada: 3,
      cancelada: 0,
      expirada: 0,
    },
  },
  reports: {
    open: 4,
    open_by_priority: { baja: 0, media: 1, alta: 2, urgente: 1 },
    created_in_period: 6,
  },
  commissions: {
    payments: 3,
    gross_amount: '1000.00',
    commission_amount: '100.00',
    commission_paid: '60.00',
    commission_pending: '40.00',
    pending_total: '250.00',
  },
};
describe('Tablero administrativo', () => {
  const api = { get: vi.fn() };
  beforeEach(() => {
    sessionStorage.clear();
    api.get.mockReset().mockReturnValue(of(structuredClone(data)));
    TestBed.configureTestingModule({
      imports: [AdminDashboard],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        { provide: AdminDashboardApi, useValue: api },
      ],
    });
    TestBed.overrideComponent(AdminDashboard, {
      remove: { imports: [SupplierNotices] },
      add: { imports: [NoticeStub] },
    });
  });
  it('muestra cifras reales y diferencia el pendiente global del pendiente del periodo', () => {
    const fixture = TestBed.createComponent(AdminDashboard);
    fixture.detectChanges();
    const view = fixture.nativeElement as HTMLElement;
    expect(view.textContent).toContain('Proveedores por aprobar');
    expect(view.textContent).toContain('America/Mexico_City');
    expect(view.textContent).toContain('$40.00');
    expect(view.textContent).toContain('$250.00');
    expect(view.textContent).not.toContain('datos ilustrativos');
    expect(view.querySelectorAll('progress')).toHaveLength(8);
  });
  it('actualiza la vista después de una respuesta asíncrona sin forzar detección', async () => {
    const response = new Subject<DashboardSummary>();
    api.get.mockReturnValue(response);
    const fixture = TestBed.createComponent(AdminDashboard);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Cargando estadísticas');
    response.next(data);
    response.complete();
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Comisiones generadas');
    expect(fixture.nativeElement.textContent).not.toContain('Cargando estadísticas');
  });
  it('muestra cero sin inventar datos ni producir barras inválidas', () => {
    const zero = structuredClone(data);
    zero.services = {
      total: 0,
      emergencies: 0,
      by_status: Object.fromEntries(
        Object.keys(data.services.by_status).map((key) => [key, 0]),
      ) as DashboardSummary['services']['by_status'],
    };
    api.get.mockReturnValue(of(zero));
    const fixture = TestBed.createComponent(AdminDashboard);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No se registraron servicios');
    expect(
      Array.from(
        fixture.nativeElement.querySelectorAll('progress') as NodeListOf<HTMLProgressElement>,
      ).every((bar) => bar.value === 0 && bar.max === 1),
    ).toBe(true);
  });
  it.each([
    { from: '2026-12-01', to: '2026-11-01' },
    { from: '2025-01-01', to: '2026-01-02' },
    { from: '2026-02-30', to: '2026-03-01' },
  ])('rechaza periodos inválidos: %j', (filters) => {
    const fixture = TestBed.createComponent(AdminDashboard);
    fixture.detectChanges();
    const page = fixture.componentInstance;
    page.filters = filters;
    page.applyPeriod();
    expect(api.get).toHaveBeenCalledTimes(1);
    expect(page.filterError()).not.toBe('');
  });
  it('envía el periodo aplicado y permite volver a los últimos 30 días', () => {
    const fixture = TestBed.createComponent(AdminDashboard);
    fixture.detectChanges();
    const page = fixture.componentInstance;
    page.filters = { from: '2026-12-01', to: '2026-12-01' };
    page.applyPeriod();
    expect(api.get).toHaveBeenLastCalledWith({ from: '2026-12-01', to: '2026-12-01' });
    page.resetPeriod();
    expect(api.get).toHaveBeenLastCalledWith({ from: '', to: '' });
  });
  it('oculta cifras anteriores ante un error y permite reintentar', () => {
    const fixture = TestBed.createComponent(AdminDashboard);
    fixture.detectChanges();
    api.get.mockReturnValue(
      throwError(
        () => new HttpErrorResponse({ status: 503, error: { message: 'Servicio no disponible' } }),
      ),
    );
    fixture.componentInstance.refresh();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Servicio no disponible');
    expect(fixture.nativeElement.querySelector('.metrics')).toBeNull();
    api.get.mockReturnValue(of(data));
    fixture.componentInstance.refresh();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.metrics')).not.toBeNull();
  });
});
