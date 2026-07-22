import type {
  DirectTaxCertificateResolutionResult,
} from "../entities";

import {
  DirectTaxCertificateEngine,
} from "../engine";

import type {
  DirectTaxCertificateRepository,
} from "../repository";

export interface ResolveDirectTaxCertificateInput {
  tenantId: string;

  financeTenantId: string;

  organizationId: string;

  financialYearId: string;

  partyId?: string | null;

  pan?: string | null;

  withholdingCode: string;

  paymentNatureCode: string;

  transactionDate: string;

  transactionAmount: number;

  statutoryRatePercent: number;

  metadata?: Record<string, unknown>;
}

export class DirectTaxCertificateService {
  private readonly engine =
    new DirectTaxCertificateEngine();

  constructor(
    private readonly repository:
      DirectTaxCertificateRepository,
  ) {}

  async resolve(
    input: ResolveDirectTaxCertificateInput,
  ): Promise<DirectTaxCertificateResolutionResult> {
    const certificate =
      await this.repository.findApplicableCertificate({
        tenantId: input.tenantId,
        financeTenantId: input.financeTenantId,
        organizationId: input.organizationId,
        financialYearId: input.financialYearId,
        partyId: input.partyId ?? null,
        pan: input.pan ?? null,
        withholdingCode: input.withholdingCode,
        paymentNatureCode: input.paymentNatureCode,
        transactionDate: input.transactionDate,
        transactionAmount:
          input.transactionAmount,
        metadata: input.metadata,
      });

    return this.engine.resolve({
      certificate,
      transactionAmount:
        input.transactionAmount,
      statutoryRatePercent:
        input.statutoryRatePercent,
      transactionDate:
        input.transactionDate,
      metadata: input.metadata,
    });
  }
}