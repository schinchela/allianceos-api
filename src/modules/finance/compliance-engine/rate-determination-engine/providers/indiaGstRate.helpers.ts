import type {
  ComplianceCalculationInput,
} from "../../entities";

export interface IndiaGstRateFacts {
  supplyType: string | null;
  itemType: string | null;
  hsnSacCode: string | null;
  goodsOrServiceDescription: string | null;
  isNilRated: boolean;
  isExempt: boolean;
  isNonGst: boolean;
  isZeroRated: boolean;
  isReverseCharge: boolean;
  isComposition: boolean;
}

export function extractIndiaGstRateFacts(
  input: ComplianceCalculationInput,
): IndiaGstRateFacts {
 const data =
  (input as ComplianceCalculationInput & {
    data?: Record<string, unknown>;
    transaction?: Record<string, unknown>;
  }).data ??
  (input as ComplianceCalculationInput & {
    transaction?: Record<string, unknown>;
  }).transaction ??
  {};

  return {
    supplyType: readString(data, "supplyType"),
    itemType: readString(data, "itemType"),
    hsnSacCode:
      readString(data, "hsnSacCode") ??
      readString(data, "hsn") ??
      readString(data, "sac"),
    goodsOrServiceDescription:
      readString(data, "description") ??
      readString(data, "itemDescription"),
    isNilRated: readBoolean(data, "isNilRated"),
    isExempt: readBoolean(data, "isExempt"),
    isNonGst: readBoolean(data, "isNonGst"),
    isZeroRated: readBoolean(data, "isZeroRated"),
    isReverseCharge: readBoolean(data, "isReverseCharge"),
    isComposition: readBoolean(data, "isComposition"),
  };
}

function readString(
  data: Record<string, unknown>,
  key: string,
): string | null {
  const value = data[key];

  return typeof value === "string" && value.trim()
    ? value.trim()
    : null;
}

function readBoolean(
  data: Record<string, unknown>,
  key: string,
): boolean {
  return data[key] === true;
}