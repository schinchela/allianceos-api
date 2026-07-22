import type {
  DirectTaxRateDefinition,
} from "./rate.types";

import type {
  DirectTaxRateResult,
} from "./rateResult.types";

export interface DirectTaxRateEngineInput {
  definition: DirectTaxRateDefinition;

  resident: boolean;

  isCompany?: boolean;

  transactionDate: string;

  metadata?: Record<string, unknown>;
}

export class DirectTaxRateEngine {
  resolve(
    input: DirectTaxRateEngineInput,
  ): DirectTaxRateResult {
    const definition = input.definition;

    const companySpecificRate =
      input.isCompany === true
        ? definition.companyRate
        : input.isCompany === false
          ? definition.nonCompanyRate
          : null;

    const selectedRate =
      companySpecificRate !== null &&
      companySpecificRate !== undefined
        ? companySpecificRate
        : input.resident
          ? definition.residentRate
          : definition.nonResidentRate;

    return {
      resolved: true,
      rate: selectedRate,
      rateSource: "LEGISLATION",
      resident: input.resident,
      sectionReference: definition.sectionReference,
      withholdingCode: definition.withholdingCode,
      paymentNatureCode: definition.paymentNatureCode,
      effectiveFrom: definition.effectiveFrom ?? null,
      effectiveTo: definition.effectiveTo ?? null,
      reason:
        companySpecificRate !== null &&
        companySpecificRate !== undefined
          ? "Company/non-company specific statutory rate selected."
          : input.resident
            ? "Resident statutory rate selected."
            : "Non-resident statutory rate selected.",
      metadata: {
        ...(definition.metadata ?? {}),
        ...(input.metadata ?? {}),
        transactionDate: input.transactionDate,
      },
    };
  }
}