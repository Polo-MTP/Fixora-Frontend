import { Component } from '@angular/core';

import { AdminShell } from '../../admin/admin-shell';
import { SupportInbox } from '../support/support-inbox';

@Component({
  imports: [AdminShell, SupportInbox],
  template: `
    <app-admin-shell>
      <app-support-inbox />
    </app-admin-shell>
  `,
})
export class AdminSupportInbox {}

