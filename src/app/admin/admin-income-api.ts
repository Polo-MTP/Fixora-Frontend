import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { EMPTY, concatMap, expand, from, map, switchMap, toArray } from 'rxjs';

import { SupplierApplicationsApi } from './supplier-applications-api';

export type CommissionStatus = 'pendiente' | 'pagada';

export interface IncomeFilters {
  from: string;
  to: string;
  applicationId: string;
  commissionStatus: CommissionStatus | '';
}

export interface IncomeRow {
  id: string;
  request_id: string;
  payment_id: string;
  branch_id: string;
  branch_name: string;
  gross_amount: string;
  commission_amount: string;
  net_amount: string;
  currency: string;
  status: 'pendiente' | 'liquidado';
  commission_status: CommissionStatus;
  created_at: string;
}

export interface IncomeTotals {
  gross_amount: string;
  commission_amount: string;
  net_amount: string;
  commission_pending: string;
}

export interface IncomeResult {
  data: IncomeRow[];
  totals: IncomeTotals;
  pagination: {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
  };
}

const PAGE_SIZE = 20;
const API_PAGE_SIZE = 100;
const TOTAL_FIELDS = [
  'gross_amount',
  'commission_amount',
  'net_amount',
  'commission_pending',
] as const;

function sumAmounts(amounts: string[]): string {
  const cents = amounts.reduce((total, amount) => {
    const [whole, fraction = ''] = amount.split('.');
    const absolute = BigInt(whole.replace(/^-/, '')) * 100n
      + BigInt(fraction.padEnd(2, '0'));

    return total + (amount.startsWith('-') ? -absolute : absolute);
  }, 0n);

  const absolute = cents < 0n ? -cents : cents;
  return `${cents < 0n ? '-' : ''}${absolute / 100n}.${String(absolute % 100n).padStart(2, '0')}`;
}

@Injectable({ providedIn: 'root' })
export class AdminIncomeApi {
  private readonly http = inject(HttpClient);
  private readonly suppliers = inject(SupplierApplicationsApi);

  listProviders() {
    return this.suppliers.list({ state: 'aprobada', page: 1, limit: 20 }).pipe(
      expand(({ pagination }) =>
        pagination.page < pagination.total_pages
          ? this.suppliers.list({ state: 'aprobada', page: pagination.page + 1, limit: 20 })
          : EMPTY,
      ),
      toArray(),
      map((pages) => pages.flatMap(({ data }) => data)),
    );
  }

  list(filters: IncomeFilters, page = 1) {
    if (!filters.applicationId) {
      return this.getPage(filters, page, PAGE_SIZE);
    }

    return this.suppliers.getById(filters.applicationId).pipe(
      switchMap(({ branches }) => {
        const branchIds = [...new Set(branches.map(({ id }) => id))];

        return from(branchIds).pipe(
          concatMap((id) => this.listBranch(filters, id)),
          toArray(),
          map((results) => this.combine(results, page)),
        );
      }),
    );
  }

  private listBranch(filters: IncomeFilters, branchId: string) {
    return this.getPage(filters, 1, API_PAGE_SIZE, branchId).pipe(
      expand(({ pagination }) =>
        pagination.page < pagination.total_pages
          ? this.getPage(filters, pagination.page + 1, API_PAGE_SIZE, branchId)
          : EMPTY,
      ),
      toArray(),
      map((pages) => ({
        data: pages.flatMap(({ data }) => data),
        // Cada página del mismo local repite los totales del filtro.
        totals: pages[0].totals,
      })),
    );
  }

  private getPage(filters: IncomeFilters, page: number, limit: number, branchId?: string) {
    let params = new HttpParams().set('page', page).set('limit', limit);

    if (filters.from) params = params.set('from', filters.from);
    if (filters.to) params = params.set('to', filters.to);
    if (branchId) params = params.set('branch_id', branchId);
    if (filters.commissionStatus) {
      params = params.set('commission_status', filters.commissionStatus);
    }

    return this.http.get<IncomeResult>('/api/admin/income', { params });
  }

  private combine(
    results: Pick<IncomeResult, 'data' | 'totals'>[],
    page: number,
  ): IncomeResult {
    const rows = [...new Map(
      results.flatMap(({ data }) => data.map((row) => [row.id, row] as const)),
    ).values()];

    rows.sort((a, b) => {
      const byDate = Date.parse(b.created_at) - Date.parse(a.created_at);
      return byDate || b.id.length - a.id.length || b.id.localeCompare(a.id);
    });

    const totals: IncomeTotals = {
      gross_amount: '0.00',
      commission_amount: '0.00',
      net_amount: '0.00',
      commission_pending: '0.00',
    };

    for (const field of TOTAL_FIELDS) {
      totals[field] = sumAmounts(results.map((result) => result.totals[field]));
    }

    const start = (page - 1) * PAGE_SIZE;
    return {
      data: rows.slice(start, start + PAGE_SIZE),
      totals,
      pagination: {
        page,
        limit: PAGE_SIZE,
        total: rows.length,
        total_pages: Math.ceil(rows.length / PAGE_SIZE),
      },
    };
  }
}

