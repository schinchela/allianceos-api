import type {
  StatutorySettlementProvider,
  StatutorySettlementGenerationContext,
  StatutorySettlementInstruction,
} from "../..";

export class IndiaDirectTaxTdsSettlementProvider
  implements StatutorySettlementProvider
{
  readonly providerCode =
    "IN_DIRECT_TAX_TDS_PROVIDER";

  readonly countryCode =
    "IN";

  readonly adapterCode =
    "IN_DIRECT_TAX_TDS";

  supports(
    context: StatutorySettlementGenerationContext,
  ): boolean {
    return context.liabilities.some(
      (liability) =>
        liability.countryCode === "IN" &&
        liability.adapterCode ===
          this.adapterCode &&
        liability.regime ===
          "DIRECT_TAX_TDS",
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
            "DIRECT_TAX_TDS",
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
          "ITNS_281",

        taxType:
          "TDS",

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
          ? "India Direct Tax TDS settlement instruction generated."
          : "No India Direct Tax TDS liabilities found.",

      metadata: {
        providerCode:
          this.providerCode,
        liabilityCount:
          liabilities.length,
      },
    };
  }
}