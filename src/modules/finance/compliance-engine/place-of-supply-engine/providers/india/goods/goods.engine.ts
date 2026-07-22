import type {
  PlaceOfSupplyContext,
  PlaceOfSupplyResult,
} from "../../../entities";

import {
  BillToShipToRule,
  DeemedExportGoodsRule,
  GoodsExportRule,
  GoodsImportRule,
  GoodsMovementRule,
  GoodsNoMovementRule,
  HighSeasRule,
  InstallationRule,
  JobWorkGoodsRule,
  MerchantTradeRule,
  OnboardConveyanceRule,
  SezGoodsRule,
} from "./rules";

import type {
  GoodsPlaceOfSupplyRuleProvider,
} from "./shared/types";

import {
  toResult,
} from "./shared/helpers";

const goodsRules: GoodsPlaceOfSupplyRuleProvider[] = [
  new GoodsImportRule(),
  new GoodsExportRule(),
  new SezGoodsRule(),
  new HighSeasRule(),
  new MerchantTradeRule(),
  new BillToShipToRule(),
  new InstallationRule(),
  new OnboardConveyanceRule(),
  new JobWorkGoodsRule(),
  new DeemedExportGoodsRule(),
  new GoodsMovementRule(),
  new GoodsNoMovementRule(),
];

function orderedRules(): GoodsPlaceOfSupplyRuleProvider[] {
  return [...goodsRules].sort((a, b) => b.priority - a.priority);
}

export function determineGoodsPlaceOfSupplyFromRules(
  context: PlaceOfSupplyContext,
): PlaceOfSupplyResult {
  for (const rule of orderedRules()) {
    if (!rule.applies(context)) continue;

    const decision = rule.execute(context);

    if (decision.matched) {
      return toResult(decision);
    }
  }

  return {
    placeOfSupplyState: context.recipient.stateCode ?? null,
    placeOfSupplyCountry: context.recipient.countryCode,
    intraState: false,
    interState: false,
    taxTypes: ["NONE"],
    reverseCharge: false,
    zeroRated: false,
    exportSupply: false,
    importSupply: false,
    sezSupply: false,
    ruleCode: "GOODS_UNDETERMINED",
    sectionReference: null,
    notificationReference: null,
    explanation:
      "No specific goods place-of-supply rule matched. Manual review recommended.",
    trace: [
      "1. [WARNING] NO_RULE_MATCHED: No goods place-of-supply rule matched.",
    ],
  };
}

export function listGoodsPlaceOfSupplyRules() {
  return orderedRules().map((rule) => ({
    ruleCode: rule.ruleCode,
    priority: rule.priority,
  }));
}