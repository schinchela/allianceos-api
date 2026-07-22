import type {
  PlaceOfSupplyContext,
  PlaceOfSupplyResult,
  TaxType,
} from "../../../../entities";

import type {
  DecisionTraceStep,
  ServicesRuleDecision,
} from "./types";

export function isSameState(
  supplierState?: string | null,
  placeOfSupplyState?: string | null,
): boolean {
  return (
    !!supplierState &&
    !!placeOfSupplyState &&
    supplierState === placeOfSupplyState
  );
}

export function determineIntraState(
  supplierState?: string | null,
  placeOfSupplyState?: string | null,
  supplierCountry?: string | null,
  placeOfSupplyCountry?: string | null,
): boolean {
  return (
    supplierCountry === "IN" &&
    placeOfSupplyCountry === "IN" &&
    isSameState(supplierState, placeOfSupplyState)
  );
}

export function determineInterState(
  intraState: boolean,
): boolean {
  return !intraState;
}

export function taxTypesForIndia(
  supplierState?: string | null,
  placeOfSupplyState?: string | null,
): TaxType[] {
  return isSameState(supplierState, placeOfSupplyState)
    ? ["CGST", "SGST"]
    : ["IGST"];
}

export function determineDomesticTaxTypes(
  interState: boolean,
): TaxType[] {
  return interState
    ? ["IGST"]
    : ["CGST", "SGST"];
}

export function getSupplierState(
  context: PlaceOfSupplyContext,
): string | null {
  return (
    context.supplier.stateCode ??
    context.supplierAddress.stateCode ??
    null
  );
}

export function getMetadata(
  context: PlaceOfSupplyContext,
): Record<string, unknown> {
  return (
    (context as PlaceOfSupplyContext & {
      metadata?: Record<string, unknown>;
    }).metadata ?? {}
  );
}

export function getMetadataString(
  context: PlaceOfSupplyContext,
  key: string,
): string | null {
  const value = getMetadata(context)[key];

  return typeof value === "string" && value.trim()
    ? value
    : null;
}

export function getMetadataBoolean(
  context: PlaceOfSupplyContext,
  key: string,
): boolean {
  return getMetadata(context)[key] === true;
}

export function toResult(
  decision: ServicesRuleDecision,
): PlaceOfSupplyResult {
  return {
    placeOfSupplyState: decision.placeOfSupplyState ?? null,
    placeOfSupplyCountry: decision.placeOfSupplyCountry,
    intraState: decision.intraState,
    interState: decision.interState,
    taxTypes: decision.taxTypes,
    reverseCharge: decision.reverseCharge ?? false,
    zeroRated: decision.zeroRated ?? false,
    exportSupply: decision.exportSupply ?? false,
    importSupply: decision.importSupply ?? false,
    sezSupply: decision.sezSupply ?? false,
    ruleCode: decision.ruleCode,
    sectionReference: decision.sectionReference,
    notificationReference:
      decision.notificationReference ?? null,
    explanation: decision.explanation,
    trace: decision.trace.map(
      (step: DecisionTraceStep) =>
        `${step.step}. [${step.type}] ${step.code}: ${step.message}`,
    ),
  };
}