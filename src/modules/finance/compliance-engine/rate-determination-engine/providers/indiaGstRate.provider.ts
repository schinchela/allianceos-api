import type {
  ComplianceCalculationInput,
} from "../../entities";

import { RateCatalogueService } from "../../legislative-data-platform";

import {
  extractIndiaGstRateFacts,
} from "./indiaGstRate.helpers";

import type {
  RateDeterminationProvider,
  RateDeterminationProviderInfo,
} from "./rateDetermination.provider";

import type {
  RateDeterminationResult,
} from "../entities";

import {
  getRules,
} from "./india";


export class IndiaGstRateDeterminationProvider
  implements RateDeterminationProvider
{
  private readonly rateCatalogue = new RateCatalogueService();

  readonly info: RateDeterminationProviderInfo = {
    providerCode: "INDIA_GST_RATE_2017",
    providerName: "India GST Rate Determination Provider",
    countryCode: "IN",
    lawCode: "INDIA_GST",
    lawVersion: "2017",
    effectiveFrom: "2017-07-01",
    effectiveTo: null,
    priority: 100,
    enabled: true,
  };

  supports(input: ComplianceCalculationInput): boolean {
    return (
      input.context.countryCode === "IN" &&
      input.context.lawCode === "INDIA_GST" &&
      input.context.lawVersion === "2017"
    );
  }

 async determine(
  input: ComplianceCalculationInput,
): Promise<RateDeterminationResult> {
  const pipelineTrace: unknown[] = [];
  const pipelineMetadata: Record<string, unknown> = {};

  for (const rule of getRules()) {
    if (!rule.applies(input)) {
      continue;
    }
    
    const enrichedInput =
  input as ComplianceCalculationInput & {
    pipelineMetadata?: Record<string, unknown>;
  };

enrichedInput.pipelineMetadata =
  pipelineMetadata;

const result =  rule.determine(enrichedInput);

    pipelineTrace.push(...result.trace);
    Object.assign(pipelineMetadata, result.metadata);

    if (result.matched) {
      return {
        rateCode: result.rateCode,
        rateName: result.rateName,
        countryCode: result.countryCode,
        lawCode: result.lawCode,
        lawVersion: result.lawVersion,
        gstRate: result.gstRate,
        breakup: result.breakup,
        source: result.source,
        exemption: result.exemption,
        reverseChargeApplicable: result.reverseChargeApplicable,
        compositionApplicable: result.compositionApplicable,
        metadata: {
          ...pipelineMetadata,
          ...result.metadata,
          trace: pipelineTrace,
        },
      };
    }
  }

  throw new Error("No GST rate rule matched.");
}
  private buildOverrideResult(
    rateAsset: {
      assetId: string;
      assetCode: string;
      assetName: string;
      countryCode: string;
      lawCode: string;
      lawVersion: string;
      effectiveFrom: string;
      effectiveTo?: string | null;
      metadata: Record<string, unknown>;
    },
    rateCode: string,
    rateName: string,
    gstRate: number,
    facts: ReturnType<typeof extractIndiaGstRateFacts>,
    options: {
      exemption: boolean;
      reason: string;
    },
  ): RateDeterminationResult {
    const metadata = rateAsset.metadata;

    return {
      rateCode,
      rateName,
      countryCode: rateAsset.countryCode,
      lawCode: rateAsset.lawCode,
      lawVersion: rateAsset.lawVersion,
      gstRate,
      breakup: {
        cgstRate: 0,
        sgstRate: 0,
        igstRate: 0,
        utgstRate: 0,
        cessRate: 0,
      },
      source: {
        notificationAssetId: String(metadata.notificationAssetId ?? ""),
        notificationNumber: String(
          metadata.notificationNumber ?? "Statutory override",
        ),
        schedule: metadata.schedule ? String(metadata.schedule) : undefined,
        serialNumber: metadata.serialNumber
          ? String(metadata.serialNumber)
          : undefined,
        effectiveFrom: rateAsset.effectiveFrom,
        effectiveTo: rateAsset.effectiveTo ?? null,
      },
      exemption: options.exemption,
      reverseChargeApplicable: facts.isReverseCharge,
      compositionApplicable: facts.isComposition,
      metadata: {
        assetId: rateAsset.assetId,
        override: true,
        overrideReason: options.reason,
        supplyType: facts.supplyType,
        itemType: facts.itemType,
        hsnSacCode: facts.hsnSacCode,
        goodsOrServiceDescription: facts.goodsOrServiceDescription,
        isNilRated: facts.isNilRated,
        isExempt: facts.isExempt,
        isNonGst: facts.isNonGst,
        isZeroRated: facts.isZeroRated,
        isReverseCharge: facts.isReverseCharge,
        isComposition: facts.isComposition,
      },
    };
  }

}