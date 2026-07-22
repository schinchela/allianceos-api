import {
  StatutorySettlementService,
} from "../../../../../statutory-settlement-engine/services";

import type {
  StatutoryLiability,
} from "../../../../../statutory-settlement-engine/entities";

export interface GenerateIndiaGstSettlementInput {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId: string;

  sourceDocumentId: string;
  sourceDocumentType: string;

  periodFrom: string;
  periodTo: string;
  dueDate: string;

  cgstAmount?: number;
  sgstAmount?: number;
  igstAmount?: number;
  cessAmount?: number;
  interestAmount?: number;
  penaltyAmount?: number;
  feeAmount?: number;

  metadata?: Record<string, unknown>;
  userId?: string | null;
}

export class IndiaGstStatutorySettlementService {
  async generate(input: GenerateIndiaGstSettlementInput) {
    return new StatutorySettlementService().generate({
      tenantId: input.tenantId,
      financeTenantId: input.financeTenantId,
      organizationId: input.organizationId,
      financialYearId: input.financialYearId,
      liabilities: [
        this.buildLiability(input),
      ],
      metadata: {
        ...(input.metadata ?? {}),
        source: "INDIA_GST_STATUTORY_SETTLEMENT_SERVICE",
        sourceDocumentId: input.sourceDocumentId,
        sourceDocumentType: input.sourceDocumentType,
      },
    });
  }

  private buildLiability(
    input: GenerateIndiaGstSettlementInput,
  ): StatutoryLiability {
    const now = new Date().toISOString();

    const totalTaxAmount =
      Number(input.cgstAmount ?? 0) +
      Number(input.sgstAmount ?? 0) +
      Number(input.igstAmount ?? 0) +
      Number(input.cessAmount ?? 0);

    const totalInterestAmount =
      Number(input.interestAmount ?? 0);

    const totalPenaltyAmount =
      Number(input.penaltyAmount ?? 0);

    const totalFeeAmount =
      Number(input.feeAmount ?? 0);

    const totalAmount =
      totalTaxAmount +
      totalInterestAmount +
      totalPenaltyAmount +
      totalFeeAmount;

    return {
      id: input.sourceDocumentId,
      tenantId: input.tenantId,
      financeTenantId: input.financeTenantId,
      organizationId: input.organizationId,
      financialYearId: input.financialYearId,

      countryCode: "IN",
      regime: "GST",
      adapterCode: "IN_GST",
      jurisdictionCode: null,

      liabilityCode: "IN_GST_NET_PAYABLE",
      liabilityName: "India GST Net Payable",

      periodFrom: input.periodFrom,
      periodTo: input.periodTo,
      dueDate: input.dueDate,

      status: "OPEN",

      totalTaxableAmount: 0,
      totalTaxAmount,
      totalInterestAmount,
      totalPenaltyAmount,
      totalFeeAmount,
      totalAmount,
      allocatedAmount: 0,
      outstandingAmount: totalAmount,

      currencyCode: "INR",

      metadata: {
        ...(input.metadata ?? {}),
        cgstAmount: input.cgstAmount ?? 0,
        sgstAmount: input.sgstAmount ?? 0,
        igstAmount: input.igstAmount ?? 0,
        cessAmount: input.cessAmount ?? 0,
        sourceDocumentId: input.sourceDocumentId,
        sourceDocumentType: input.sourceDocumentType,
      },

      createdAt: now,
      updatedAt: now,
      createdBy: input.userId ?? null,
      updatedBy: input.userId ?? null,
    };
  }
}