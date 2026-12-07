import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { CaseDetail, ServiceHistory } from '../../support/support-case-api';
import { SupportCase } from './support-case';

const reportUrl = '/api/reports/41';
const historyUrl = '/api/support/service-requests/123/timeline';
const resolveUrl = '/api/support/inbox/41/resolve';
const escalateUrl = '/api/support/inbox/41/escalate';

const report: CaseDetail = {
  id: '41',
  folio: 'REP-2026-000041',
  status: 'pendiente',
  priority: 'alta',
  description: 'Reporte de prueba.',
  request: { id: '123' },
  assigned_to: null,
  responsible: 'soporte',
  escalated_at: null,
  escalated_by: null,
  resolution_type: null,
  resolution_note: null,
  evidence: [],
  events: [],
};

const history: ServiceHistory = {
  request: {
    status: 'completada',
    category: { name: 'Plomería' },
    address: null,
    client: { name: 'Cliente de prueba' },
    technician: { name: 'Técnico de prueba' },
    canceled: null,
  },
  durations: {
    to_accept_minutes: 5,
    to_arrive_minutes: 20,
    service_minutes: 40,
    total_minutes: 65,
  },
  locations: [],
  audit: { arrival_distance_m: null, completion_distance_m: null },
  financial: {
    agreed_price: 350,
    total_amount: 350,
    payments: { total: 1, pending: 0, rejected: 0, confirmed_amount: 350 },
  },
  chat: { messages_total: 0, truncated: false, content_hidden_reason: null },
  timeline: [{
    at: '2026-11-30T18:00:00Z',
    type: 'pago',
    kind: 'pago_confirmado',
    title: 'Pago confirmado por el proveedor',
    actor: null,
    details: { payment_id: '52', status: 'completado' },
    location: null,
  }],
};

describe('SupportCase', () => {
  let component: SupportCase;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [SupportCase],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap({ reportId: '41' }),
              data: { backUrl: '/soporte' },
            },
          },
        },
      ],
    });

    http = TestBed.inject(HttpTestingController);
    component = TestBed.createComponent(SupportCase).componentInstance;
    component.ngOnInit();
  });

  afterEach(() => http.verify());

  function loadCase() {
    http.expectOne({ method: 'GET', url: reportUrl }).flush({ data: report });
    http.expectOne({ method: 'GET', url: historyUrl }).flush({ data: history });
  }

  it('usa el ID del reporte para cargar el caso y el ID del servicio para cargar su historial', () => {
    http.expectNone(historyUrl);
    loadCase();

    expect(component.report()?.folio).toBe(report.folio);
    expect(component.history()?.timeline).toEqual(history.timeline);
    expect(component.backUrl).toBe('/soporte');
  });

  it('conserva el reporte si falla el historial y permite reintentar la consulta', () => {
    http.expectOne(reportUrl).flush({ data: report });
    http.expectOne(historyUrl).flush(
      { message: 'Historial temporalmente no disponible.' },
      { status: 503, statusText: 'Service Unavailable' },
    );

    expect(component.report()?.id).toBe('41');
    expect(component.historyError()).toBe('Historial temporalmente no disponible.');

    component.loadHistory('123');
    http.expectOne(historyUrl).flush({ data: history });

    expect(component.historyError()).toBe('');
    expect(component.history()?.durations.total_minutes).toBe(65);
  });

  it('guarda una nota interna y vuelve a consultar la bitácora del reporte', () => {
    loadCase();

    component.comment = '  Revisar el comprobante.  ';
    component.internal = true;
    component.saveComment();

    const request = http.expectOne({ method: 'POST', url: `${reportUrl}/comments` });
    expect(request.request.body).toEqual({
      body: 'Revisar el comprobante.',
      internal: true,
    });
    request.flush({ data: {} });

    const event: CaseDetail['events'][number] = {
      id: '71',
      author_name: 'Soporte de prueba',
      type: 'comentario',
      body: 'Revisar el comprobante.',
      from_status: null,
      to_status: null,
      created_at: '2026-11-30T18:05:00Z',
      is_internal: true,
    };

    http.expectOne(reportUrl).flush({ data: { ...report, events: [event] } });
    http.expectNone(historyUrl);

    expect(component.comment).toBe('');
    expect(component.report()?.events).toEqual([event]);
  });

  it('pasa un reporte pendiente a revisión', () => {
    loadCase();

    component.startReview();

    const request = http.expectOne({ method: 'POST', url: `${reportUrl}/status` });
    expect(request.request.body).toEqual({ status: 'en_revision' });
    request.flush({ data: { ...report, status: 'en_revision' } });

    expect(component.report()?.status).toBe('en_revision');
  });

  it('requiere tipo y motivo para resolver y bloquea otra resolución al cerrar el caso', () => {
    loadCase();

    component.decision = 'Se revisó la evidencia.';
    component.finish(false);
    http.expectNone(resolveUrl);

    component.resolutionType = 'sin_sancion';
    component.decision = '   ';
    component.finish(false);
    http.expectNone(resolveUrl);

    component.decision = '  Se revisó la evidencia.  ';
    component.finish(false);

    const request = http.expectOne({ method: 'POST', url: resolveUrl });
    expect(request.request.body).toEqual({
      resolution_type: 'sin_sancion',
      comment: 'Se revisó la evidencia.',
    });
    request.flush({
      data: {
        ...report,
        status: 'resuelto',
        resolution_type: 'sin_sancion',
        resolution_note: 'Se revisó la evidencia.',
      },
    });
    http.expectOne(historyUrl).flush({ data: history });

    expect(component.report()?.status).toBe('resuelto');
    expect(component.decision).toBe('');

    component.resolutionType = 'sin_sancion';
    component.decision = 'Segundo intento.';
    component.finish(false);
    http.expectNone(resolveUrl);
  });

  it('requiere un motivo para rechazar y lo envía sin tipo de resolución', () => {
    loadCase();

    component.finish(true);
    http.expectNone(`${reportUrl}/status`);

    component.decision = '  El reporte está duplicado.  ';
    component.finish(true);

    const request = http.expectOne({ method: 'POST', url: `${reportUrl}/status` });
    expect(request.request.body).toEqual({
      status: 'rechazado',
      comment: 'El reporte está duplicado.',
    });
    request.flush({ data: { ...report, status: 'rechazado' } });
    http.expectOne(historyUrl).flush({ data: history });

    expect(component.report()?.status).toBe('rechazado');
  });

  it('escala un reporte al Administrador con motivo, responsable y prioridad', () => {
    loadCase();

    component.escalationReason = 'Requiere revisión administrativa.';
    component.escalationAdminId = '12';
    component.escalationPriority = 'urgente';

    component.escalate();

    const request = http.expectOne({
      method: 'POST',
      url: escalateUrl,
    });

    expect(request.request.body).toEqual({
      reason: 'Requiere revisión administrativa.',
      assign_to: '12',
      priority: 'urgente',
    });

    request.flush({
      data: {
        ...report,
        responsible: 'administrador',
        escalated_at: '2026-12-07T20:00:00Z',
        escalated_by: {
          id: '8',
          name: 'Soporte de prueba',
        },
        priority: 'urgente',
      },
    });

    expect(component.report()?.responsible).toBe('administrador');
    expect(component.report()?.priority).toBe('urgente');
    expect(component.escalationReason).toBe('');
  });

  it('no escala si el motivo tiene menos de cinco caracteres', () => {
    loadCase();

    component.escalationReason = 'No';
    component.escalate();

    http.expectNone(escalateUrl);
    expect(component.actionError()).toContain('entre 5 y 2000');
  });
});

