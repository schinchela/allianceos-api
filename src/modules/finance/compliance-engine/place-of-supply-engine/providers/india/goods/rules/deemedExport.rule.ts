import type { PlaceOfSupplyContext } from "../../../../entities";

import type {
  GoodsPlaceOfSupplyRuleProvider,
  GoodsRuleDecision,
} from "../shared/types";

import {
  getSupplierState,
  isSameState,
  taxTypesForIndia,
} from "../shared/helpers";

export class DeemedExportGoodsRule implements GoodsPlaceOfSupplyRuleProvider {
  readonly ruleCode = "DEEMED_EXPORT";
  readonly priority = 820;

 applies(context: PlaceOfSupplyContext): boolean {
  return context.isDeemedExport;
}

  execute(context: PlaceOfSupplyContext): GoodsRuleDecision {
    const placeOfSupplyState =
      context.movementTo?.stateCode ??
      context.recipientAddress.stateCode ??
      context.recipient.stateCode ??
      null;

    const placeOfSupplyCountry =
      context.movementTo?.countryCode ??
      context.recipientAddress.countryCode ??
      context.recipient.countryCode;

    const supplierState = getSupplierState(context);
    const intraState =
      placeOfSupplyCountry === "IN" && isSameState(supplierState, placeOfSupplyState);

    return {
      matched: true,
      ruleCode: this.ruleCode,
      placeOfSupplyState,
      placeOfSupplyCountry,
      intraState,
      interState: !intraState,
      taxTypes:
        placeOfSupplyCountry === "IN"
          ? taxTypesForIndia(supplierState, placeOfSupplyState)
          : ["IGST"],
      sectionReference: "CGST Act deemed export framework",
      explanation:
        "Deemed export goods supply identified. Place of supply follows the underlying domestic movement/no-movement facts while the transaction is tagged for deemed export treatment.",
      trace: [
        {
          step: 1,
          type: "FACT",
          code: "DEEMED_EXPORT",
          message: "Deemed export transaction identified from metadata.",
        },
        {
          step: 2,
          type: "RULE",
          code: "DEEMED_EXPORT_FRAMEWORK",
          message:
            "Applied deemed export compliance context over goods place-of-supply facts.",
        },
        {
          step: 3,
          type: "DECISION",
          code: intraState ? "INTRA_STATE_SUPPLY" : "INTER_STATE_SUPPLY",
          message: intraState
            ? "Supplier state and place of supply are the same. CGST and SGST apply."
            : "Supplier state and place of supply differ. IGST applies.",
        },
      ],
    };
  }
}