import type {
  DirectTaxThresholdDefinition,
  DirectTaxThresholdResult,
} from "../entities";

import type {
  DirectTaxThresholdRepository,
} from "../threshold";

import {
  DirectTaxThresholdService,
} from "../threshold";

export interface EvaluateDirectTaxWithholdingInput {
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

export interface DirectTaxWithholdingServiceResult {
  applicable: boolean;

  threshold: DirectTaxThresholdResult;

  metadata?: Record<string, unknown>;
}

export class DirectTaxWithholdingService {
  private readonly thresholdService:
    DirectTaxThresholdService;

  constructor(
    thresholdRepository:
      DirectTaxThresholdRepository,
  ) {
    this.thresholdService =
      new DirectTaxThresholdService(
        thresholdRepository,
      );
  }

  async evaluate(
    input: EvaluateDirectTaxWithholdingInput,
  ): Promise<DirectTaxWithholdingServiceResult> {
    const threshold =
      await this.thresholdService.evaluate(input);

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