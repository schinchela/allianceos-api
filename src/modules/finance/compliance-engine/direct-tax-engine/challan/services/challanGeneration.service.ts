import type {
  CreateDirectTaxChallanInput,
  DirectTaxChallan,
} from "../entities";

import {
  DirectTaxChallanRepository,
} from "../repositories";

import {
  DirectTaxChallanService,
} from "./challan.service";

import {
  StatutorySettlementService,
} from "../../../../statutory-settlement-engine/services";

import type {
  StatutoryLiability,
} from "../../../../statutory-settlement-engine/entities";

type DirectTaxSettlementPayload = {
  challanType?: string;
  taxType?: string;
  totalAmount?: number;
  liabilities?: Array<{
    liabilityId?: string;
    liabilityCode?: string;
    liabilityName?: string;
    periodFrom?: string;
    periodTo?: string;
    dueDate?: string | null;
    outstandingAmount?: number;
    metadata?: Record<string, unknown>;
  }>;
};

export interface GenerateDirectTaxDraftChallanInput {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId: string;

  sourceDocumentId: string;
  sourceDocumentType: string;
  sourceLineId?: string | null;

  partyId?: string | null;
  partyName?: string | null;
  pan?: string | null;

  challanCode: string;
  sectionReference: string;
  legacySectionReference?: string | null;

  paymentNatureCode: string;
  withholdingCode: string;

  taxableAmount: number;
  taxAmount: number;

  surchargeAmount?: number;
  cessAmount?: number;
  interestAmount?: number;
  penaltyAmount?: number;
  feeAmount?: number;

  taxPeriodFrom: string;
  taxPeriodTo: string;
  dueDate?: string | null;

  assessmentYear?: string | null;

  metadata?: Record<string, unknown>;

  userId?: string | null;
}

export class DirectTaxChallanGenerationService {
  constructor(
    private readonly repository:
      DirectTaxChallanRepository,
  ) {}

  async generateDraft(
    input: GenerateDirectTaxDraftChallanInput,
  ): Promise<DirectTaxChallan> {
    const statutorySettlement =
      await new StatutorySettlementService().generate({
        tenantId: input.tenantId,
        financeTenantId: input.financeTenantId,
        organizationId: input.organizationId,
        financialYearId: input.financialYearId,
        liabilities: [
          this.buildStatutoryLiability(input),
        ],
        metadata: {
          ...(input.metadata ?? {}),
          source: "DIRECT_TAX_CHALLAN_GENERATION_SERVICE",
          sourceDocumentId: input.sourceDocumentId,
          sourceDocumentType: input.sourceDocumentType,
        },
      });

    const payload =
      statutorySettlement.payload as DirectTaxSettlementPayload;

    const service =
      new DirectTaxChallanService(
        this.repository,
      );

    const challanInput: CreateDirectTaxChallanInput = {
      tenantId: input.tenantId,
      financeTenantId: input.financeTenantId,
      organizationId: input.organizationId,
      financialYearId: input.financialYearId,

      challanNumber: null,
      challanCode: input.challanCode,
      sectionReference: input.sectionReference,
      legacySectionReference:
        input.legacySectionReference ?? null,

      assessmentYear:
        input.assessmentYear ?? null,

      taxPeriodFrom:
        input.taxPeriodFrom,

      taxPeriodTo:
        input.taxPeriodTo,

      dueDate:
        input.dueDate ?? null,

      remarks:
        statutorySettlement.reason,

      metadata: {
        ...(input.metadata ?? {}),
        generatedBy:
          "STATUTORY_SETTLEMENT_ENGINE",
        statutorySettlement: {
          generated:
            statutorySettlement.generated,
          adapterCode:
            statutorySettlement.adapterCode,
          countryCode:
            statutorySettlement.countryCode,
          paymentReference:
            statutorySettlement.paymentReference ?? null,
          reason:
            statutorySettlement.reason,
          metadata:
            statutorySettlement.metadata ?? null,
        },
        settlementPayload:
          payload,
        sourceDocumentId:
          input.sourceDocumentId,
        sourceDocumentType:
          input.sourceDocumentType,
      },

      lines: [
        {
          sourceType:
            "DIRECT_TAX_DETERMINATION",
          sourceDocumentId:
            input.sourceDocumentId,
          sourceLineId:
            input.sourceLineId ?? null,
          partyId:
            input.partyId ?? null,
          partyName:
            input.partyName ?? null,
          pan:
            input.pan ?? null,
          paymentNatureCode:
            input.paymentNatureCode,
          withholdingCode:
            input.withholdingCode,
          challanCode:
            input.challanCode,
          sectionReference:
            input.sectionReference,
          legacySectionReference:
            input.legacySectionReference ?? null,
          taxableAmount:
            input.taxableAmount,
          taxAmount:
            input.taxAmount,
          surchargeAmount:
            input.surchargeAmount ?? 0,
          cessAmount:
            input.cessAmount ?? 0,
          interestAmount:
            input.interestAmount ?? 0,
          penaltyAmount:
            input.penaltyAmount ?? 0,
          feeAmount:
            input.feeAmount ?? 0,
          metadata: {
            ...(input.metadata ?? {}),
            statutorySettlementPayload:
              payload,
          },
        },
      ],
    };

    return service.create(
      challanInput,
      input.userId ?? null,
    );
  }

  private buildStatutoryLiability(
  input: GenerateDirectTaxDraftChallanInput,
): StatutoryLiability {
  const now = new Date().toISOString();

  const totalInterestAmount =
    Number(input.interestAmount ?? 0);

  const totalPenaltyAmount =
    Number(input.penaltyAmount ?? 0);

  const totalFeeAmount =
    Number(input.feeAmount ?? 0);

  const totalTaxAmount =
    Number(input.taxAmount ?? 0) +
    Number(input.surchargeAmount ?? 0) +
    Number(input.cessAmount ?? 0);

  const totalAmount =
    totalTaxAmount +
    totalInterestAmount +
    totalPenaltyAmount +
    totalFeeAmount;

  const isTcs =
    input.withholdingCode.toUpperCase().includes("TCS") ||
    input.paymentNatureCode.toUpperCase().includes("TCS");

  return {
    id: input.sourceLineId ?? input.sourceDocumentId,
    tenantId: input.tenantId,
    financeTenantId: input.financeTenantId,
    organizationId: input.organizationId,
    financialYearId: input.financialYearId,
    countryCode: "IN",
    regime: isTcs ? "DIRECT_TAX_TCS" : "DIRECT_TAX_TDS",
    adapterCode: isTcs ? "IN_DIRECT_TAX_TCS" : "IN_DIRECT_TAX_TDS",
    jurisdictionCode: null,
    liabilityCode: input.withholdingCode,
    liabilityName: input.paymentNatureCode,
    periodFrom: input.taxPeriodFrom,
    periodTo: input.taxPeriodTo,
    dueDate: input.dueDate ?? input.taxPeriodTo,
    status: "OPEN",
    totalTaxableAmount: input.taxableAmount,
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
      challanCode: input.challanCode,
      sectionReference: input.sectionReference,
      legacySectionReference: input.legacySectionReference ?? null,
      partyId: input.partyId ?? null,
      partyName: input.partyName ?? null,
      pan: input.pan ?? null,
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