import { Routes } from '@angular/router';

import { authGuard, guestGuard, roleGuard } from './auth/session.guards';


export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./pages/landing').then((m) => m.Landing),
  },
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./pages/login').then((m) => m.Login),
  },
  {
    path: 'recuperar-contrasena',
    loadComponent: () =>
      import('./pages/recover-password').then((m) => m.RecoverPassword),
  },
  {
    path: 'restablecer-contrasena',
    loadComponent: () =>
      import('./pages/reset-password').then((m) => m.ResetPassword),
  },
  {
    path: 'inicio',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/home').then((m) => m.Home),
  },

  {
    path: 'administrador/categorias',
    canActivate: [roleGuard],
    data: { roles: ['administrador'] },
    loadComponent: () => import('./pages/admin/categories').then(m => m.Categories),
  },
  {
    path: 'administrador/verificaciones/:id',
    canActivate: [roleGuard],
    data: { roles: ['administrador'] },
    loadComponent: () =>
      import('./pages/admin/supplier-application-detail').then(
        (m) => m.SupplierApplicationDetailPage,
      ),
  },
  {
    path: 'administrador/verificaciones',
    canActivate: [roleGuard],
    data: { roles: ['administrador'] },
    loadComponent: () =>
      import('./pages/admin/supplier-applications').then((m) => m.SupplierApplications),
  },
  {
    path: 'administrador',
    pathMatch: 'full',
    canActivate: [roleGuard],
    data: { roles: ['administrador'] },
    loadComponent: () =>
      import('./pages/admin/admin-dashboard').then((m) => m.AdminDashboard),
  },

  {
    path: 'administrador/equipo',
    canActivate: [roleGuard],
    data: { roles: ['administrador'] },
    loadComponent: () => import('./pages/admin/staff-create').then(m => m.StaffCreate),
  },

  ...(['cliente', 'proveedor', 'gerente', 'empleado'] as const).map((role) => ({
    path: role,
    data: { roles: [role] },
    canActivate: [roleGuard],
    loadComponent: () => import('./pages/role-home').then((m) => m.RoleHome),
  })),

  {
    path: 'sin-permiso',
    loadComponent: () => import('./pages/message').then((m) => m.Message),
    data: {
      title: 'Sin permiso',
      message: 'Tu cuenta no tiene acceso a esta sección.',
    },
  },
  {
    path: 'error',
    loadComponent: () => import('./pages/message').then((m) => m.Message),
    data: {
      title: 'Servicio no disponible',
      message: 'No se pudo comprobar tu sesión. Intenta de nuevo.',
    },
  },
  {
    path: 'registro-proveedor',
    loadComponent: () =>
      import('./pages/registro-proveedor').then((m) => m.ProviderRegistration),
  },
  {
    path: 'estado-solicitud',
    loadComponent: () =>
      import('./pages/application-status').then((m) => m.ApplicationStatus),
  },
  {
    path: 'administrador/pagos-comisiones',
    canActivate: [roleGuard],
    data: { roles: ['administrador'] },
    loadComponent: () =>
      import('./pages/admin/admin-income').then((m) => m.AdminIncomePage),
  },
  {
    path: 'soporte',
    canActivate: [roleGuard],
    data: { roles: ['soporte'] },
    loadComponent: () =>
      import('./pages/support/support-workspace').then((m) => m.SupportWorkspace),
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () =>
          import('./pages/support/support-inbox').then((m) => m.SupportInbox),
      },
      {
        path: 'reportes/:reportId',
        data: { backUrl: '/soporte' },
        loadComponent: () =>
          import('./pages/support/support-case').then((m) => m.SupportCase),
      },
    ],
  },
  {
    path: 'administrador/sanciones',
    canActivate: [roleGuard],
    data: { roles: ['administrador'] },
    loadComponent: () => import('./pages/admin/sanctions').then(m => m.Sanctions),
  },
  {
    path: 'soporte/sanciones',
    canActivate: [roleGuard],
    data: { roles: ['soporte'] },
    loadComponent: () => import('./pages/admin/sanctions').then(m => m.Sanctions),
  },
  {
    path: 'administrador/reportes-soporte',
    canActivate: [roleGuard],
    data: { roles: ['administrador'] },
    loadComponent: () =>
      import('./pages/admin/admin-support-inbox').then((m) => m.AdminSupportInbox),
    children: [
      {
        path: '',
        pathMatch: 'full',
        data: { assignmentMode: 'admin' },
        loadComponent: () =>
          import('./pages/support/support-inbox').then((m) => m.SupportInbox),
      },
      {
        path: ':reportId',
        data: { backUrl: '/administrador/reportes-soporte' },
        loadComponent: () =>
          import('./pages/support/support-case').then((m) => m.SupportCase),
      },
    ],
  },
  {
    path: '**',
    loadComponent: () => import('./pages/message').then((m) => m.Message),
    data: {
      title: 'Página no encontrada',
      message: 'La ruta solicitada no existe.',
    },
  },
];
