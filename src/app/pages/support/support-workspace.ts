import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { AuthApi } from '../../auth/auth-api';
import { SupportInbox } from './support-inbox';

@Component({
  imports: [RouterLink, SupportInbox],
  template: `
    <div class="workspace">
      <aside class="sidebar" aria-label="Panel de Soporte">
        <a class="brand" routerLink="/soporte">Fix<span>o</span>ra</a>
        <span class="role">Soporte</span>

        <nav class="support-nav" aria-label="Navegación de Soporte">
          <a class="nav-item active" routerLink="/soporte" aria-current="page">
            <span class="nav-icon" aria-hidden="true">☷</span>
            Bandeja
          </a>

          <span class="nav-item unavailable" role="link" aria-disabled="true">
            <span class="nav-icon" aria-hidden="true">◎</span>
            Llegadas en disputa
          </span>

          <span class="nav-item unavailable" role="link" aria-disabled="true">
            <span class="nav-icon" aria-hidden="true">⊘</span>
            Cancelaciones
          </span>

          <span class="nav-item unavailable" role="link" aria-disabled="true">
            <span class="nav-icon" aria-hidden="true">⚠</span>
            Mal uso de emergencia
          </span>

          <span class="nav-item unavailable" role="link" aria-disabled="true">
            <span class="nav-icon" aria-hidden="true">▤</span>
            Reportes
          </span>

          <span class="nav-item unavailable" role="link" aria-disabled="true">
            <span class="nav-icon" aria-hidden="true">⌕</span>
            Buscar usuario
          </span>
        </nav>

        <footer>
          <span class="avatar" aria-hidden="true">S</span>
          <div>
            <strong>Soporte</strong>
            <button type="button" (click)="logout()">Cerrar sesión</button>
          </div>
        </footer>
      </aside>

      <section class="content" aria-label="Bandeja de reportes">
        <app-support-inbox />
      </section>
    </div>
  `,
  styles: `
    :host {
      display: block;
    }

    .workspace {
      display: grid;
      grid-template-columns: 14rem minmax(0, 1fr);
      min-height: 100dvh;
      background: #f4f7fa;
    }

    .sidebar {
      display: flex;
      flex-direction: column;
      gap: 1rem;
      padding: 1.4rem 0.9rem 1rem;
      color: #fff;
      background: #16263c;
    }

    .brand {
      padding-inline: 0.45rem;
      color: inherit;
      font-size: 1.5rem;
      font-weight: 850;
      letter-spacing: -0.06em;
      text-decoration: none;
    }

    .brand span {
      color: #ff632f;
    }

    .role {
      align-self: flex-start;
      margin-inline: 0.4rem;
      padding: 0.25rem 0.55rem;
      border-radius: 1rem;
      color: #ffc2a8;
      background: #42343b;
      font-size: 0.7rem;
      font-weight: 750;
      text-transform: uppercase;
    }

    .support-nav {
      display: grid;
      gap: 0.2rem;
    }

    .support-nav .nav-item {
      display: grid;
      grid-template-columns: 1rem minmax(0, 1fr);
      align-items: center;
      column-gap: 0.55rem;
      min-height: 2rem;
      padding: 0.35rem 0.65rem;
      border-radius: 0.5rem;
      color: #d2dceb;
      font-size: 0.82rem;
      line-height: 1.25;
      text-decoration: none;
    }

    .support-nav .nav-icon {
      text-align: center;
      font-size: 1rem;
    }

    .support-nav .active,
    .support-nav a:hover {
      color: #fff;
      background: #293b52;
    }

    .support-nav .active {
      font-weight: 650;
    }

    .support-nav a:focus-visible {
      outline: 2px solid #ffc2a8;
      outline-offset: 2px;
    }

    .support-nav .unavailable {
      color: #a1afc2;
      cursor: default;
    }

    footer {
      display: flex;
      align-items: center;
      gap: 0.65rem;
      margin-top: auto;
      padding: 0.9rem 0.4rem 0;
      border-top: 1px solid #34445b;
      font-size: 0.85rem;
    }

    .avatar {
      display: grid;
      place-items: center;
      width: 2rem;
      height: 2rem;
      border-radius: 50%;
      background: #34465e;
      font-weight: 700;
    }

    footer button {
      display: block;
      padding: 0.2rem 0;
      border: 0;
      color: #c5d2e2;
      background: transparent;
      cursor: pointer;
      font: inherit;
    }

    .content {
      min-width: 0;
    }

    @media (max-width: 48rem) {
      .workspace {
        grid-template-columns: minmax(0, 1fr);
      }
    }
  `,
})
export class SupportWorkspace {
  private readonly auth = inject(AuthApi);
  private readonly router = inject(Router);

  logout(): void {
    this.auth.logout().subscribe({
      complete: () => void this.router.navigateByUrl('/login'),
      error: () => void this.router.navigateByUrl('/login'),
    });
  }
}

