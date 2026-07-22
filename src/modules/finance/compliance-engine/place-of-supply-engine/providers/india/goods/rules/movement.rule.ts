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

export class GoodsMovementRule implements GoodsPlaceOfSupplyRuleProvider {
  readonly ruleCode = "GOODS_MOVEMENT";
  readonly priority = 400;

  applies(context: PlaceOfSupplyContext): boolean {
    return !!context.movementTo?.stateCode;
  }

  execute(context: PlaceOfSupplyContext): GoodsRuleDecision {
    const placeOfSupplyState = context.movementTo!.stateCode!;
    const supplierState = getSupplierState(context);
    const intraState = isSameState(supplierState, placeOfSupplyState);

    return {
      matched: true,
      ruleCode: this.ruleCode,
      placeOfSupplyState,
      placeOfSupplyCountry: context.movementTo!.countryCode,
      intraState,
      interState: !intraState,
      taxTypes: taxTypesForIndia(supplierState, placeOfSupplyState),
      sectionReference: "IGST Act, Section 10(1)(a)",
      explanation:
        "Goods involve movement. Place of supply is the location where movement of goods terminates for delivery.",
      trace: [
        {
          step: 1,
          type: "FACT",
          code: "MOVEMENT_PRESENT",
          message: "Movement of goods detected.",
        },
        {
          step: 2,
          type: "FACT",
          code: "MOVEMENT_TERMINATES",
          message: `Movement terminates in state ${placeOfSupplyState}.`,
        },
        {
          step: 3,
          type: "RULE",
          code: "IGST_ACT_10_1_A",
          message: "Applied Section 10(1)(a).",
        },
        {
          step: 4,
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