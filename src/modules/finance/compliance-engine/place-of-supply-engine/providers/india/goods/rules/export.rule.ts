import type { PlaceOfSupplyContext } from "../../../../entities";

import type {
  GoodsPlaceOfSupplyRuleProvider,
  GoodsRuleDecision,
} from "../shared/types";

export class GoodsExportRule implements GoodsPlaceOfSupplyRuleProvider {
  readonly ruleCode = "GOODS_EXPORT";
  readonly priority = 990;

  applies(context: PlaceOfSupplyContext): boolean {
    return context.isExport || context.supplyNature === "EXPORT";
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
      sectionReference: "IGST Act, Section 11(b)",
      explanation:
        "Goods are exported from India. Place of supply is the location outside India.",
      zeroRated: true,
      exportSupply: true,
      trace: [
        {
          step: 1,
          type: "FACT",
          code: "EXPORT_SUPPLY",
          message: "Transaction identified as export of goods.",
        },
        {
          step: 2,
          type: "RULE",
          code: "IGST_ACT_11_B",
          message:
            "Applied Section 11(b): place of supply for exported goods is location outside India.",
        },
        {
          step: 3,
          type: "DECISION",
          code: "ZERO_RATED_EXPORT",
          message: "Export supply marked as zero-rated.",
        },
      ],
    };
  }
}