import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  AdminIncomeApi,
  type IncomeFilters,
  type IncomeResult,
  type IncomeRow,
} from './admin-income-api';
import { SupplierApplicationsApi } from './supplier-applications-api';

const url = '/api/admin/income';

const filters: IncomeFilters = {
  from: '2026-11-01',
  to: '2026-11-30',
  applicationId: '',
  commissionStatus: '',
};

function payment(id: string, branchId: string, date: string): IncomeRow {
  return {
    id,
    branch_id: branchId,
    branch_name: `Local ${branchId}`,
    request_id: id,
    payment_id: id,
    gross_amount: '100.10',
    commission_amount: '10.01',
    net_amount: '90.09',
    currency: 'MXN',
    status: 'pendiente',
    commission_status: 'pendiente',
    created_at: date,
  };
}

function page(
  data: IncomeRow[],
  number = 1,
  totalPages = 1,
  amount = '100.10',
): IncomeResult {
  return {
    data,
    totals: {
      gross_amount: amount,
      commission_amount: '10.01',
      net_amount: '90.09',
      commission_pending: '10.01',
    },
    pagination: {
      page: number,
      limit: 100,
      total: data.length,
      total_pages: totalPages,
    },
  };
}

describe('AdminIncomeApi', () => {
  let api: AdminIncomeApi;
  let http: HttpTestingController;

  const suppliers = {
    getById: vi.fn(),
  };

  beforeEach(() => {
    suppliers.getById.mockReset();

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: SupplierApplicationsApi, useValue: suppliers },
      ],
    });

    api = TestBed.inject(AdminIncomeApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  function expectIncome(pageNumber: number, branchId: string | null) {
    return http.expectOne(
      (request) =>
        request.method === 'GET' &&
        request.url === url &&
        request.params.get('page') === String(pageNumber) &&
        request.params.get('branch_id') === branchId,
    );
  }

  it('envía el periodo, el estado de comisión y la página a API-38', () => {
    const result = vi.fn();

    api.list({ ...filters, commissionStatus: 'pendiente' }, 2).subscribe(result);

    const request = expectIncome(2, null);
    expect(request.request.params.get('from')).toBe('2026-11-01');
    expect(request.request.params.get('to')).toBe('2026-11-30');
    expect(request.request.params.get('commission_status')).toBe('pendiente');
    expect(request.request.params.get('limit')).toBe('20');

    const response = page([payment('1', '3', '2026-11-30T15:00:00Z')], 2, 2);
    request.flush(response);

    expect(result).toHaveBeenCalledExactlyOnceWith(response);
    expect(suppliers.getById).not.toHaveBeenCalled();
  });

  it('combina todas las páginas de los locales y suma sus totales una sola vez', () => {
    suppliers.getById.mockReturnValue(
      of({ branches: [{ id: '3' }, { id: '5' }, { id: '3' }] }),
    );
    const result = vi.fn();

    api.list({ ...filters, applicationId: '42' }).subscribe(result);

    expect(suppliers.getById).toHaveBeenCalledWith('42');

    const first = payment('1', '3', '2026-11-12T15:00:00Z');
    const second = payment('2', '3', '2026-11-10T15:00:00Z');
    const newest = payment('3', '5', '2026-11-20T15:00:00Z');

    expectIncome(1, '3').flush(page([first], 1, 2, '200.20'));
    expect(result).not.toHaveBeenCalled();

    expectIncome(2, '3').flush(page([second], 2, 2, '200.20'));
    expectIncome(1, '5').flush(page([newest]));

    expect(result).toHaveBeenCalledExactlyOnceWith({
      data: [newest, first, second],
      totals: {
        gross_amount: '300.30',
        commission_amount: '20.02',
        net_amount: '180.18',
        commission_pending: '20.02',
      },
      pagination: { page: 1, limit: 20, total: 3, total_pages: 1 },
    });
  });

  it('pagina los pagos después de combinarlos y conserva los totales', () => {
    suppliers.getById.mockReturnValue(of({ branches: [{ id: '3' }] }));
    const result = vi.fn();
    const rows = Array.from({ length: 21 }, (_, index) =>
      payment(String(index + 1), '3', '2026-11-20T15:00:00Z'),
    );

    api.list({ ...filters, applicationId: '42' }, 2).subscribe(result);

    expectIncome(1, '3').flush(page(rows, 1, 1, '2102.10'));

    expect(result).toHaveBeenCalledExactlyOnceWith({
      data: [rows[0]],
      totals: expect.objectContaining({ gross_amount: '2102.10' }),
      pagination: { page: 2, limit: 20, total: 21, total_pages: 2 },
    });
  });

  it('devuelve un resultado vacío si el expediente no tiene locales', () => {
    suppliers.getById.mockReturnValue(of({ branches: [] }));
    const result = vi.fn();

    api.list({ ...filters, applicationId: '42' }).subscribe(result);

    http.expectNone((request) => request.url === url);
    expect(result).toHaveBeenCalledExactlyOnceWith({
      data: [],
      totals: {
        gross_amount: '0.00',
        commission_amount: '0.00',
        net_amount: '0.00',
        commission_pending: '0.00',
      },
      pagination: { page: 1, limit: 20, total: 0, total_pages: 0 },
    });
  });

  it('propaga el error de un local sin presentar resultados parciales', () => {
    suppliers.getById.mockReturnValue(
      of({ branches: [{ id: '3' }, { id: '5' }] }),
    );
    const next = vi.fn();
    const error = vi.fn();

    api.list({ ...filters, applicationId: '42' }).subscribe({ next, error });

    expectIncome(1, '3').flush(page([payment('1', '3', '2026-11-12T15:00:00Z')]));
    expectIncome(1, '5').flush(
      { message: 'Servicio no disponible' },
      { status: 503, statusText: 'Service Unavailable' },
    );

    expect(next).not.toHaveBeenCalled();
    expect(error).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ status: 503 }),
    );
  });
});

