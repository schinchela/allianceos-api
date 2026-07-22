import type {
  ComplianceCalculationInput,
} from "../../../entities";

import type {
  DirectTaxProviderContext,
} from "../../entities";

import {
  DirectTaxWithholdingComputationService,
  type DirectTaxWithholdingComputationResult,
} from "../../withholding-engine";

type DirectTaxClassificationLike = {
  withholdingCode?: string;
  paymentNatureCode?: string;
  taxMechanism?: string;
};

function numberValue(
  value: unknown,
  fallback: number,
): number {
  const result = Number(value);

  return Number.isFinite(result)
    ? result
    : fallback;
}

function stringValue(
  value: unknown,
  fallback: string,
): string {
  return typeof value === "string" &&
    value.trim().length > 0
    ? value.trim()
    : fallback;
}

export async function computeDirectTaxWithholding(params: {
  input: ComplianceCalculationInput;
  classification: DirectTaxClassificationLike;
  legislation: Record<string, unknown>;
  context: DirectTaxProviderContext;
}): Promise<DirectTaxWithholdingComputationResult | null> {
  if (!params.context.db) {
    return null;
  }

  const input = params.input;
  const metadata = input.metadata ?? {};

  const transactionAmount = input.lines.reduce(
    (
      total: number,
      line: {
        taxableAmount: number;
      },
    ) => total + Number(line.taxableAmount ?? 0),
    0,
  );

  const service =
    new DirectTaxWithholdingComputationService(
      params.context.db,
    );

  return service.compute({
    tenantId: input.context.tenantId,
    financeTenantId: input.context.financeTenantId,
    organizationId: input.context.organizationId,
    financialYearId: input.context.financialYearId,
    transactionDate: input.context.transactionDate,

    transactionAmount,
    taxableAmount: transactionAmount,

    sectionReference: stringValue(
      params.legislation.sectionReference,
      "UNKNOWN",
    ),

    withholdingCode: stringValue(
      params.classification.withholdingCode,
      stringValue(
        params.legislation.withholdingCode,
        "UNKNOWN",
      ),
    ),

    paymentNatureCode: stringValue(
      params.classification.paymentNatureCode,
      stringValue(
        params.legislation.paymentNatureCode,
        "UNKNOWN",
      ),
    ),

    taxDirection:
      params.classification.taxMechanism === "COLLECTION"
        ? "COLLECTION"
        : "WITHHOLDING",

    currencyCode: input.currencyCode ?? "INR",

    partyId:
      typeof metadata.partyId === "string"
        ? metadata.partyId
        : typeof metadata.vendorId === "string"
          ? metadata.vendorId
          : undefined,

    partyName:
      typeof metadata.partyName === "string"
        ? metadata.partyName
        : typeof metadata.vendorName === "string"
          ? metadata.vendorName
          : undefined,

    pan:
      typeof metadata.pan === "string"
        ? metadata.pan
        : null,

    tan:
      typeof metadata.tan === "string"
        ? metadata.tan
        : null,

    residency:
      typeof metadata.residency === "string"
        ? metadata.residency
        : "RESIDENT",

    resident:
      metadata.residency !== "NON_RESIDENT",

    isCompany:
      metadata.payeeType === "COMPANY"
        ? true
        : metadata.payeeType
          ? false
          : undefined,

    threshold: {
      thresholdType: "AGGREGATE_FINANCIAL_YEAR",
      singleTransactionThreshold: null,
      aggregateFinancialYearThreshold: numberValue(
        params.legislation.thresholdAmount,
        50000,
      ),
      currencyCode: input.currencyCode ?? "INR",
      appliesOnGrossAmount: false,
      appliesOnTaxableAmount: true,
    },

    roundOff: true,

    metadata: {
      ...metadata,
      legislation: params.legislation,
      source: "DTX-060_WITHHOLDING_COMPUTATION",
    },
  });
}