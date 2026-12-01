import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { SanctionsApi, type Sanction } from '../../admin/sanctions-api';
import { SessionService } from '../../auth/session.service';
import { Sanctions } from './sanctions';

describe('Sanciones y marcas', () => {
  const report = {
    id: '41',
    folio: 'REP-2026-000041',
    reported_id: '9007199254740993',
    description: 'Motivo del reporte',
    status: 'resuelto',
  };
  const list = { items: [], pagination: { page: 1, limit: 20, total: 0, total_pages: 0 } };
  const api = { list: vi.fn(), report: vi.fn(), apply: vi.fn(), lift: vi.fn() };
  beforeEach(() => {
    sessionStorage.clear();
    api.list.mockReset().mockReturnValue(of(list));
    api.report.mockReset().mockReturnValue(of(report));
    api.apply.mockReset().mockReturnValue(of({ id: '1' }));
    api.lift.mockReset().mockReturnValue(of({ id: '1' }));
    TestBed.configureTestingModule({
      imports: [Sanctions],
      providers: [provideRouter([]), provideHttpClient(), { provide: SanctionsApi, useValue: api }],
    });
    TestBed.inject(SessionService).save({
      accessToken: 'a',
      refreshToken: 'r',
      role: 'administrador',
    });
  });
  function setup() {
    const fixture = TestBed.createComponent(Sanctions);
    fixture.detectChanges();
    const page = fixture.componentInstance;
    page.reportId = '41';
    page.lookupReport();
    page.reason = 'Motivo revisado por soporte';
    return { page, fixture };
  }
  it('vincula el usuario señalado y exige confirmación antes de aplicar', () => {
    const { page } = setup();
    page.type = 'usuario_problematico';
    page.prepareApply();
    expect(api.apply).not.toHaveBeenCalled();
    page.confirm();
    page.confirm();
    expect(api.apply).toHaveBeenCalledTimes(1);
    expect(api.apply).toHaveBeenCalledWith({
      user_id: report.reported_id,
      report_id: '41',
      type: 'usuario_problematico',
      reason: 'Motivo revisado por soporte',
    });
    expect(api.list).toHaveBeenCalledTimes(2);
  });
  it('no permite usar un reporte que cambió o que no tiene usuario señalado', () => {
    const { page } = setup();
    page.reportId = '42';
    page.prepareApply();
    expect(page.confirmation()).toBeNull();
    api.report.mockReturnValue(of({ ...report, id: '42', reported_id: null }));
    page.lookupReport();
    page.prepareApply();
    expect(page.confirmation()).toBeNull();
    expect(api.apply).not.toHaveBeenCalled();
  });
  it('valida el vencimiento obligatorio y el máximo de 365 días', () => {
    const { page } = setup();
    page.prepareApply();
    expect(page.formError()).toContain('fecha futura');
    page.endsAt = new Date(Date.now() + 367 * 86400000).toISOString().slice(0, 16);
    page.prepareApply();
    expect(page.confirmation()).toBeNull();
    page.endsAt = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 16);
    page.prepareApply();
    const confirmation = page.confirmation();
    expect(confirmation?.kind).toBe('apply');
    if (confirmation?.kind === 'apply')
      expect(confirmation.input.ends_at).toBe(new Date(page.endsAt).toISOString());
  });
  it('muestra el conflicto del servidor y permite corregir sin borrar los datos', () => {
    const { page, fixture } = setup();
    page.type = 'baja_reputacion';
    page.prepareApply();
    api.apply.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 409,
            error: { message: 'Ya tiene una sanción vigente.' },
          }),
      ),
    );
    page.confirm();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Ya tiene una sanción vigente.');
    expect(page.reason).toBe('Motivo revisado por soporte');
    expect(page.saving()).toBe(false);
  });
  it('solo retira vigentes, requiere motivo y confirmación', () => {
    const { page } = setup();
    const sanction = {
      id: '55',
      status: 'vencida',
      user_id: '8',
      type: 'baja_reputacion',
    } as Sanction;
    page.startLift(sanction);
    expect(page.liftTarget()).toBeNull();
    page.startLift({ ...sanction, status: 'vigente' });
    page.prepareLift();
    expect(page.confirmation()).toBeNull();
    page.liftReason = 'Corrección verificada';
    page.prepareLift();
    expect(api.lift).not.toHaveBeenCalled();
    page.confirm();
    expect(api.lift).toHaveBeenCalledWith('55', 'Corrección verificada');
  });
});
