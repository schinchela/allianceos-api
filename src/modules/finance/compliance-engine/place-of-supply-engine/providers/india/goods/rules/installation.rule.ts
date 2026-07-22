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

export class InstallationRule implements GoodsPlaceOfSupplyRuleProvider {
  readonly ruleCode = "INSTALLATION";
  readonly priority = 850;

  applies(context: PlaceOfSupplyContext): boolean {
  return context.isInstallationOrAssembly;
}

  execute(context: PlaceOfSupplyContext): GoodsRuleDecision {
    const placeOfSupplyState =
  context.installationLocation?.stateCode ??
  context.recipientAddress.stateCode ??
  context.recipient.stateCode ??
  null;

    const placeOfSupplyCountry =
  context.installationLocation?.countryCode ??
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
      sectionReference: "IGST Act, Section 10(1)(d)",
      explanation:
        "Goods are assembled or installed at site. Place of supply is the place of installation or assembly.",
      trace: [
        {
          step: 1,
          type: "FACT",
          code: "INSTALLATION_OR_ASSEMBLY",
          message: "Goods require installation or assembly at site.",
        },
        {
          step: 2,
          type: "RULE",
          code: "IGST_ACT_10_1_D",
          message:
            "Applied Section 10(1)(d): place of supply is the place of installation or assembly.",
        },
        {
          step: 3,
          type: "DECISION",
          code: intraState ? "INTRA_STATE_SUPPLY" : "INTER_STATE_SUPPLY",
          message: intraState
            ? "Supplier state and place of installation are the same. CGST and SGST apply."
            : "Supplier state and place of installation differ. IGST applies.",
        },
      ],
    };
  }
}