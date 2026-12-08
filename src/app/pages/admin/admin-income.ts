import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';

import { AdminShell } from '../../admin/admin-shell';
import {
  AdminIncomeApi,
  type IncomeFilters,
  type IncomeResult,
} from '../../admin/admin-income-api';

function emptyFilters(): IncomeFilters {
  return { from: '', to: '', applicationId: '', commissionStatus: '' };
}

interface ProviderOption {
  id: string;
  business_name: string;
  manager_name: string;
  email: string;
}

@Component({
  imports: [AdminShell, FormsModule, CurrencyPipe, DatePipe],
  templateUrl: './admin-income.html',
  styleUrl: './admin-income.css',
})
export class AdminIncomePage implements OnInit {
  private readonly api = inject(AdminIncomeApi);
  private readonly destroyRef = inject(DestroyRef);
  private appliedFilters = emptyFilters();
  private requestedPage = 1;

  filters = emptyFilters();
  readonly providers = signal<ProviderOption[]>([]);
  readonly providersLoading = signal(false);
  readonly providersError = signal('');
  readonly result = signal<IncomeResult | null>(null);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly filterError = signal('');

  ngOnInit(): void {
    this.loadProviders();
    this.load(1);
  }

  loadProviders(): void {
    if (this.providersLoading()) return;

    this.providersLoading.set(true);
    this.providersError.set('');

    this.api.listProviders().pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.providersLoading.set(false)),
    ).subscribe({
      next: (providers) => this.providers.set(providers),
      error: () => this.providersError.set('No se pudo cargar la lista de proveedores.'),
    });
  }

  applyFilters(): void {
    if (this.loading()) return;

    const { from, to } = this.filters;
    if (from && to && from > to) {
      this.filterError.set('La fecha inicial debe ser anterior o igual a la final.');
      return;
    }

    this.filterError.set('');
    this.appliedFilters = { ...this.filters };
    this.load(1);
  }

  clearFilters(): void {
    if (this.loading()) return;

    this.filters = emptyFilters();
    this.applyFilters();
  }

  changePage(page: number): void {
    const pagination = this.result()?.pagination;
    if (!pagination || page < 1 || page > pagination.total_pages) return;

    this.load(page);
  }

  retry(): void {
    this.load(this.requestedPage);
  }

  private load(page: number): void {
    if (this.loading()) return;

    this.requestedPage = page;
    this.loading.set(true);
    this.error.set('');
    this.result.set(null);

    this.api.list(this.appliedFilters, page).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.loading.set(false)),
    ).subscribe({
      next: (result) => this.result.set(result),
      error: () => this.error.set('No se pudieron cargar los pagos. Intenta de nuevo.'),
    });
  }
}

