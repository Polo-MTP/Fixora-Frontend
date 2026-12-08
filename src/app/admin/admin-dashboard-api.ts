import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map, timeout } from 'rxjs';

export const SERVICE_STATUSES = {
  pendiente: 'Pendiente',
  aceptada: 'Aceptada',
  agendada: 'Agendada',
  en_camino: 'En camino',
  llegado: 'Llegado',
  completada: 'Completada',
  cancelada: 'Cancelada',
  expirada: 'Expirada',
} as const;
export interface DashboardPeriod {
  from: string;
  to: string;
}
export interface DashboardSummary {
  period: DashboardPeriod & { timezone: string };
  suppliers: {
    pending_review: number;
    awaiting_documents: number;
    approved_total: number;
    received_in_period: number;
  };
  services: {
    total: number;
    emergencies: number;
    by_status: Record<keyof typeof SERVICE_STATUSES, number>;
  };
  reports: {
    open: number;
    open_by_priority: { baja: number; media: number; alta: number; urgente: number };
    created_in_period: number;
  };
  commissions: {
    payments: number;
    gross_amount: string;
    commission_amount: string;
    commission_paid: string;
    commission_pending: string;
    pending_total: string;
  };
}
@Injectable({ providedIn: 'root' })
export class AdminDashboardApi {
  private readonly http = inject(HttpClient);
  get(period: DashboardPeriod) {
    let params = new HttpParams();
    if (period.from) params = params.set('from', period.from);
    if (period.to) params = params.set('to', period.to);
    return this.http.get<{ data: DashboardSummary }>('/api/admin/dashboard', { params }).pipe(
      timeout(15000),
      map(({ data }) => data),
    );
  }
}
