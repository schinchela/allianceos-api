import type { ComplianceDecision } from "../../entities";
import type { PlaceOfSupplyContext, PlaceOfSupplyResult } from "../entities";

export function toPlaceOfSupplyDecision(
  context: PlaceOfSupplyContext,
  result: PlaceOfSupplyResult,
): ComplianceDecision<PlaceOfSupplyResult> {
  return {
    decision: result,
    legalBasis: {
      countryCode: result.placeOfSupplyCountry,
      lawCode: context.lawCode,
      lawVersion: context.lawVersion,
      sectionReference: result.sectionReference ?? null,
      ruleReference: result.ruleCode,
      notificationReference: result.notificationReference ?? null,
      circularReference: null,
      caseLawReference: null,
    },
    confidence: result.ruleCode.includes("UNDETERMINED") ? 50 : 95,
    explanation: result.explanation,
    trace: result.trace.map((message, index) => ({
      step: index + 1,
      type: message.includes("[WARNING]")
        ? "WARNING"
        : message.includes("[RULE]")
        ? "RULE"
        : message.includes("[DECISION]")
        ? "DECISION"
        : "FACT",
      code: result.ruleCode,
      message,
    })),
    warnings: result.ruleCode.includes("UNDETERMINED")
      ? ["Manual review recommended."]
      : [],
    metadata: {
      supplyType: context.supplyType,
      supplyNature: context.supplyNature,
    },
  };
}