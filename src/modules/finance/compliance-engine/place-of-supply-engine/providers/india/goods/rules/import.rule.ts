import type { PlaceOfSupplyContext } from "../../../../entities";

import type {
  GoodsPlaceOfSupplyRuleProvider,
  GoodsRuleDecision,
} from "../shared/types";

export class GoodsImportRule implements GoodsPlaceOfSupplyRuleProvider {
  readonly ruleCode = "GOODS_IMPORT";
  readonly priority = 1000;

  applies(context: PlaceOfSupplyContext): boolean {
    return context.isImport || context.supplyNature === "IMPORT";
  }

  execute(context: PlaceOfSupplyContext): GoodsRuleDecision {
    const placeOfSupplyState =
      context.recipientAddress.stateCode ?? context.recipient.stateCode ?? null;

    return {
      matched: true,
      ruleCode: this.ruleCode,
      placeOfSupplyState,
      placeOfSupplyCountry: "IN",
      intraState: false,
      interState: true,
      taxTypes: ["IGST"],
      sectionReference: "IGST Act, Section 11(a)",
      explanation:
        "Goods are imported into India. Place of supply is the location of the importer.",
      importSupply: true,
      trace: [
        {
          step: 1,
          type: "FACT",
          code: "IMPORT_SUPPLY",
          message: "Transaction identified as import of goods.",
        },
        {
          step: 2,
          type: "RULE",
          code: "IGST_ACT_11_A",
          message:
            "Applied Section 11(a): place of supply for imported goods is importer location.",
        },
        {
          step: 3,
          type: "DECISION",
          code: "IGST_APPLICABLE",
          message: "Import treated as inter-state supply with IGST.",
        },
      ],
    };
  }
}