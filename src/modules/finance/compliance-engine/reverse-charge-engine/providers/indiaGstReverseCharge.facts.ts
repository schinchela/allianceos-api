import type {
  ReverseChargeInput,
} from "../entities";

export interface IndiaGstReverseChargeFacts {
  supplyType: string | null;
  itemType: string | null;
  description: string | null;

  sac: string | null;
  hsn: string | null;

  supplierType: string | null;
  recipientType: string | null;

  supplierCountryCode: string | null;
  recipientCountryCode: string | null;

  supplierRegistrationStatus: string | null;
  recipientRegistrationStatus: string | null;

  importOfServices: boolean;
  importOfGoods: boolean;

  manualReverseCharge: boolean;
}

export function extractIndiaGstReverseChargeFacts(
  input: ReverseChargeInput,
): IndiaGstReverseChargeFacts {
  const transaction =
    (input as ReverseChargeInput & {
      transaction?: Record<string, unknown>;
    }).transaction ?? {};

  return {
    supplyType: readString(transaction, "supplyType"),
    itemType: readString(transaction, "itemType"),
    description: readString(transaction, "description"),

    sac: readString(transaction, "sac"),
    hsn:
      readString(transaction, "hsn") ??
      readString(transaction, "hsnSacCode"),

    supplierType: readString(transaction, "supplierType"),
    recipientType: readString(transaction, "recipientType"),

    supplierCountryCode:
      readString(transaction, "supplierCountryCode"),
    recipientCountryCode:
      readString(transaction, "recipientCountryCode"),

    supplierRegistrationStatus:
      readString(transaction, "supplierRegistrationStatus"),
    recipientRegistrationStatus:
      readString(transaction, "recipientRegistrationStatus"),

    importOfServices:
      readBoolean(transaction, "importOfServices"),

    importOfGoods:
      readBoolean(transaction, "importOfGoods"),

    manualReverseCharge:
      readBoolean(transaction, "reverseCharge"),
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