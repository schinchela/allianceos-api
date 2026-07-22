import { ItcEligibilityService } from "../../itc-eligibility-engine";

import type { TaxDeterminationContext } from "../entities";
import type { TaxPipelineProvider } from "./taxPipeline.provider";

export class ItcEligibilityPipelineProvider implements TaxPipelineProvider {
  readonly providerCode = "ITC_ELIGIBILITY_PIPELINE_PROVIDER";
  readonly stageCode = "070_ITC_ELIGIBILITY";

  async execute(
    context: TaxDeterminationContext,
  ): Promise<TaxDeterminationContext> {
    const input = context.input;
    const calculation = context.stages.calculation;

    const service = new ItcEligibilityService();

    const itc = await service.determine({
      countryCode: input.context.countryCode,
      lawCode: input.context.lawCode,
      lawVersion: input.context.lawVersion,
      transactionDate: input.context.transactionDate,
      taxDirection: input.taxDirection === "INPUT" ? "INPUT" : "OUTPUT",
      taxAmount: calculation?.totalTaxAmount ?? 0,
      taxComponents:
        calculation?.lines?.flatMap((line: any) =>
  line.taxComponents?.map((component: any) => ({
    taxType: component.taxType,
    taxAmount: component.taxAmount,
    eligibleAmount: 0,
    blockedAmount: 0,
    deferredAmount: 0,
    reversalAmount: 0,
  })) ?? [],
) ?? [],
      recipientRegistered: !!input.recipient?.isRegistered,
      supplierRegistered: !!input.supplier?.isRegistered,
      hasValidTaxInvoice: true,
      usedForBusiness: true,
      businessUsePercentage: 100,
      isBlockedCredit: false,
      blockedReason: null,
      isReverseCharge: false,
      isImport: input.transactionType === "IMPORT",
      isCapitalGoods: false,
      isCommonCredit: false,
      paymentMadeWithin180Days: true,
      metadata: {
        source: "TAX_DETERMINATION_PIPELINE",
      },
    });

    return {
      ...context,
      stages: {
        ...context.stages,
        itc,
      },
    };
  }
}