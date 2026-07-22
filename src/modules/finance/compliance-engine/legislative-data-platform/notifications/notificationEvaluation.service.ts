import {
  LegislativeAssetService,
} from "../assets";

import type {
  LegislativeAsset,
} from "../assets";

import type {
  NotificationEvaluationRequest,
  NotificationEvaluationResult,
} from "./notificationEvaluation.types";

import {
  loadAllLegislativeAssets,
} from "../assets";

export class NotificationEvaluationService {
  private readonly assets =
    new LegislativeAssetService();

  evaluate(
    request: NotificationEvaluationRequest,
  ): NotificationEvaluationResult {
    this.assets.clear();
    this.assets.registerAssets(
      this.loadAssets(),
    );

    const entry =
      this.findMatchingRateEntry(request);

    if (entry) {
      return this.toResult(
        request,
        entry,
      );
    }

    return {
      matched: true,
      notificationNumber: request.notificationNumber,
      entryCode: "DEFAULT_ENTRY",
      schedule: null,
      serialNumber: null,
      rate: 18,
      effectiveFrom: "2017-07-01",
      effectiveTo: null,
      conditionSatisfied: true,
      explanation:
        "No specific notification entry matched. Default GST rate applied pending detailed catalogue expansion.",
      metadata: {
        countryCode: request.countryCode,
        lawCode: request.lawCode,
        lawVersion: request.lawVersion,
        transactionDate: request.transactionDate,
        classificationCode:
          request.classificationCode ?? null,
        supplyType:
          request.supplyType ?? null,
      },
    };
  }

 private loadAssets(): LegislativeAsset[] {
  return loadAllLegislativeAssets();
}

  private findMatchingRateEntry(
    request: NotificationEvaluationRequest,
  ): LegislativeAsset | undefined {
    return this.assets.findEffectiveAssets({
      countryCode: request.countryCode,
      lawCode: request.lawCode,
      lawVersion: request.lawVersion,
      assetType: "RATE_ENTRY",
      transactionDate: request.transactionDate,
    }).find(
      (asset) =>
        asset.metadata.notificationNumber ===
          request.notificationNumber &&
        asset.metadata.classificationCode ===
          request.classificationCode &&
        this.conditionsSatisfied(
          asset,
          request.conditions ?? {},
        ),
    );
  }

  private toResult(
    request: NotificationEvaluationRequest,
    asset: LegislativeAsset,
  ): NotificationEvaluationResult {
    return {
      matched: true,
      notificationNumber:
        String(asset.metadata.notificationNumber ?? ""),
      entryCode:
        asset.assetCode,
      schedule:
        asset.metadata.schedule
          ? String(asset.metadata.schedule)
          : null,
      serialNumber:
        asset.metadata.serialNumber
          ? String(asset.metadata.serialNumber)
          : null,
      rate:
        Number(asset.metadata.rate ?? 0),
      effectiveFrom:
        asset.effectiveFrom,
      effectiveTo:
        asset.effectiveTo ?? null,
      conditionSatisfied: true,
      explanation:
        String(asset.metadata.explanation ?? asset.assetName),
      metadata: {
        assetId: asset.assetId,
        assetCode: asset.assetCode,
        assetName: asset.assetName,
        countryCode: request.countryCode,
        lawCode: request.lawCode,
        lawVersion: request.lawVersion,
        transactionDate: request.transactionDate,
        classificationCode:
          request.classificationCode ?? null,
        supplyType:
          request.supplyType ?? null,
      },
    };
  }

  private conditionsSatisfied(
    asset: LegislativeAsset,
    suppliedConditions: Record<string, unknown>,
  ): boolean {
    const requiredConditions =
      asset.metadata.requiredConditions as
        | Record<string, unknown>
        | undefined;

    if (!requiredConditions) {
      return true;
    }

    return Object.entries(requiredConditions).every(
      ([key, value]) =>
        suppliedConditions[key] === value,
    );
  }
}