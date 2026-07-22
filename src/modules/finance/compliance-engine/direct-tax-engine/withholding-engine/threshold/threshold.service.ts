import type {
  DirectTaxThresholdDefinition,
  DirectTaxThresholdResult,
  DirectTaxWithholdingContext,
} from "../entities";

import {
  DirectTaxThresholdEngine,
} from "./threshold.engine";

import type {
  DirectTaxThresholdRepository,
} from "./threshold.repository";

export interface EvaluateDirectTaxThresholdInput {
  tenantId: string;

  financeTenantId: string;

  organizationId: string;

  financialYearId: string;

  transactionDate: string;

  transactionAmount: number;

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

export class DirectTaxThresholdService {
  private readonly engine =
    new DirectTaxThresholdEngine();

  constructor(
    private readonly repository:
      DirectTaxThresholdRepository,
  ) {}

  async evaluate(
    input: EvaluateDirectTaxThresholdInput,
  ): Promise<DirectTaxThresholdResult> {
    const history =
      await this.repository.getHistory({
        tenantId: input.tenantId,
        financeTenantId: input.financeTenantId,
        organizationId: input.organizationId,
        financialYearId: input.financialYearId,
        partyId: input.partyId ?? null,
        pan: input.pan ?? null,
        withholdingCode: input.withholdingCode,
        paymentNatureCode: input.paymentNatureCode,
        transactionDate: input.transactionDate,
        metadata: input.metadata,
      });

    const context: DirectTaxWithholdingContext = {
      tenantId: input.tenantId,
      financeTenantId: input.financeTenantId,
      organizationId: input.organizationId,
      financialYearId: input.financialYearId,
      transactionDate: input.transactionDate,
      transactionAmount: input.transactionAmount,
      aggregateFinancialYearAmount:
        history.aggregateFinancialYearAmount +
        input.transactionAmount,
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
      metadata: {
        ...(input.metadata ?? {}),
        thresholdHistory: history,
      },
    };

    return this.engine.evaluate(context);
  }
}