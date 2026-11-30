import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { EMPTY, expand, map, reduce } from 'rxjs';

export const REPORT_STATES = {
  pendiente: 'Pendiente',
  en_revision: 'En revisión',
  resuelto: 'Resuelto',
  rechazado: 'Rechazado',
} as const;

export const REPORT_PRIORITIES = {
  baja: 'Baja',
  media: 'Media',
  alta: 'Alta',
  urgente: 'Urgente',
} as const;

export const REPORT_CATEGORIES = {
  servicio_incompleto: 'Servicio incompleto',
  cobro_indebido: 'Cobro indebido',
  danos: 'Daños',
  conducta_inapropiada: 'Conducta inapropiada',
  otro: 'Otro',
} as const;

export interface InboxFilters {
  status: keyof typeof REPORT_STATES | '';
  priority: keyof typeof REPORT_PRIORITIES | '';
  category: keyof typeof REPORT_CATEGORIES | '';
  search: string;
}

interface InboxPerson {
  id: string;
  name: string | null;
  role: string | null;
}

export interface SupportReport {
  id: string;
  folio: string;
  type: 'reporte' | 'garantia' | 'reclamacion';
  status: keyof typeof REPORT_STATES;
  priority: keyof typeof REPORT_PRIORITIES;
  category: keyof typeof REPORT_CATEGORIES;
  description: string;
  assigned_to: InboxPerson | null;
  created_at: string;
}

export interface InboxResult {
  items: SupportReport[];
  pagination: {
    page: number;
    total: number;
    total_pages: number;
  };
}

interface Envelope<T> {
  data: T;
}

const INBOX_URL = '/api/support/inbox';

export function emptyInboxFilters(): InboxFilters {
  return { status: '', priority: '', category: '', search: '' };
}

@Injectable({ providedIn: 'root' })
export class SupportInboxApi {
  private readonly http = inject(HttpClient);

  list(filters: InboxFilters, page = 1) {
    let params = new HttpParams()
      .set('type', 'reporte')
      .set('page', page)
      .set('limit', 20);

    if (filters.status) params = params.set('status', filters.status);
    if (filters.priority) params = params.set('priority', filters.priority);
    if (filters.category) params = params.set('category', filters.category);
    if (filters.search.trim()) params = params.set('search', filters.search.trim());

    return this.getPage(params);
  }

  createdSince(since: string) {
    const params = new HttpParams()
      .set('type', 'reporte')
      .set('created_from', since)
      .set('sort', 'antiguedad')
      .set('limit', 20);

    return this.getPage(params.set('page', 1)).pipe(
      expand(({ pagination }) =>
        pagination.page < pagination.total_pages
          ? this.getPage(params.set('page', pagination.page + 1))
          : EMPTY,
      ),
      reduce((reports, result) => reports.concat(result.items), [] as SupportReport[]),
    );
  }

  assign(reportId: string, assigneeId?: string) {
    const body = assigneeId ? { assigned_to: assigneeId } : {};

    return this.http.post<Envelope<unknown>>(
      `${INBOX_URL}/${encodeURIComponent(reportId)}/assign`,
      body,
    );
  }

  private getPage(params: HttpParams) {
    return this.http.get<Envelope<InboxResult>>(INBOX_URL, { params }).pipe(
      map(({ data }) => data),
    );
  }
}

