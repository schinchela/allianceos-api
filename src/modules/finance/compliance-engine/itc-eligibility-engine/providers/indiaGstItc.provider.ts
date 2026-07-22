import type {
  ItcComponent,
  ItcEligibilityInput,
  ItcEligibilityResult,
  ItcEligibilityStatus,
} from "../entities";

import type {
  ItcEligibilityProvider,
  ItcEligibilityProviderInfo,
} from "./itcEligibility.provider";

import type {
  ItcTraceStep,
} from "../entities";

function allocateComponents(
  components: ItcComponent[],
  percentageEligible: number,
): ItcComponent[] {
  return components.map((component) => {
    const eligibleAmount =
      (component.taxAmount * percentageEligible) / 100;

    return {
      ...component,
      eligibleAmount,
      blockedAmount: component.taxAmount - eligibleAmount,
      deferredAmount: 0,
      reversalAmount: 0,
    };
  });
}

export class IndiaGstItcEligibilityProvider
  implements ItcEligibilityProvider
{
  readonly info: ItcEligibilityProviderInfo = {
    providerCode: "INDIA_GST_ITC_2017",
    providerName: "India GST ITC Eligibility Provider",
    countryCode: "IN",
    lawCode: "INDIA_GST",
    lawVersion: "2017",
    effectiveFrom: "2017-07-01",
    effectiveTo: null,
    priority: 100,
    enabled: true,
  };

  supports(input: ItcEligibilityInput): boolean {
    return (
      input.countryCode === "IN" &&
      input.lawCode === "INDIA_GST" &&
      input.lawVersion === "2017"
    );
  }

  async determine(
    input: ItcEligibilityInput,
  ): Promise<ItcEligibilityResult> {
    if (input.taxDirection !== "INPUT") {
      return this.notApplicable(input);
    }

    if (!input.recipientRegistered) {
      return this.blocked(
        input,
        "Recipient is not registered for GST.",
        "CGST Act, Section 16",
      );
    }

    if (!input.supplierRegistered && !input.isReverseCharge && !input.isImport) {
  return this.deferred(
    input,
    "Supplier is not registered and the transaction is not covered by reverse charge or import ITC.",
    "CGST Act, Section 16(2)",
  );
}

    if (!input.hasValidTaxInvoice) {
      return this.deferred(
        input,
        "Valid tax invoice is not available.",
        "CGST Act, Section 16(2)",
      );
    }

    if (input.isBlockedCredit) {
      return this.blocked(
        input,
        input.blockedReason || "Credit blocked under GST provisions.",
        "CGST Act, Section 17(5)",
      );
    }

    if (!input.usedForBusiness) {
      return this.blocked(
        input,
        "Goods or services are not used for business purposes.",
        "CGST Act, Section 16(1)",
      );
    }

    if (!input.paymentMadeWithin180Days && !input.isReverseCharge) {
      return this.deferred(
        input,
        "Payment not made within 180 days.",
        "CGST Rules, 180-day payment condition",
      );
    }

    const percentageEligible = Math.max(
      0,
      Math.min(100, input.businessUsePercentage),
    );

    if (percentageEligible < 100) {
      return this.partial(input, percentageEligible);
    }

    return this.eligible(input);
  }

  private buildTrace(
  code: string,
  message: string,
): ItcTraceStep[] {
  return [
    {
      step: 1,
      type: "FACT",
      code: "ITC_FACTS",
      message: "ITC eligibility facts evaluated.",
    },
    {
      step: 2,
      type: "RULE",
      code,
      message,
    },
    {
      step: 3,
      type: "DECISION",
      code: "ITC_DECISION",
      message: "ITC eligibility determined.",
    },
  ];
}
  private eligible(input: ItcEligibilityInput): ItcEligibilityResult {
    return {
      eligibilityCode: "ITC_FULLY_ELIGIBLE",
      eligibilityName: "ITC Fully Eligible",
      countryCode: input.countryCode,
      lawCode: input.lawCode,
      lawVersion: input.lawVersion,
      status: "ELIGIBLE",
      percentageEligible: 100,
      claimableAmount: input.taxAmount,
      blockedAmount: 0,
      deferredAmount: 0,
      reversalAmount: 0,
      components: allocateComponents(input.taxComponents, 100),
      sectionReference: "CGST Act, Section 16",
      ruleReference: null,
      trace: this.buildTrace(
    "SECTION_16",
    "Section 16 eligibility conditions satisfied.",),
      explanation:
        "Input tax credit is fully eligible based on registration, invoice availability, business use, and payment conditions.",
      metadata: this.buildMetadata(input),
    };
  }

  private partial(
    input: ItcEligibilityInput,
    percentageEligible: number,
  ): ItcEligibilityResult {
    const claimableAmount =
      (input.taxAmount * percentageEligible) / 100;

    return {
      eligibilityCode: "ITC_PARTIALLY_ELIGIBLE",
      eligibilityName: "ITC Partially Eligible",
      countryCode: input.countryCode,
      lawCode: input.lawCode,
      lawVersion: input.lawVersion,
      status: "PARTIALLY_ELIGIBLE",
      percentageEligible,
      claimableAmount,
      blockedAmount: input.taxAmount - claimableAmount,
      deferredAmount: 0,
      reversalAmount: 0,
      components: allocateComponents(
        input.taxComponents,
        percentageEligible,
      ),
      sectionReference: "CGST Act, Sections 16 and 17",
      ruleReference: "Common / partial business use",
       trace: this.buildTrace(
    "PARTIAL_BUSINESS_USE",
    "Business-use percentage applied for partial ITC eligibility.",
  ),
      explanation:
        "Input tax credit is partially eligible based on business-use percentage.",
      metadata: this.buildMetadata(input),
    };
  }

  private blocked(
    input: ItcEligibilityInput,
    reason: string,
    sectionReference: string,
  ): ItcEligibilityResult {
    return {
      eligibilityCode: "ITC_BLOCKED",
      eligibilityName: "ITC Blocked",
      countryCode: input.countryCode,
      lawCode: input.lawCode,
      lawVersion: input.lawVersion,
      status: "BLOCKED",
      percentageEligible: 0,
      claimableAmount: 0,
      blockedAmount: input.taxAmount,
      deferredAmount: 0,
      reversalAmount: 0,
      components: allocateComponents(input.taxComponents, 0),
      sectionReference,
      ruleReference: null,
      explanation: reason,
      trace: this.buildTrace(
    "SECTION_17_5",
    "Blocked credit provisions applied.",
),
      metadata: this.buildMetadata(input),
    };
  }

  private deferred(
    input: ItcEligibilityInput,
    reason: string,
    sectionReference: string,
  ): ItcEligibilityResult {
    return {
      eligibilityCode: "ITC_DEFERRED",
      eligibilityName: "ITC Deferred",
      countryCode: input.countryCode,
      lawCode: input.lawCode,
      lawVersion: input.lawVersion,
      status: "DEFERRED",
      percentageEligible: 0,
      claimableAmount: 0,
      blockedAmount: 0,
      deferredAmount: input.taxAmount,
      reversalAmount: 0,
      components: input.taxComponents.map((component) => ({
        ...component,
        eligibleAmount: 0,
        blockedAmount: 0,
        deferredAmount: component.taxAmount,
        reversalAmount: 0,
      })),
      sectionReference,
      ruleReference: null,
      explanation: reason,
      trace: this.buildTrace(
    "SECTION_16_2",
    "Invoice/payment conditions not yet satisfied.",
),
      metadata: this.buildMetadata(input),
    };
  }

  private notApplicable(
    input: ItcEligibilityInput,
  ): ItcEligibilityResult {
    return {
      eligibilityCode: "ITC_NOT_APPLICABLE",
      eligibilityName: "ITC Not Applicable",
      countryCode: input.countryCode,
      lawCode: input.lawCode,
      lawVersion: input.lawVersion,
      status: "NOT_APPLICABLE",
      percentageEligible: 0,
      claimableAmount: 0,
      blockedAmount: 0,
      deferredAmount: 0,
      reversalAmount: 0,
      components: [],
      sectionReference: null,
      ruleReference: null,
      trace: this.buildTrace(
    "OUTPUT_TAX",
    "ITC not applicable for output tax.",
),
      explanation:
        "Input tax credit is not applicable for output tax transactions.",
      metadata: this.buildMetadata(input),
    };
  }

  private buildMetadata(
  input: ItcEligibilityInput,
): Record<string, unknown> {
  return {
    ...(input.metadata ?? {}),
    taxDirection: input.taxDirection,
    recipientRegistered: input.recipientRegistered,
    supplierRegistered: input.supplierRegistered,
    hasValidTaxInvoice: input.hasValidTaxInvoice,
    usedForBusiness: input.usedForBusiness,
    businessUsePercentage: input.businessUsePercentage,
    isBlockedCredit: input.isBlockedCredit,
    blockedReason: input.blockedReason ?? null,
    isReverseCharge: input.isReverseCharge,
    isImport: input.isImport,
    isCapitalGoods: input.isCapitalGoods,
    isCommonCredit: input.isCommonCredit,
    paymentMadeWithin180Days: input.paymentMadeWithin180Days,
  };
}

}