import type {
  StatutorySettlementProvider,
  StatutorySettlementGenerationContext,
  StatutorySettlementInstruction,
} from "../..";

export class IndiaLabourWelfareFundSettlementProvider
  implements StatutorySettlementProvider
{
  readonly providerCode =
    "IN_LABOUR_WELFARE_FUND_PROVIDER";

  readonly countryCode =
    "IN";

  readonly adapterCode =
    "IN_LABOUR_WELFARE_FUND";

  supports(
    context: StatutorySettlementGenerationContext,
  ): boolean {
    return context.liabilities.some(
      (liability) =>
        liability.countryCode === "IN" &&
        liability.adapterCode ===
          this.adapterCode &&
        liability.regime ===
          "LABOUR_WELFARE_FUND",
    );
  }

  async generate(
    context: StatutorySettlementGenerationContext,
  ): Promise<StatutorySettlementInstruction> {
    const liabilities =
      context.liabilities.filter(
        (liability) =>
          liability.countryCode === "IN" &&
          liability.adapterCode ===
            this.adapterCode &&
          liability.regime ===
            "LABOUR_WELFARE_FUND",
      );

    const totalAmount =
      liabilities.reduce(
        (total, liability) =>
          total + liability.outstandingAmount,
        0,
      );

    return {
      generated:
        liabilities.length > 0 &&
        totalAmount > 0,

      adapterCode:
        this.adapterCode,

      countryCode:
        this.countryCode,

      paymentReference:
        null,

      payload: {
        challanType:
          "LABOUR_WELFARE_FUND_CHALLAN",

        taxType:
          "LABOUR_WELFARE_FUND",

        jurisdictionCode:
          context.metadata?.jurisdictionCode ?? null,

        stateCode:
          context.metadata?.stateCode ?? null,

        liabilities:
          liabilities.map((liability) => ({
            liabilityId:
              liability.id,
            liabilityCode:
              liability.liabilityCode,
            liabilityName:
              liability.liabilityName,
            periodFrom:
              liability.periodFrom,
            periodTo:
              liability.periodTo,
            dueDate:
              liability.dueDate,
            outstandingAmount:
              liability.outstandingAmount,
            metadata:
              liability.metadata,
          })),

        totalAmount,
      },

      reason:
        liabilities.length > 0
          ? "India Labour Welfare Fund settlement instruction generated."
          : "No India Labour Welfare Fund liabilities found.",

      metadata: {
        providerCode:
          this.providerCode,
        liabilityCount:
          liabilities.length,
      },
    };
  }
}