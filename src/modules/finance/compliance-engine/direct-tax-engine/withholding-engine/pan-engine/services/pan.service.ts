import type {
  DirectTaxPanResult,
} from "../entities";

import {
  DirectTaxPanEngine,
} from "../engine";

import type {
  DirectTaxPanRepository,
} from "../repository";

export interface EvaluateDirectTaxPanInput {
  tenantId: string;

  financeTenantId: string;

  organizationId: string;

  pan: string | null;

  transactionDate: string;

  sectionReference: string;

  statutoryRatePercent: number;

  metadata?: Record<string, unknown>;
}

export class DirectTaxPanService {
  private readonly engine =
    new DirectTaxPanEngine();

  constructor(
    private readonly repository:
      DirectTaxPanRepository,
  ) {}

  async evaluate(
    input: EvaluateDirectTaxPanInput,
  ): Promise<DirectTaxPanResult> {
    const definition =
      await this.repository.resolvePan({
        tenantId: input.tenantId,
        financeTenantId: input.financeTenantId,
        organizationId: input.organizationId,
        pan: input.pan,
        transactionDate:
          input.transactionDate,
        sectionReference:
          input.sectionReference,
        metadata: input.metadata,
      });

    if (!definition) {
      return {
        evaluated: false,
        pan: input.pan,
        panStatus: "UNKNOWN",
        panAvailable: false,
        higherRateApplicable: false,
        applicableMinimumRatePercent:
          null,
        section206AAApplied: false,
        section206ABApplied: false,
        reason:
          "Unable to resolve PAN information.",
        metadata: input.metadata,
      };
    }

    return this.engine.evaluate({
      definition,
      statutoryRatePercent:
        input.statutoryRatePercent,
      metadata: input.metadata,
    });
  }
}