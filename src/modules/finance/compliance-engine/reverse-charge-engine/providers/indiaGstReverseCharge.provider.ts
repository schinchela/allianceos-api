import type {
  ReverseChargeInput,
  ReverseChargeResult,
  ReverseChargeTraceStep,
} from "../entities";

import {
  LegislativeAssetService,
  loadAllLegislativeAssets,
  type LegislativeAsset,
} from "../../legislative-data-platform/assets";

import {
  extractIndiaGstReverseChargeFacts,
} from "./indiaGstReverseCharge.facts";

import type {
  ReverseChargeProvider,
  ReverseChargeProviderInfo,
} from "./reverseCharge.provider";

export class IndiaGstReverseChargeProvider
  implements ReverseChargeProvider
{
  readonly info: ReverseChargeProviderInfo = {
    providerCode: "INDIA_GST_RCM_2017",
    providerName: "India GST Reverse Charge Provider",
    countryCode: "IN",
    lawCode: "INDIA_GST",
    lawVersion: "2017",
    effectiveFrom: "2017-07-01",
    effectiveTo: null,
    priority: 100,
    enabled: true,
  };

  supports(input: ReverseChargeInput): boolean {
    return (
      input.context.countryCode === "IN" &&
      input.context.lawCode === "INDIA_GST" &&
      input.context.lawVersion === "2017"
    );
  }

  async determine(
    input: ReverseChargeInput,
  ): Promise<ReverseChargeResult> {
    const facts =
      extractIndiaGstReverseChargeFacts(input);

    const matchedCase =
      this.resolveReverseChargeCase(
        input,
        facts,
      );

    const applicable =
      matchedCase !== null;

    const trace: ReverseChargeTraceStep[] = [
      {
        step: 1,
        type: "FACT",
        code: "RCM_FACTS",
        message: "Reverse charge facts normalized.",
      },
      {
        step: 2,
        type: "RULE",
        code: matchedCase?.code ?? "FORWARD_CHARGE_RULE",
        message:
          matchedCase?.ruleMessage ??
          "No reverse charge statutory case matched.",
      },
      {
        step: 3,
        type: "DECISION",
        code: applicable
          ? "RCM_APPLICABLE"
          : "FORWARD_CHARGE",
        message: applicable
          ? "Recipient liable to discharge tax."
          : "Supplier liable to discharge tax.",
      },
    ];

    return {
      reverseChargeCode: applicable
        ? "REVERSE_CHARGE"
        : "FORWARD_CHARGE",

      reverseChargeName: applicable
        ? "Reverse Charge"
        : "Forward Charge",

      countryCode: input.context.countryCode,
      lawCode: input.context.lawCode,
      lawVersion: input.context.lawVersion,

      applicable,

      supplierLiable: !applicable,
      recipientLiable: applicable,

      sectionReference:
        matchedCase?.sectionReference ?? null,

      notificationNumber:
        matchedCase?.notificationNumber ?? null,

      explanation:
        matchedCase?.explanation ??
        "Supplier liable under forward charge.",

      trace,

      metadata: {
        facts,
        matchedCase,
      },
    };
  }

  private resolveReverseChargeCase(
    input: ReverseChargeInput,
    facts: ReturnType<typeof extractIndiaGstReverseChargeFacts>,
  ): {
    code: string;
    ruleMessage: string;
    sectionReference: string;
    notificationNumber: string | null;
    explanation: string;
  } | null {
    if (facts.importOfServices) {
      return {
        code: "IMPORT_OF_SERVICES",
        ruleMessage: "Import of services identified.",
        sectionReference: "IGST Act - Import of Services",
        notificationNumber: null,
        explanation:
          "Reverse charge applicable on import of services.",
      };
    }

    if (facts.manualReverseCharge) {
      return {
        code: "MANUAL_REVERSE_CHARGE",
        ruleMessage:
          "Reverse charge indicated by transaction.",
        sectionReference: "CGST Act Section 9",
        notificationNumber: null,
        explanation:
          "Reverse charge mechanism applies.",
      };
    }

    const asset =
      this.findReverseChargeAsset(
        input,
        facts,
      );

    if (asset) {
      return {
        code: asset.assetCode,
        ruleMessage:
          `${asset.assetName} reverse charge rule matched.`,
        sectionReference: String(
          asset.metadata.sectionReference ??
            "CGST Act Section 9(3)",
        ),
        notificationNumber:
          asset.metadata.notificationNumber
            ? String(asset.metadata.notificationNumber)
            : null,
        explanation: String(
          asset.metadata.explanation ??
            "Reverse charge applicable under notified statutory rule.",
        ),
      };
    }

    return null;
  }

  private findReverseChargeAsset(
    input: ReverseChargeInput,
    facts: ReturnType<typeof extractIndiaGstReverseChargeFacts>,
  ): LegislativeAsset | null {
    const service =
      new LegislativeAssetService();

    service.clear();

    service.registerAssets(
      loadAllLegislativeAssets(),
    );

    const assets =
      service.findEffectiveAssets({
        countryCode: input.context.countryCode,
        lawCode: input.context.lawCode,
        lawVersion: input.context.lawVersion,
        assetType: "REVERSE_CHARGE_RULE",
        transactionDate:
          input.context.transactionDate,
      });

    return (
      assets.find((asset) => {
        const supplierType =
          asset.metadata.supplierType
            ? String(asset.metadata.supplierType)
            : null;

        const sac =
          asset.metadata.sac
            ? String(asset.metadata.sac)
            : null;

        if (
          supplierType &&
          supplierType !== facts.supplierType
        ) {
          return false;
        }

        if (
          sac &&
          sac !== facts.sac
        ) {
          return false;
        }

        return true;
      }) ?? null
    );
  }
}