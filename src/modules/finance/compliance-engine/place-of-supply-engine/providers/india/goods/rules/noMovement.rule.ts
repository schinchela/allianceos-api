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

export class GoodsNoMovementRule implements GoodsPlaceOfSupplyRuleProvider {
  readonly ruleCode = "GOODS_NO_MOVEMENT";
  readonly priority = 100;

  applies(context: PlaceOfSupplyContext): boolean {
    return !context.movementTo?.stateCode;
  }

  execute(context: PlaceOfSupplyContext): GoodsRuleDecision {
    const placeOfSupplyState =
      context.recipientAddress.stateCode ??
      context.recipient.stateCode ??
      context.supplierAddress.stateCode ??
      null;

    const supplierState = getSupplierState(context);
    const intraState = isSameState(supplierState, placeOfSupplyState);

    return {
      matched: true,
      ruleCode: this.ruleCode,
      placeOfSupplyState,
      placeOfSupplyCountry: context.recipientAddress.countryCode,
      intraState,
      interState: !intraState,
      taxTypes: taxTypesForIndia(supplierState, placeOfSupplyState),
      sectionReference: "IGST Act, Section 10(1)(c)",
      explanation:
        "Goods do not involve movement. Place of supply is the location of goods at the time of delivery to recipient.",
      trace: [
        {
          step: 1,
          type: "FACT",
          code: "NO_MOVEMENT",
          message: "No movement of goods detected.",
        },
        {
          step: 2,
          type: "RULE",
          code: "IGST_ACT_10_1_C",
          message: "Applied Section 10(1)(c).",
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