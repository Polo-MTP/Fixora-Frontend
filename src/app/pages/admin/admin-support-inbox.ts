import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { AdminShell } from '../../admin/admin-shell';

@Component({
  imports: [AdminShell, RouterOutlet],
  template: `
    <app-admin-shell>
      <router-outlet />
    </app-admin-shell>
  `,
})
export class AdminSupportInbox {}

