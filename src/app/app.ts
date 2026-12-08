import { Component, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';

import { AuthApi } from './auth/auth-api';
import { SessionService } from './auth/session.service';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  readonly session = inject(SessionService);
  readonly isPanelPage = signal(false);

  private readonly auth = inject(AuthApi);
  private readonly router = inject(Router);

  constructor() {
    this.updatePanelLayout(this.router.url);

    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => this.updatePanelLayout(event.urlAfterRedirects));
  }

  logout(): void {
    this.auth.logout().subscribe({
      complete: () => void this.router.navigateByUrl('/login', { replaceUrl: true }),
      error: () => void this.router.navigateByUrl('/login', { replaceUrl: true }),
    });
  }

  private updatePanelLayout(url: string): void {
    const path = url.split(/[?#]/, 1)[0];
    const section = path.split('/')[1];

    this.isPanelPage.set(section === 'administrador' || section === 'soporte');
  }
}