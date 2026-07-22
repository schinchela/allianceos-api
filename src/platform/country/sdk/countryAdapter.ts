import type {
  AddressField,
  CountryOption,
  CurrencyInfo,
  FinancialYear,
  LegalEntityType,
  PhoneRules,
  PostalRules,
  RegistrationType,
} from "./country.types";

export interface CountryAdapter {
  readonly country: CountryOption;

  getLegalEntityTypes(): LegalEntityType[];

  getRegistrationTypes(): RegistrationType[];

  getAddressSchema(): AddressField[];

  getCurrency(): CurrencyInfo;

  getPhoneRules(): PhoneRules;

  getPostalRules(): PostalRules;

  getDateFormat(): string;

  getFinancialYear(): FinancialYear;
}