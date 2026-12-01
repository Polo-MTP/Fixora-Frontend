import { CurrencyPipe, DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AdminShell } from '../../admin/admin-shell';
import { SupplierNotices } from '../../admin/supplier-notices';
import {
  AdminDashboardApi,
  SERVICE_STATUSES,
  type DashboardPeriod,
  type DashboardSummary,
} from '../../admin/admin-dashboard-api';

@Component({
  imports: [AdminShell, RouterLink, SupplierNotices, CurrencyPipe, DatePipe, FormsModule],
  templateUrl: './admin-dashboard.html',
  styleUrls: ['./admin-management.css', './admin-dashboard.css'],
})
export class AdminDashboard implements OnInit {
  private readonly api = inject(AdminDashboardApi);
  private readonly destroyRef = inject(DestroyRef);
  private appliedPeriod: DashboardPeriod = { from: '', to: '' };
  readonly summary = signal<DashboardSummary | null>(null);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly filterError = signal('');
  readonly updatedAt = signal<Date | null>(null);
  readonly serviceRows = computed(() =>
    Object.entries(SERVICE_STATUSES).map(([status, label]) => ({
      status,
      label,
      count: this.summary()?.services.by_status[status as keyof typeof SERVICE_STATUSES] ?? 0,
    })),
  );
  readonly priorities = [
    { key: 'urgente', label: 'Urgente' },
    { key: 'alta', label: 'Alta' },
    { key: 'media', label: 'Media' },
    { key: 'baja', label: 'Baja' },
  ] as const;
  filters: DashboardPeriod = { from: '', to: '' };
  ngOnInit(): void {
    this.refresh();
  }

  applyPeriod(): void {
    if (this.loading()) return;
    this.filterError.set('');
    const { from, to } = this.filters;
    if ((from && !this.isDay(from)) || (to && !this.isDay(to))) {
      this.filterError.set('Escribe fechas válidas para el periodo.');
      return;
    }
    if (from && to) {
      const days = (Date.parse(to + 'T00:00:00Z') - Date.parse(from + 'T00:00:00Z')) / 86400000 + 1;
      if (days < 1 || days > 366) {
        this.filterError.set(
          'La fecha final debe ser igual o posterior a la inicial. El periodo máximo es de 366 días.',
        );
        return;
      }
    }
    this.appliedPeriod = { ...this.filters };
    this.refresh();
  }
  resetPeriod(): void {
    if (this.loading()) return;
    this.filters = { from: '', to: '' };
    this.applyPeriod();
  }
  refresh(): void {
    if (this.loading()) return;
    this.loading.set(true);
    this.error.set('');
    this.api
      .get(this.appliedPeriod)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: (data) => {
          this.summary.set(data);
          this.filters = { from: data.period.from, to: data.period.to };
          this.updatedAt.set(new Date());
        },
        error: (error) =>
          this.error.set(
            error instanceof HttpErrorResponse && typeof error.error?.message === 'string'
              ? error.error.message
              : 'No se pudo cargar el resumen. Intenta nuevamente.',
          ),
      });
  }
  private isDay(value: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(value + 'T00:00:00Z');
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }
}
