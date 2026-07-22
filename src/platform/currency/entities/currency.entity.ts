export type CurrencyStatus =
  | "ACTIVE"
  | "INACTIVE";

export interface CurrencyEntity {
  id: string;

  currencyCode: string;
  currencyName: string;
  currencySymbol: string;

  isoNumericCode: string | null;

  decimalPlaces: number;

  minorUnitName: string | null;

  countryCode: string | null;

  status: CurrencyStatus;

  createdAt: string;
  updatedAt: string;
}

export interface CurrencyRow {
  id: string;

  currency_code: string;
  currency_name: string;
  currency_symbol: string;

  iso_numeric_code: string | null;

  decimal_places: number;

  minor_unit_name: string | null;

  country_code: string | null;

  status: CurrencyStatus;

  created_at: string;
  updated_at: string;
}

export function mapCurrencyRow(
  row: CurrencyRow,
): CurrencyEntity {
  return {
    id: row.id,

    currencyCode: row.currency_code,
    currencyName: row.currency_name,
    currencySymbol: row.currency_symbol,

    isoNumericCode: row.iso_numeric_code,

    decimalPlaces: row.decimal_places,

    minorUnitName: row.minor_unit_name,

    countryCode: row.country_code,

    status: row.status,

    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}