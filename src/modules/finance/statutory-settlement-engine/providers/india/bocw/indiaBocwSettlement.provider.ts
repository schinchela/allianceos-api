import type {
  StatutorySettlementProvider,
  StatutorySettlementGenerationContext,
  StatutorySettlementInstruction,
} from "../..";

export class IndiaBocwSettlementProvider
  implements StatutorySettlementProvider
{
  readonly providerCode =
    "IN_BOCW_PROVIDER";

  readonly countryCode =
    "IN";

  readonly adapterCode =
    "IN_BOCW";

  supports(
    context: StatutorySettlementGenerationContext,
  ): boolean {
    return context.liabilities.some(
      (liability) =>
        liability.countryCode === "IN" &&
        liability.adapterCode ===
          this.adapterCode &&
        liability.regime === "BOCW",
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
          liability.regime === "BOCW",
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
          "BOCW_CESS_CHALLAN",

        taxType:
          "BOCW",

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
          ? "India BOCW settlement instruction generated."
          : "No India BOCW liabilities found.",

      metadata: {
        providerCode:
          this.providerCode,
        liabilityCount:
          liabilities.length,
      },
    };
  }
}