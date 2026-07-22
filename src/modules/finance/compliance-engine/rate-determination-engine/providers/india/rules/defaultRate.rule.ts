import type {
  ComplianceCalculationInput,
} from "../../../../entities";

import { RateCatalogueService } from "../../../../legislative-data-platform";

import type {
  RateDeterminationResult,
} from "../../../entities";

import type {
  IndiaRateRuleDecision,
  IndiaRateRuleProvider,
  RateDecisionTraceStep,
} from "../shared/types";

export class DefaultRateRule
  implements IndiaRateRuleProvider
{
  private readonly rateCatalogue =
    new RateCatalogueService();

  readonly ruleCode = "DEFAULT_RATE";

  readonly priority = 1;

  applies(
    _input: ComplianceCalculationInput,
  ): boolean {
    return true;
  }

  determine(
    input: ComplianceCalculationInput,
  ): IndiaRateRuleDecision {

    const rateAsset =
      this.rateCatalogue.first(
        input.context.countryCode,
        input.context.lawCode,
        input.context.lawVersion,
      );

    if (!rateAsset) {
      throw new Error(
        "No applicable GST rate found.",
      );
    }

    const metadata =
      rateAsset.metadata;

    const trace: RateDecisionTraceStep[] = [
      {
        step: 1,
        type: "FACT",
        code: "STANDARD_SUPPLY",
        message:
          "No statutory override matched.",
      },
      {
        step: 2,
        type: "RULE",
        code: "DEFAULT_RATE_RULE",
        message:
          "Resolved using legislative rate catalogue.",
      },
      {
        step: 3,
        type: "DECISION",
        code: "STANDARD_RATE",
        message:
          "Applicable GST rate selected.",
      },
    ];

    return {

      matched: true,

      rateCode:
        rateAsset.assetCode,

      rateName:
        rateAsset.assetName,

      countryCode:
        rateAsset.countryCode,

      lawCode:
        rateAsset.lawCode,

      lawVersion:
        rateAsset.lawVersion,

      gstRate:
        Number(
          metadata.gstRate ?? 0,
        ),

      breakup: {

        cgstRate:
          Number(
            metadata.cgstRate ?? 0,
          ),

        sgstRate:
          Number(
            metadata.sgstRate ?? 0,
          ),

        igstRate:
          Number(
            metadata.igstRate ?? 0,
          ),

        utgstRate:
          Number(
            metadata.utgstRate ?? 0,
          ),

        cessRate:
          Number(
            metadata.cessRate ?? 0,
          ),
      },

      source: {

        notificationAssetId:
          String(
            metadata.notificationAssetId ?? "",
          ),

        notificationNumber:
          String(
            metadata.notificationNumber ??
            "01/2017-CT(R)",
          ),

        schedule:
          metadata.schedule
            ? String(metadata.schedule)
            : undefined,

        serialNumber:
          metadata.serialNumber
            ? String(metadata.serialNumber)
            : undefined,

        effectiveFrom:
          rateAsset.effectiveFrom,

        effectiveTo:
          rateAsset.effectiveTo ?? null,
      },

      exemption: false,

      reverseChargeApplicable: false,

      compositionApplicable: false,

      metadata: {
        assetId:
          rateAsset.assetId,
      },

      trace,
    };
  }
}