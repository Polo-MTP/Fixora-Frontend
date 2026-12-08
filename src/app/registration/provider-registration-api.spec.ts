import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import {
  ProviderRegistrationApi,
  type SupplierApplicationInput,
} from './provider-registration-api';

describe('ProviderRegistrationApi', () => {
  let api: ProviderRegistrationApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    api = TestBed.inject(ProviderRegistrationApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('envía la solicitud únicamente a POST /api/supplier-applications sin llamar a endpoints MFA', () => {
    const payload: SupplierApplicationInput = {
      supplier_type: 'independiente',
      manager: {
        email: 'maria@example.com',
        password: 'clave-segura',
        name: 'María',
        lastname_p: 'López',
      },
      business: {
        name: 'Plomería López',
        email: 'contacto@plomerialopez.com',
        phone: '5512345678',
      },
      branches: [],
      documents: [],
    };

    let receiptId = '';
    api.submitApplication(payload).subscribe(({ data }) => {
      receiptId = data.id;
    });

    const req = http.expectOne('/api/supplier-applications');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(payload);
    req.flush({
      data: {
        id: 'SOL-2026-0099',
        state: 'pendiente',
        branches_count: 0,
        documents_count: 0,
      },
    });

    http.expectNone('/api/auth/verify-email');
    http.expectNone('/api/auth/resend-verification');
    expect(receiptId).toBe('SOL-2026-0099');
  });
});

