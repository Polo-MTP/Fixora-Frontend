import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map } from 'rxjs';

import type { REPORT_PRIORITIES, SupportReport } from './support-inbox-api';

export const RESOLUTION_TYPES = {
  sin_sancion: 'Sin sanción',
  reembolso: 'Reembolso',
  sancion_usuario: 'Sanción al usuario',
  bloqueo_cuenta: 'Bloqueo de cuenta',
  otro: 'Otro',
} as const;

export type ResolutionType = keyof typeof RESOLUTION_TYPES;
export type CaseStatus = SupportReport['status'];
export type ReportResponsible = 'soporte' | 'administrador';

export interface EscalateInput {
  reason: string;
  assign_to?: string;
  priority?: keyof typeof REPORT_PRIORITIES;
}

interface Envelope<T> {
  data: T;
}

interface LocationPoint {
  latitude: number;
  longitude: number;
}

export interface CaseDetail
  extends Pick<SupportReport, 'id' | 'folio' | 'status' | 'priority' | 'description'> {
  request: { id: string } | null;
  assigned_to: string | null;
  responsible: ReportResponsible;
  escalated_at: string | null;
  escalated_by: {
    id: string;
    name: string | null;
  } | null;
  resolution_type: ResolutionType | null;
  resolution_note: string | null;
  evidence: {
    id: string;
    mime_type: string;
    url: string | null;
    created_at: string;
  }[];
  events: {
    id: string;
    author_name: string;
    type: string;
    body: string | null;
    from_status: CaseStatus | null;
    to_status: CaseStatus | null;
    created_at: string;
    is_internal: boolean;
  }[];
}

export interface ServiceHistory {
  request: {
    status: string;
    category: { name: string | null };
    address: string | null;
    client: { name: string | null };
    technician: { name: string | null } | null;
    canceled: { by: string; reason: string | null } | null;
  };
  durations: {
    to_accept_minutes: number | null;
    to_arrive_minutes: number | null;
    service_minutes: number | null;
    total_minutes: number | null;
  };
  locations: (LocationPoint & { label: string; at: string | null })[];
  audit: {
    arrival_distance_m: number | null;
    completion_distance_m: number | null;
  };
  financial: {
    agreed_price: number | null;
    total_amount: number | null;
    payments: {
      total: number;
      pending: number;
      rejected: number;
      confirmed_amount: number;
    };
  };
  chat: {
    messages_total: number;
    truncated: boolean;
    content_hidden_reason: string | null;
  };
  timeline: {
    at: string;
    type: string;
    kind: string;
    title: string;
    actor: { name: string | null } | null;
    details: Record<string, unknown>;
    location: LocationPoint | null;
  }[];
}

@Injectable({ providedIn: 'root' })
export class SupportCaseApi {
  private readonly http = inject(HttpClient);

  getReport(id: string) {
    return this.http.get<Envelope<CaseDetail>>(this.reportUrl(id)).pipe(map(({ data }) => data));
  }

  getHistory(requestId: string) {
    const url = `/api/support/service-requests/${encodeURIComponent(requestId)}/timeline`;
    return this.http.get<Envelope<ServiceHistory>>(url).pipe(map(({ data }) => data));
  }

  addComment(id: string, body: string, internal: boolean) {
    return this.http.post(`${this.reportUrl(id)}/comments`, { body, internal });
  }

  changeStatus(id: string, status: 'en_revision' | 'rechazado', comment: string) {
    return this.http.post<Envelope<CaseDetail>>(`${this.reportUrl(id)}/status`, {
      status,
      ...(comment ? { comment } : {}),
    }).pipe(map(({ data }) => data));
  }

  resolve(id: string, resolutionType: ResolutionType, comment: string) {
    const url = `/api/support/inbox/${encodeURIComponent(id)}/resolve`;
    return this.http.post<Envelope<CaseDetail>>(url, {
      resolution_type: resolutionType,
      comment,
    }).pipe(map(({ data }) => data));
  }

  escalate(id: string, input: EscalateInput) {
    const url = `/api/support/inbox/${encodeURIComponent(id)}/escalate`;

    return this.http.post<Envelope<CaseDetail>>(url, input).pipe(
      map(({ data }) => data),
    );
  }

  private reportUrl(id: string): string {
    return `/api/reports/${encodeURIComponent(id)}`;
  }
}

