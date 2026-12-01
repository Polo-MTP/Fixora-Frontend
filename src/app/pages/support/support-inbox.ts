import { DatePipe, KeyValuePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { EMPTY, catchError, exhaustMap, finalize, timer } from 'rxjs';

import {
  REPORT_CATEGORIES,
  REPORT_PRIORITIES,
  REPORT_STATES,
  SupportInboxApi,
  emptyInboxFilters,
  type InboxResult,
  type SupportReport,
} from '../../support/support-inbox-api';

@Component({
  selector: 'app-support-inbox',
  imports: [FormsModule, DatePipe, KeyValuePipe, RouterLink],
  templateUrl: './support-inbox.html',
  styleUrl: './support-inbox.css',
})
export class SupportInbox implements OnInit {
  private readonly api = inject(SupportInboxApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);

  private appliedFilters = emptyInboxFilters();
  private requestedPage = 1;
  private readonly openedAt = new Date().toISOString();
  private readonly acknowledged = new Set<string>();

  readonly isAdmin = this.route.snapshot.data['assignmentMode'] === 'admin';
  readonly states = REPORT_STATES;
  readonly priorities = REPORT_PRIORITIES;
  readonly categories = REPORT_CATEGORIES;

  filters = emptyInboxFilters();
  assigneeId = '';

  readonly result = signal<InboxResult | null>(null);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly notices = signal<SupportReport[]>([]);
  readonly noticesUnavailable = signal(false);
  readonly assignment = signal<SupportReport | null>(null);
  readonly saving = signal(false);
  readonly assignmentError = signal('');
  readonly success = signal('');

  ngOnInit(): void {
    this.load(1);

    timer(30_000, 30_000).pipe(
      exhaustMap(() =>
        this.api.createdSince(this.openedAt).pipe(
          catchError(() => {
            this.noticesUnavailable.set(true);
            return EMPTY;
          }),
        ),
      ),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe((reports) => {
      this.noticesUnavailable.set(false);

      const unread = new Map<string, SupportReport>();
      for (const report of reports) {
        if (!this.acknowledged.has(report.id)) {
          unread.set(report.id, report);
        }
      }

      this.notices.set([...unread.values()].reverse());
    });
  }

  applyFilters(): void {
    if (this.loading() || this.saving()) return;

    this.appliedFilters = { ...this.filters };
    this.load(1);
  }

  clearFilters(): void {
    this.filters = emptyInboxFilters();
    this.applyFilters();
  }

  changePage(page: number): void {
    const pagination = this.result()?.pagination;
    if (!pagination || page < 1 || page > pagination.total_pages) return;

    this.load(page);
  }

  refresh(): void {
    this.load(this.requestedPage);
  }

  viewNotice(report: SupportReport): void {
    if (this.loading() || this.saving()) return;

    this.acknowledged.add(report.id);
    this.notices.update((items) => items.filter((item) => item.id !== report.id));
    this.filters = { ...emptyInboxFilters(), search: report.folio };
    this.applyFilters();
  }

  startAssignment(report: SupportReport): void {
    if (this.loading() || this.saving()) return;
    if (report.status === 'resuelto' || report.status === 'rechazado') return;

    this.assigneeId = '';
    this.assignmentError.set('');
    this.success.set('');
    this.assignment.set(report);
  }

  cancelAssignment(): void {
    if (this.saving()) return;

    this.assignment.set(null);
    this.assignmentError.set('');
  }

  confirmAssignment(): void {
    const report = this.assignment();
    if (!report || this.saving() || this.loading()) return;

    const assigneeId = this.assigneeId.trim();
    if (this.isAdmin && !/^[1-9]\d{0,17}$/.test(assigneeId)) {
      this.assignmentError.set('Escribe el ID de la persona de Soporte.');
      return;
    }

    this.saving.set(true);
    this.assignmentError.set('');

    this.api.assign(report.id, this.isAdmin ? assigneeId : undefined).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.saving.set(false)),
    ).subscribe({
      next: () => {
        this.saving.set(false);
        this.assignment.set(null);
        this.success.set(`Se guardó la asignación de ${report.folio}.`);
        this.load(this.requestedPage);
      },
      error: (error: unknown) => {
        this.assignmentError.set(this.message(error, 'No se pudo asignar el reporte.'));
      },
    });
  }

  private load(page: number): void {
    if (this.loading() || this.saving()) return;

    this.requestedPage = page;
    this.loading.set(true);
    this.error.set('');
    this.assignment.set(null);

    this.api.list(this.appliedFilters, page).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.loading.set(false)),
    ).subscribe({
      next: (result) => this.result.set(result),
      error: (error: unknown) => {
        this.result.set(null);
        this.error.set(this.message(error, 'No se pudieron cargar los reportes.'));
      },
    });
  }

  private message(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse && typeof error.error?.message === 'string') {
      return error.error.message;
    }

    return fallback;
  }
}

