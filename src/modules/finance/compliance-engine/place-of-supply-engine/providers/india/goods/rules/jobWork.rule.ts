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

export class JobWorkGoodsRule implements GoodsPlaceOfSupplyRuleProvider {
  readonly ruleCode = "JOB_WORK";
  readonly priority = 830;

  applies(context: PlaceOfSupplyContext): boolean {
    return context.isJobWork;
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
      sectionReference: "IGST Act, Section 10(1)(a) / Job work movement framework",
      explanation:
        "Job work goods movement identified. Place of supply follows the destination/location where goods movement terminates for delivery, subject to job work compliance rules.",
      trace: [
        {
          step: 1,
          type: "FACT",
          code: "JOB_WORK_MOVEMENT",
          message: "Job work movement identified.",
        },
        {
          step: 2,
          type: "RULE",
          code: "JOB_WORK_GOODS_MOVEMENT",
          message:
            "Applied goods movement treatment along with job work compliance context.",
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