import type { PlaceOfSupplyContext } from "../../../../entities";

import type {
  GoodsPlaceOfSupplyRuleProvider,
  GoodsRuleDecision,
} from "../shared/types";

export class SezGoodsRule implements GoodsPlaceOfSupplyRuleProvider {
  readonly ruleCode = "SEZ_SUPPLY";
  readonly priority = 980;

  applies(context: PlaceOfSupplyContext): boolean {
    return context.isSezSupply;
  }

  execute(context: PlaceOfSupplyContext): GoodsRuleDecision {
    return {
      matched: true,
      ruleCode: this.ruleCode,
      placeOfSupplyState: context.recipient.stateCode ?? null,
      placeOfSupplyCountry: context.recipient.countryCode,
      intraState: false,
      interState: true,
      taxTypes: ["IGST"],
      sectionReference: "IGST Act, Section 7(5)(b)",
      explanation:
        "Supply of goods to or by an SEZ developer or SEZ unit is treated as an inter-state supply.",
      zeroRated: true,
      sezSupply: true,
      trace: [
        {
          step: 1,
          type: "FACT",
          code: "SEZ_SUPPLY",
          message: "SEZ supply identified.",
        },
        {
          step: 2,
          type: "RULE",
          code: "IGST_ACT_7_5_B",
          message:
            "Applied Section 7(5)(b): SEZ supplies are inter-state supplies.",
        },
        {
          step: 3,
          type: "DECISION",
          code: "ZERO_RATED_SEZ",
          message: "SEZ supply marked as zero-rated/inter-state.",
        },
      ],
    };
  }
}