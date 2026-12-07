import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { InboxResult, SupportReport } from '../../support/support-inbox-api';
import { SupportInbox } from './support-inbox';

const inboxUrl = '/api/support/inbox';

const report: SupportReport = {
  id: '41',
  folio: 'R-0041',
  type: 'reporte',
  status: 'pendiente',
  priority: 'alta',
  category: 'servicio_incompleto',
  description: 'Reporte de prueba para la bandeja de Soporte.',
  assigned_to: null,
  created_at: '2026-11-30T17:00:15.000Z',
};

function inboxResponse(items: SupportReport[]): { data: InboxResult } {
  return {
    data: {
      items,
      pagination: { page: 1, total: items.length, total_pages: 1 },
    },
  };
}

describe('SupportInbox', () => {
  function setup(mode: 'support' | 'admin' = 'support', items = [report]) {
    TestBed.configureTestingModule({
      imports: [SupportInbox],
      providers: [
        provideHttpClient(),
        provideRouter([]),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { data: mode === 'admin' ? { assignmentMode: 'admin' } : {} },
          },
        },
      ],
    });

    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(SupportInbox);
    fixture.detectChanges();

    http.expectOne(
      (request) => request.method === 'GET' && request.url === inboxUrl,
    ).flush(inboxResponse(items));

    return { component: fixture.componentInstance, fixture, http };
  }

  afterEach(() => vi.useRealTimers());

  it('enlaza las sanciones con el reporte para cada rol', () => {
    const { fixture, http } = setup('admin');
    fixture.detectChanges();
    const link = (fixture.nativeElement as HTMLElement).querySelector<HTMLAnchorElement>(
      'a[href^="/administrador/sanciones"]',
    );

    expect(link).not.toBeNull();
    expect(link?.getAttribute('href')).toBe(
      '/administrador/sanciones?reportId=41',
    );
    http.verify();
  });

  it('envía los filtros al servidor y vuelve a la primera página', () => {
    const { component, http } = setup();

    component.filters = {
      status: 'pendiente',
      priority: 'alta',
      category: 'servicio_incompleto',
      search: '  R-0041  ',
    };
    component.applyFilters();

    const request = http.expectOne(
      (req) => req.method === 'GET' && req.url === inboxUrl,
    );
    const params = request.request.params;

    expect(params.get('type')).toBe('reporte');
    expect(params.get('status')).toBe('pendiente');
    expect(params.get('priority')).toBe('alta');
    expect(params.get('category')).toBe('servicio_incompleto');
    expect(params.get('q')).toBe('R-0041');
    expect(params.get('page')).toBe('1');

    request.flush(inboxResponse([report]));
    http.verify();
  });

  it('permite que Soporte tome un reporte y actualiza su asignación', () => {
    const { component, http } = setup();
    const assigned = {
      ...report,
      assigned_to: { id: '12', name: 'Soporte de prueba', role: 'soporte' },
    };

    component.startAssignment(report);
    component.confirmAssignment();

    const request = http.expectOne(`${inboxUrl}/41/assign`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({});
    request.flush({ data: assigned });

    http.expectOne(
      (req) => req.method === 'GET' && req.url === inboxUrl,
    ).flush(inboxResponse([assigned]));

    expect(component.assignment()).toBeNull();
    expect(component.result()?.items[0]?.assigned_to?.id).toBe('12');
    http.verify();
  });

  it('requiere un ID para que Administración asigne el reporte a Soporte', () => {
    const { component, http } = setup('admin');

    component.startAssignment(report);
    component.assigneeId = 'abc';
    component.confirmAssignment();

    http.expectNone(`${inboxUrl}/41/assign`);
    expect(component.assignmentError()).toBe('Escribe el ID de la persona de Soporte.');

    component.assigneeId = ' 12 ';
    component.confirmAssignment();

    const request = http.expectOne(`${inboxUrl}/41/assign`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ assigned_to: '12' });
    request.flush({ data: {} });

    http.expectOne(
      (req) => req.method === 'GET' && req.url === inboxUrl,
    ).flush(inboxResponse([]));

    expect(component.success()).toContain(report.folio);
    http.verify();
  });

  it('recibe un aviso fuera del filtro activo y al abrirlo busca su folio', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-30T17:00:00.000Z'));

    const { component, fixture, http } = setup('support', []);

    try {
      component.filters.priority = 'baja';
      component.applyFilters();

      http.expectOne(
        (req) => req.url === inboxUrl && req.params.get('priority') === 'baja',
      ).flush(inboxResponse([]));

      vi.advanceTimersByTime(30_000);

      const notices = http.expectOne(
        (req) =>
          req.url === inboxUrl &&
          req.params.get('created_from') === '2026-11-30T17:00:00.000Z',
      );
      expect(notices.request.params.has('priority')).toBe(false);
      notices.flush(inboxResponse([report]));

      expect(component.notices()).toEqual([report]);
      expect(component.result()?.items).toEqual([]);

      component.viewNotice(report);

      const search = http.expectOne(
        (req) => req.url === inboxUrl && req.params.get('q') === report.folio,
      );
      expect(search.request.params.has('priority')).toBe(false);
      expect(search.request.params.get('q')).toBe(report.folio);
      expect(search.request.params.get('page')).toBe('1');
      search.flush(inboxResponse([report]));

      expect(component.notices()).toEqual([]);
      expect(component.result()?.items).toEqual([report]);
      http.verify();
    } finally {
      fixture.destroy();
    }
  });
});

