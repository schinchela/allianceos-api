import type { PlaceOfSupplyContext } from "../../../../entities";
import {
  determineDomesticTaxTypes,
  determineInterState,
  determineIntraState,
} from "../shared/helpers";
import type {
  DecisionTraceStep,
  ServicesPlaceOfSupplyRuleProvider,
  ServicesRuleDecision,
} from "../shared/types";

export class GeneralDomesticRule
  implements ServicesPlaceOfSupplyRuleProvider
{
  readonly ruleCode = "GENERAL_DOMESTIC" as const;

  readonly priority = 100;

  applies(context: PlaceOfSupplyContext): boolean {
    return (
      context.supplyType === "SERVICES" &&
      !context.isImport &&
      !context.isExport &&
      !context.isOidar
    );
  }

  execute(context: PlaceOfSupplyContext): ServicesRuleDecision {
    const recipientRegistered =
      context.recipient.registrationStatus === "REGISTERED" ||
      context.recipient.registrationStatus === "SEZ";

    const placeOfSupplyState = recipientRegistered
      ? context.recipient.stateCode ??
        context.recipientAddress.stateCode ??
        null
      : context.recipientAddress.stateCode ??
        context.recipient.stateCode ??
        null;

    const placeOfSupplyCountry =
      context.recipientAddress.countryCode ??
      context.recipient.countryCode;

    const intraState = determineIntraState(
      context.supplier.stateCode,
      placeOfSupplyState,
      context.supplier.countryCode,
      placeOfSupplyCountry,
    );

    const interState = determineInterState(intraState);

    const trace: DecisionTraceStep[] = [
      {
        step: 1,
        type: "FACT",
        code: "GENERAL_DOMESTIC",
        message: "Domestic service supply identified.",
      },
      {
        step: 2,
        type: "RULE",
        code: "SECTION_12_2",
        message:
          "Applied IGST Act Section 12(2) General Rule.",
      },
    ];

    return {
      matched: true,
      ruleCode: this.ruleCode,
      placeOfSupplyState,
      placeOfSupplyCountry,
      intraState,
      interState,
      taxTypes: determineDomesticTaxTypes(interState),
      explanation:
        recipientRegistered
          ? "For registered recipients, place of supply is the recipient's location."
          : "For unregistered recipients, place of supply is the recipient's address on record.",
      trace,
      sectionReference: "IGST Act, Section 12(2)",
      reverseCharge: false,
      zeroRated: false,
      exportSupply: false,
      importSupply: false,
      sezSupply: false,
    };
  }
}