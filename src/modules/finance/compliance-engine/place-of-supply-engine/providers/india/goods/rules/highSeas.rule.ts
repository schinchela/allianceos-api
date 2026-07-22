import type { PlaceOfSupplyContext } from "../../../../entities";

import type {
  GoodsPlaceOfSupplyRuleProvider,
  GoodsRuleDecision,
} from "../shared/types";

export class HighSeasRule implements GoodsPlaceOfSupplyRuleProvider {
  readonly ruleCode = "HIGH_SEAS";
  readonly priority = 970;

  applies(context: PlaceOfSupplyContext): boolean {
  return context.isHighSeasSale;
}

  execute(context: PlaceOfSupplyContext): GoodsRuleDecision {
    return {
      matched: true,
      ruleCode: this.ruleCode,
      placeOfSupplyState: context.recipient.stateCode ?? null,
      placeOfSupplyCountry: "IN",
      intraState: false,
      interState: true,
      taxTypes: ["IGST"],
      sectionReference: "Customs / IGST import framework",
      explanation:
        "High seas sale identified. GST treatment follows import framework and is generally aligned with customs clearance/import taxation.",
      importSupply: true,
      trace: [
        {
          step: 1,
          type: "FACT",
          code: "HIGH_SEAS_SALE",
          message: "High seas sale identified from transaction metadata.",
        },
        {
          step: 2,
          type: "RULE",
          code: "IMPORT_FRAMEWORK",
          message:
            "Applied import framework treatment for high seas transaction.",
        },
        {
          step: 3,
          type: "DECISION",
          code: "IMPORT_TREATMENT",
          message: "Transaction routed through import supply treatment.",
        },
      ],
    };
  }
}