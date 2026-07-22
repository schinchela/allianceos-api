import type {
  AddressField,
  CurrencyInfo,
  FinancialYear,
  LegalEntityType,
  PhoneRules,
  PostalRules,
  RegistrationType,
} from "../../sdk/country.types";

export const indiaLegalEntityTypes: LegalEntityType[] = [
  { code: "INDIVIDUAL", name: "Individual" },
  { code: "PROPRIETORSHIP", name: "Proprietorship" },
  { code: "PARTNERSHIP", name: "Partnership" },
  { code: "LLP", name: "Limited Liability Partnership" },
  { code: "PRIVATE_LIMITED", name: "Private Limited Company" },
  { code: "PUBLIC_LIMITED", name: "Public Limited Company" },
  { code: "OPC", name: "One Person Company" },
  { code: "TRUST", name: "Trust" },
  { code: "SOCIETY", name: "Society" },
  { code: "HUF", name: "Hindu Undivided Family" },
  { code: "GOVERNMENT", name: "Government" },
  { code: "OTHER", name: "Other" },
];

export const indiaRegistrationTypes: RegistrationType[] = [
  { code: "GSTIN", name: "GST Identification Number" },
  { code: "PAN", name: "Permanent Account Number" },
  { code: "TAN", name: "Tax Deduction Account Number" },
  { code: "CIN", name: "Corporate Identity Number" },
  { code: "IEC", name: "Import Export Code" },
];

export const indiaAddressSchema: AddressField[] = [
  { key: "countryCode", label: "Country", required: true },
  { key: "state", label: "State", required: true },
  { key: "district", label: "District", required: false },
  { key: "city", label: "City", required: true },
  { key: "postalCode", label: "PIN Code", required: true },
];

export const indiaCurrency: CurrencyInfo = {
  code: "INR",
  symbol: "₹",
  name: "Indian Rupee",
};

export const indiaPhoneRules: PhoneRules = {
  countryCode: "+91",
  minLength: 10,
  maxLength: 10,
};

export const indiaPostalRules: PostalRules = {
  label: "PIN Code",
  minLength: 6,
  maxLength: 6,
  pattern: "^[1-9][0-9]{5}$",
};

export const indiaFinancialYear: FinancialYear = {
  startMonth: 4,
  startDay: 1,
};

export const indiaDateFormat = "DD/MM/YYYY";