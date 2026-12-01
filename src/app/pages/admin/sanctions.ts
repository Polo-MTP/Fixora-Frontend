import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AdminShell } from '../../admin/admin-shell';
import { SessionService } from '../../auth/session.service';
import {
  SANCTION_STATUSES,
  SANCTION_TYPES,
  SanctionsApi,
  type Sanction,
  type SanctionFilters,
  type SanctionInput,
  type SanctionList,
  type SanctionReport,
  type SanctionType,
} from '../../admin/sanctions-api';

type Confirmation =
  | { kind: 'apply'; input: SanctionInput; folio: string }
  | { kind: 'lift'; sanction: Sanction; reason: string };
const ID_PATTERN = /^[1-9]\d{0,17}$/;
const emptyFilters = (): SanctionFilters => ({ userId: '', type: '', status: 'vigente' });

@Component({
  imports: [AdminShell, DatePipe, FormsModule, NgTemplateOutlet, RouterLink],
  templateUrl: './sanctions.html',
  styleUrls: ['./admin-management.css', './sanctions.css'],
})
export class Sanctions implements OnInit {
  private readonly api = inject(SanctionsApi);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  readonly isAdmin = inject(SessionService).current()?.role === 'administrador';
  readonly types = SANCTION_TYPES;
  readonly statuses = SANCTION_STATUSES;
  readonly typeOptions = Object.entries(SANCTION_TYPES).map(([value, label]) => ({ value, label }));
  readonly statusOptions = Object.entries(SANCTION_STATUSES).map(([value, label]) => ({
    value,
    label,
  }));
  readonly result = signal<SanctionList | null>(null);
  readonly report = signal<SanctionReport | null>(null);
  readonly loading = signal(false);
  readonly lookingUp = signal(false);
  readonly saving = signal(false);
  readonly busy = computed(() => this.loading() || this.lookingUp() || this.saving());
  readonly error = signal('');
  readonly formError = signal('');
  readonly success = signal('');
  readonly liftTarget = signal<Sanction | null>(null);
  readonly confirmation = signal<Confirmation | null>(null);
  private appliedFilters = emptyFilters();
  private currentPage = 1;
  filters = emptyFilters();
  reportId = '';
  type: SanctionType = 'restriccion_temporal';
  reason = '';
  endsAt = '';
  liftReason = '';

  ngOnInit(): void {
    this.refresh();
    const reportId = this.route.snapshot.queryParamMap.get('reportId');
    if (reportId) {
      this.reportId = reportId;
      this.lookupReport();
    }
  }

  refresh(page = this.currentPage): void {
    if (this.loading() || this.saving()) return;
    this.loading.set(true);
    this.error.set('');
    this.currentPage = page;
    this.api
      .list(this.appliedFilters, page)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: (data) => this.result.set(data),
        error: (error) =>
          this.error.set(this.errorText(error, 'No se pudieron consultar las sanciones.')),
      });
  }

  applyFilters(): void {
    if (this.busy()) return;
    if (this.filters.userId.trim() && !ID_PATTERN.test(this.filters.userId.trim())) {
      this.error.set('El ID de usuario debe ser un entero positivo de hasta 18 dígitos.');
      return;
    }
    this.appliedFilters = { ...this.filters };
    this.refresh(1);
  }
  clearFilters(): void {
    if (!this.busy()) {
      this.filters = emptyFilters();
      this.applyFilters();
    }
  }
  changePage(page: number): void {
    const total = this.result()?.pagination.total_pages || 0;
    if (!this.busy() && page >= 1 && page <= total) this.refresh(page);
  }
  reportChanged(): void {
    this.report.set(null);
    this.confirmation.set(null);
    this.formError.set('');
  }

  lookupReport(): void {
    if (this.lookingUp() || this.saving()) return;
    this.report.set(null);
    this.confirmation.set(null);
    this.formError.set('');
    const id = this.reportId.trim();
    if (!ID_PATTERN.test(id)) {
      this.formError.set('Escribe un ID de reporte válido de hasta 18 dígitos.');
      return;
    }
    this.lookingUp.set(true);
    this.api
      .report(id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.lookingUp.set(false)),
      )
      .subscribe({
        next: (report) => {
          this.report.set(report);
          if (!report.reported_id)
            this.formError.set(
              'Este reporte no identifica a un usuario señalado. No se puede aplicar una sanción.',
            );
        },
        error: (error) =>
          this.formError.set(this.errorText(error, 'No se pudo consultar el reporte.')),
      });
  }

  prepareApply(): void {
    if (this.busy()) return;
    this.formError.set('');
    this.success.set('');
    const report = this.report();
    if (!report?.reported_id || report.id !== this.reportId.trim()) {
      this.formError.set('Consulta primero el reporte y verifica al usuario señalado.');
      return;
    }
    const reason = this.reason.trim();
    if (!this.validReason(reason)) {
      this.formError.set('El motivo debe tener entre 5 y 1000 caracteres.');
      return;
    }
    const end = this.endsAt ? new Date(this.endsAt) : null;
    if (
      (this.type === 'restriccion_temporal' && !end) ||
      (end && (!Number.isFinite(end.getTime()) || end.getTime() <= Date.now())) ||
      (end && this.type === 'restriccion_temporal' && end.getTime() - Date.now() > 365 * 86400000)
    ) {
      this.formError.set(
        'Indica una fecha futura. La restricción temporal requiere vencimiento y dura como máximo 365 días.',
      );
      return;
    }
    this.confirmation.set({
      kind: 'apply',
      folio: report.folio,
      input: {
        user_id: report.reported_id,
        report_id: report.id,
        type: this.type,
        reason,
        ...(end ? { ends_at: end.toISOString() } : {}),
      },
    });
  }

  startLift(sanction: Sanction): void {
    if (this.busy() || sanction.status !== 'vigente') return;
    this.liftTarget.set(sanction);
    this.liftReason = '';
    this.confirmation.set(null);
    this.formError.set('');
  }
  prepareLift(): void {
    const sanction = this.liftTarget();
    if (this.busy() || !sanction) return;
    this.formError.set('');
    const reason = this.liftReason.trim();
    if (!this.validReason(reason)) {
      this.formError.set('El motivo de retiro debe tener entre 5 y 1000 caracteres.');
      return;
    }
    this.confirmation.set({ kind: 'lift', sanction, reason });
  }
  confirm(): void {
    const action = this.confirmation();
    if (this.busy() || !action) return;
    this.saving.set(true);
    this.formError.set('');
    this.success.set('');
    const request =
      action.kind === 'apply'
        ? this.api.apply(action.input)
        : this.api.lift(action.sanction.id, action.reason);
    request
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.saving.set(false)),
      )
      .subscribe({
        next: () => {
          this.confirmation.set(null);
          this.liftTarget.set(null);
          this.saving.set(false);
          this.reason = '';
          this.endsAt = '';
          this.liftReason = '';
          this.success.set(
            action.kind === 'apply'
              ? 'Sanción aplicada y vinculada al reporte.'
              : 'Sanción retirada; el motivo quedó registrado.',
          );
          this.refresh(1);
        },
        error: (error) => {
          this.confirmation.set(null);
          this.formError.set(
            this.errorText(
              error,
              'No se pudo confirmar la operación. Actualiza el listado antes de volver a intentarlo.',
            ),
          );
        },
      });
  }
  private validReason(value: string) {
    return value.length >= 5 && value.length <= 1000;
  }
  private errorText(error: unknown, fallback: string): string {
    return error instanceof HttpErrorResponse && typeof error.error?.message === 'string'
      ? error.error.message
      : fallback;
  }
}
