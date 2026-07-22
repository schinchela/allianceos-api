import type {
  DirectTaxThresholdDefinition,
  DirectTaxThresholdResult,
} from "../entities";

import {
  DirectTaxThresholdEngine,
} from "../threshold";

export interface DirectTaxWithholdingEngineInput {
  tenantId: string;

  financeTenantId: string;

  organizationId: string;

  financialYearId: string;

  transactionDate: string;

  transactionAmount: number;

  aggregateFinancialYearAmount: number;

  sectionReference: string;

  paymentNatureCode: string;

  withholdingCode: string;

  taxDirection: "WITHHOLDING" | "COLLECTION";

  currencyCode?: string | null;

  partyId?: string | null;

  partyName?: string | null;

  pan?: string | null;

  tan?: string | null;

  residency?: string | null;

  threshold: DirectTaxThresholdDefinition;

  metadata?: Record<string, unknown>;
}

export interface DirectTaxWithholdingEngineResult {
  applicable: boolean;

  threshold: DirectTaxThresholdResult;

  metadata?: Record<string, unknown>;
}

export class DirectTaxWithholdingEngine {
  private readonly thresholdEngine =
    new DirectTaxThresholdEngine();

  evaluate(
    input: DirectTaxWithholdingEngineInput,
  ): DirectTaxWithholdingEngineResult {
    const threshold =
      this.thresholdEngine.evaluate({
        tenantId: input.tenantId,
        financeTenantId: input.financeTenantId,
        organizationId: input.organizationId,
        financialYearId: input.financialYearId,
        transactionDate: input.transactionDate,
        transactionAmount: input.transactionAmount,
        aggregateFinancialYearAmount:
          input.aggregateFinancialYearAmount,
        sectionReference: input.sectionReference,
        paymentNatureCode: input.paymentNatureCode,
        withholdingCode: input.withholdingCode,
        taxDirection: input.taxDirection,
        currencyCode:
          input.currencyCode ??
          input.threshold.currencyCode,
        threshold: input.threshold,
        partyId: input.partyId ?? null,
        partyName: input.partyName ?? null,
        pan: input.pan ?? null,
        tan: input.tan ?? null,
        residency: input.residency ?? null,
        metadata: input.metadata,
      });

    return {
      applicable:
        threshold.thresholdSatisfied,
      threshold,
      metadata: {
        stage: "THRESHOLD_ONLY",
      },
    };
  }
}