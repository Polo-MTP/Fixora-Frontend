import { DatePipe, KeyValuePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize, type Observable } from 'rxjs';

import {
  RESOLUTION_TYPES,
  SupportCaseApi,
  type CaseDetail,
  type ResolutionType,
  type ServiceHistory,
} from '../../support/support-case-api';
import { REPORT_PRIORITIES, REPORT_STATES } from '../../support/support-inbox-api';

@Component({
  imports: [DatePipe, DecimalPipe, KeyValuePipe, FormsModule, RouterLink],
  templateUrl: './support-case.html',
  styleUrl: './support-case.css',
})
export class SupportCase implements OnInit {
  private readonly api = inject(SupportCaseApi);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly id = this.route.snapshot.paramMap.get('reportId') ?? '';

  readonly backUrl: string = this.route.snapshot.data['backUrl'];
  readonly report = signal<CaseDetail | null>(null);
  readonly history = signal<ServiceHistory | null>(null);
  readonly loading = signal(false);
  readonly historyLoading = signal(false);
  readonly saving = signal(false);
  readonly loadError = signal('');
  readonly historyError = signal('');
  readonly actionError = signal('');
  readonly notice = signal('');

  readonly statuses = REPORT_STATES;
  readonly priorities = REPORT_PRIORITIES;
  readonly resolutions = RESOLUTION_TYPES;

  comment = '';
  internal = true;
  decision = '';
  resolutionType: ResolutionType | '' = '';
  escalationReason = '';
  escalationAdminId = '';
  escalationPriority: keyof typeof REPORT_PRIORITIES | '' = '';

  ngOnInit(): void {
    this.loadReport();
  }

  loadReport(refreshHistory = true): void {
    if (this.loading()) return;

    this.loading.set(true);
    this.loadError.set('');
    this.api.getReport(this.id).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.loading.set(false)),
    ).subscribe({
      next: (report) => {
        this.report.set(report);
        if (refreshHistory && report.request) this.loadHistory(report.request.id);
      },
      error: (error: unknown) => {
        this.loadError.set(this.message(error, 'No se pudo cargar el reporte.'));
      },
    });
  }

  loadHistory(requestId: string): void {
    if (this.historyLoading()) return;

    this.historyLoading.set(true);
    this.historyError.set('');
    this.api.getHistory(requestId).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.historyLoading.set(false)),
    ).subscribe({
      next: (history) => this.history.set(history),
      error: (error: unknown) => {
        this.historyError.set(this.message(error, 'No se pudo cargar el historial del servicio.'));
      },
    });
  }

  saveComment(): void {
    if (this.saving() || this.loading() || !this.report()) return;
    const body = this.comment.trim();
    if (!body || body.length > 2000) return;

    this.save(this.api.addComment(this.id, body, this.internal), () => {
      this.comment = '';
      this.loadReport(false);
    });
  }

  startReview(): void {
    if (this.report()?.status !== 'pendiente' || this.saving() || this.loading()) return;

    this.save(this.api.changeStatus(this.id, 'en_revision', ''), (report) => {
      this.report.set(report);
    });
  }

  finish(reject: boolean): void {
    const report = this.report();
    if (
      !report || this.saving() || this.loading() ||
      report.status === 'resuelto' || report.status === 'rechazado'
    ) return;

    const decision = this.decision.trim();
    if (!decision || decision.length > 2000) return;

    const type = this.resolutionType;
    if (!reject && !type) return;

    const request = reject
      ? this.api.changeStatus(this.id, 'rechazado', decision)
      : this.api.resolve(this.id, type as ResolutionType, decision);

    this.save(request, (updated) => {
      this.report.set(updated);
      this.decision = '';
      this.resolutionType = '';
      if (updated.request) this.loadHistory(updated.request.id);
    });
  }

  escalate(): void {
    const report = this.report();
    if (
      !report ||
      this.saving() ||
      this.loading() ||
      report.status === 'resuelto' ||
      report.status === 'rechazado' ||
      report.responsible === 'administrador'
    ) {
      return;
    }

    const reason = this.escalationReason.trim();

    if (reason.length < 5 || reason.length > 2000) {
      this.actionError.set(
        'El motivo debe tener entre 5 y 2000 caracteres.',
      );
      return;
    }

    const input = {
      reason,
      ...(this.escalationAdminId.trim()
        ? { assign_to: this.escalationAdminId.trim() }
        : {}),
      ...(this.escalationPriority
        ? { priority: this.escalationPriority }
        : {}),
    };

    this.save(this.api.escalate(this.id, input), (updated) => {
      this.report.set(updated);
      this.escalationReason = '';
      this.escalationAdminId = '';
      this.escalationPriority = '';
    });
  }

  detailText(value: unknown): string {
    return typeof value === 'string' ? value : '';
  }

  private save<T>(request: Observable<T>, update: (result: T) => void): void {
    this.saving.set(true);
    this.actionError.set('');
    this.notice.set('');

    request.pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.saving.set(false)),
    ).subscribe({
      next: (result) => {
        update(result);
        this.notice.set('Se guardó el cambio.');
      },
      error: (error: unknown) => {
        this.actionError.set(this.message(error, 'No se pudo guardar el cambio.'));
        // Resolver puede iniciar la revisión antes de que termine la operación.
        this.loadReport();
      },
    });
  }

  private message(error: unknown, fallback: string): string {
    return error instanceof HttpErrorResponse && typeof error.error?.message === 'string'
      ? error.error.message
      : fallback;
  }
}

