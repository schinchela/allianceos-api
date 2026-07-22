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

export class BillToShipToRule implements GoodsPlaceOfSupplyRuleProvider {
  readonly ruleCode = "BILL_TO_SHIP_TO";
  readonly priority = 900;

  applies(context: PlaceOfSupplyContext): boolean {
    return !!context.isBillToShipTo && !!context.billTo && !!context.shipTo;
  }

  execute(context: PlaceOfSupplyContext): GoodsRuleDecision {
    const placeOfSupplyState = context.billTo!.stateCode ?? null;
    const supplierState = getSupplierState(context);
    const intraState = isSameState(supplierState, placeOfSupplyState);

    return {
      matched: true,
      ruleCode: this.ruleCode,
      placeOfSupplyState,
      placeOfSupplyCountry: context.billTo!.countryCode,
      intraState,
      interState: !intraState,
      taxTypes: taxTypesForIndia(supplierState, placeOfSupplyState),
      sectionReference: "IGST Act, Section 10(1)(b)",
      explanation:
        "Bill-to / ship-to transaction detected. Place of supply is the principal place of business of the third person on whose direction goods are delivered.",
      trace: [
        {
          step: 1,
          type: "FACT",
          code: "BILL_TO_SHIP_TO_PRESENT",
          message: "Bill-to / ship-to structure identified.",
        },
        {
          step: 2,
          type: "RULE",
          code: "IGST_ACT_10_1_B",
          message: "Applied Section 10(1)(b).",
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