import { ReportingMappingService } from "../../reporting-mapping-engine";

import type { TaxDeterminationContext } from "../entities";
import type { TaxPipelineProvider } from "./taxPipeline.provider";

export class ReportingMappingPipelineProvider
  implements TaxPipelineProvider
{
  readonly providerCode = "REPORTING_MAPPING_PIPELINE_PROVIDER";

  readonly stageCode = "080_REPORTING_MAPPING";

  async execute(
    context: TaxDeterminationContext,
  ): Promise<TaxDeterminationContext> {
    const input = context.input;

    const calculation = context.stages.calculation!;
    const placeOfSupply = context.stages.placeOfSupply!;
    const itc = context.stages.itc!;

    const service = new ReportingMappingService();

    const reporting = await service.determine({
      countryCode: input.context.countryCode,
      lawCode: input.context.lawCode,
      lawVersion: input.context.lawVersion,
      transactionDate: input.context.transactionDate,

      transactionType: input.transactionType,
      taxDirection: input.taxDirection,

      natureOfSupply: context.stages.natureOfSupply,

      placeOfSupplyState:
        placeOfSupply.placeOfSupplyState ?? null,

      isExport: placeOfSupply.exportSupply,
      isImport: placeOfSupply.importSupply,
      isSezSupply: placeOfSupply.sezSupply,

      itcStatus: itc.status,

      amount: {
        taxableValue:
          context.stages
            .valuation!
            .taxableValue,

        igstAmount:
          this.componentAmount(
            calculation,
            "IGST",
          ),
        cgstAmount:
          this.componentAmount(
            calculation,
            "CGST",
          ),
        sgstAmount:
          this.componentAmount(
            calculation,
            "SGST",
          ),
        utgstAmount:
          this.componentAmount(
            calculation,
            "UTGST",
          ),
        cessAmount:
          this.componentAmount(
            calculation,
            "CESS",
          ),

        totalTaxAmount:
          calculation
            .totalTaxAmount,
        grossAmount:
          calculation
            .totalGrossAmount,
      },

      metadata: {
        source:
          "TAX_DETERMINATION_PIPELINE",
        recipientRegistered:
          input.recipient
            ?.isRegistered ===
          true,
        recipientGstin:
          input.recipient
            ?.taxRegistrationNumber ??
          null,
      },
    });

    return {
      ...context,
      stages: {
        ...context.stages,
        reporting,
      },
    };
  }

  private componentAmount(
    calculation:
      TaxDeterminationContext[
        "stages"
      ]["calculation"],
    componentCode: string,
  ): number {
    if (!calculation) {
      return 0;
    }

    return Math.round(
      calculation.lines
        .flatMap(
          (line) =>
            line.components,
        )
        .filter(
          (component) =>
            component
              .componentCode ===
            componentCode,
        )
        .reduce(
          (sum, component) =>
            sum +
            component.taxAmount,
          0,
        ) *
        100,
    ) / 100;
  }
}