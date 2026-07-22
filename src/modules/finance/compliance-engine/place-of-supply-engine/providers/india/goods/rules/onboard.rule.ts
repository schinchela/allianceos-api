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

export class OnboardConveyanceRule implements GoodsPlaceOfSupplyRuleProvider {
  readonly ruleCode = "ONBOARD_CONVEYANCE";
  readonly priority = 840;

  applies(context: PlaceOfSupplyContext): boolean {
  return context.isOnboardConveyance;
}

  execute(context: PlaceOfSupplyContext): GoodsRuleDecision {
    const placeOfSupplyState =
  context.onboardLocation?.stateCode ??
  context.supplierAddress.stateCode ??
  context.supplier.stateCode ??
  null;

const placeOfSupplyCountry =
  context.onboardLocation?.countryCode ??
  context.supplierAddress.countryCode ??
  context.supplier.countryCode;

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
      sectionReference: "IGST Act, Section 10(1)(e)",
      explanation:
        "Goods are supplied on board a conveyance. Place of supply is the location where goods are taken on board.",
      trace: [
        {
          step: 1,
          type: "FACT",
          code: "ONBOARD_CONVEYANCE",
          message:
            "Goods are supplied on board a conveyance such as vessel, aircraft, train, or motor vehicle.",
        },
        {
          step: 2,
          type: "RULE",
          code: "IGST_ACT_10_1_E",
          message:
            "Applied Section 10(1)(e): place of supply is the location where goods are taken on board.",
        },
        {
          step: 3,
          type: "DECISION",
          code: intraState ? "INTRA_STATE_SUPPLY" : "INTER_STATE_SUPPLY",
          message: intraState
            ? "Supplier state and onboard location are the same. CGST and SGST apply."
            : "Supplier state and onboard location differ. IGST applies.",
        },
      ],
    };
  }
}