import type {
  StatutorySettlementProvider,
  StatutorySettlementGenerationContext,
  StatutorySettlementInstruction,
} from "../..";

export class IndiaEpfSettlementProvider
  implements StatutorySettlementProvider
{
  readonly providerCode =
    "IN_EPF_PROVIDER";

  readonly countryCode =
    "IN";

  readonly adapterCode =
    "IN_EPF";

  supports(
    context: StatutorySettlementGenerationContext,
  ): boolean {
    return context.liabilities.some(
      (liability) =>
        liability.countryCode === "IN" &&
        liability.adapterCode ===
          this.adapterCode &&
        liability.regime === "EPF",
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
          liability.regime === "EPF",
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
          "EPFO_ECR_CHALLAN",

        taxType:
          "EPF",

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
          ? "India EPF settlement instruction generated."
          : "No India EPF liabilities found.",

      metadata: {
        providerCode:
          this.providerCode,
        liabilityCount:
          liabilities.length,
      },
    };
  }
}