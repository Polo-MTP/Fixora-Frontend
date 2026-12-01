import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map, timeout } from 'rxjs';

export const SANCTION_TYPES = {
  restriccion_temporal: 'Restricción temporal',
  baja_reputacion: 'Baja de reputación',
  usuario_problematico: 'Marca de usuario problemático',
} as const;
export const SANCTION_STATUSES = {
  vigente: 'Vigente',
  vencida: 'Vencida',
  retirada: 'Retirada',
} as const;
export type SanctionType = keyof typeof SANCTION_TYPES;
export type SanctionStatus = keyof typeof SANCTION_STATUSES;
export interface SanctionInput {
  user_id: string;
  report_id: string;
  type: SanctionType;
  reason: string;
  ends_at?: string;
}
export interface Sanction {
  id: string;
  user_id: string;
  report_id: string | null;
  type: SanctionType;
  reason: string;
  status: SanctionStatus;
  source: 'manual' | 'automatica';
  starts_at: string;
  ends_at: string | null;
  created_by: string;
  created_at: string;
  lifted_at: string | null;
  lifted_by: string | null;
  lift_reason: string | null;
}
export interface SanctionFilters {
  userId: string;
  type: SanctionType | '';
  status: SanctionStatus | '';
}
export interface SanctionList {
  items: Sanction[];
  pagination: { page: number; limit: number; total: number; total_pages: number };
}
export interface SanctionReport {
  id: string;
  folio: string;
  reported_id: string | null;
  description: string;
  status: string;
}

@Injectable({ providedIn: 'root' })
export class SanctionsApi {
  private readonly http = inject(HttpClient);
  list(filters: SanctionFilters, page = 1) {
    let params = new HttpParams().set('page', page).set('limit', 20);
    if (filters.userId.trim()) params = params.set('user_id', filters.userId.trim());
    if (filters.type) params = params.set('type', filters.type);
    if (filters.status) params = params.set('status', filters.status);
    return this.http.get<{ data: SanctionList }>('/api/sanctions', { params }).pipe(
      timeout(15000),
      map(({ data }) => data),
    );
  }
  report(id: string) {
    return this.http.get<{ data: SanctionReport }>(`/api/reports/${encodeURIComponent(id)}`).pipe(
      timeout(15000),
      map(({ data }) => data),
    );
  }
  apply(input: SanctionInput) {
    return this.http.post<{ data: Sanction }>('/api/sanctions', input).pipe(
      timeout(30000),
      map(({ data }) => data),
    );
  }
  lift(id: string, reason: string) {
    return this.http
      .post<{ data: Sanction }>(`/api/sanctions/${encodeURIComponent(id)}/lift`, { reason })
      .pipe(
        timeout(30000),
        map(({ data }) => data),
      );
  }
}
