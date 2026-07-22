import type {
  DirectTaxRateResult,
} from "./rateResult.types";

import {
  DirectTaxRateEngine,
} from "./rate.engine";

import type {
  DirectTaxRateRepository,
} from "./rate.repository";

export interface ResolveDirectTaxRateInput {
  tenantId: string;

  financeTenantId: string;

  organizationId: string;

  sectionReference: string;

  withholdingCode: string;

  paymentNatureCode: string;

  transactionDate: string;

  resident: boolean;

  isCompany?: boolean;

  metadata?: Record<string, unknown>;
}

export class DirectTaxRateService {
  private readonly engine =
    new DirectTaxRateEngine();

  constructor(
    private readonly repository:
      DirectTaxRateRepository,
  ) {}

  async resolve(
    input: ResolveDirectTaxRateInput,
  ): Promise<DirectTaxRateResult> {
    const definition =
      await this.repository.resolveRate({
        tenantId: input.tenantId,
        financeTenantId: input.financeTenantId,
        organizationId: input.organizationId,
        sectionReference: input.sectionReference,
        withholdingCode: input.withholdingCode,
        paymentNatureCode: input.paymentNatureCode,
        transactionDate: input.transactionDate,
        resident: input.resident,
        isCompany: input.isCompany,
        metadata: input.metadata,
      });

    if (!definition) {
      return {
        resolved: false,
        rate: 0,
        rateSource: "LEGISLATION",
        resident: input.resident,
        sectionReference: input.sectionReference,
        withholdingCode: input.withholdingCode,
        paymentNatureCode: input.paymentNatureCode,
        effectiveFrom: null,
        effectiveTo: null,
        reason:
          "No statutory Direct Tax rate definition was resolved.",
        metadata: input.metadata,
      };
    }

    return this.engine.resolve({
      definition,
      resident: input.resident,
      isCompany: input.isCompany,
      transactionDate: input.transactionDate,
      metadata: input.metadata,
    });
  }
}