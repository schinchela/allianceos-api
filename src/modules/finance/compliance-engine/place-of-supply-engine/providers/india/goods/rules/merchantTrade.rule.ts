import type { PlaceOfSupplyContext } from "../../../../entities";

import type {
  GoodsPlaceOfSupplyRuleProvider,
  GoodsRuleDecision,
} from "../shared/types";

export class MerchantTradeRule implements GoodsPlaceOfSupplyRuleProvider {
  readonly ruleCode = "MERCHANT_TRADE";
  readonly priority = 960;

  applies(context: PlaceOfSupplyContext): boolean {
  return context.isMerchantTrade;
}

  execute(context: PlaceOfSupplyContext): GoodsRuleDecision {
    return {
      matched: true,
      ruleCode: this.ruleCode,
      placeOfSupplyState: null,
      placeOfSupplyCountry: context.recipient.countryCode,
      intraState: false,
      interState: true,
      taxTypes: ["IGST"],
      sectionReference: "Merchant trade / outside India goods framework",
      explanation:
        "Merchant trade transaction identified where goods do not enter India. Transaction is routed as an outside-India/zero-rated style goods supply for compliance treatment.",
      zeroRated: true,
      exportSupply: true,
      trace: [
        {
          step: 1,
          type: "FACT",
          code: "MERCHANT_TRADE",
          message: "Merchant trade transaction identified from metadata.",
        },
        {
          step: 2,
          type: "RULE",
          code: "OUTSIDE_INDIA_GOODS_FRAMEWORK",
          message:
            "Applied outside-India goods treatment for merchant trade transaction.",
        },
        {
          step: 3,
          type: "DECISION",
          code: "ZERO_RATED_STYLE_TREATMENT",
          message:
            "Transaction marked for export/outside-India reporting treatment.",
        },
      ],
    };
  }
}