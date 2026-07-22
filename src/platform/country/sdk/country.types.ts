export interface CountryOption {
  code: string;
  name: string;
}

export interface LegalEntityType {
  code: string;
  name: string;
}

export interface RegistrationType {
  code: string;
  name: string;
}

export interface AddressField {
  key: string;
  label: string;
  required: boolean;
}

export interface CurrencyInfo {
  code: string;
  symbol: string;
  name: string;
}

export interface FinancialYear {
  startMonth: number;
  startDay: number;
}

export interface PhoneRules {
  countryCode: string;
  minLength: number;
  maxLength: number;
}

export interface PostalRules {
  label: string;
  minLength: number;
  maxLength: number;
  pattern?: string;
}