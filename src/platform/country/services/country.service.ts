import type {
  AddressField,
  CountryOption,
  CurrencyInfo,
  FinancialYear,
  LegalEntityType,
  PhoneRules,
  PostalRules,
  RegistrationType,
} from "../sdk/country.types";

import type { CountryAdapter } from "../sdk/countryAdapter";

import { countryRegistry } from "../registry/countryRegistry";

export class CountryService {
  getCountry(countryCode: string): CountryAdapter {
    return countryRegistry.get(countryCode);
  }

  listCountries(): CountryOption[] {
    return countryRegistry.list().map((adapter) => adapter.country);
  }

  getLegalEntityTypes(countryCode: string): LegalEntityType[] {
    return this.getCountry(countryCode).getLegalEntityTypes();
  }

  getRegistrationTypes(countryCode: string): RegistrationType[] {
    return this.getCountry(countryCode).getRegistrationTypes();
  }

  getAddressSchema(countryCode: string): AddressField[] {
    return this.getCountry(countryCode).getAddressSchema();
  }

  getCurrency(countryCode: string): CurrencyInfo {
    return this.getCountry(countryCode).getCurrency();
  }

  getPhoneRules(countryCode: string): PhoneRules {
    return this.getCountry(countryCode).getPhoneRules();
  }

  getPostalRules(countryCode: string): PostalRules {
    return this.getCountry(countryCode).getPostalRules();
  }

  getDateFormat(countryCode: string): string {
    return this.getCountry(countryCode).getDateFormat();
  }

  getFinancialYear(countryCode: string): FinancialYear {
    return this.getCountry(countryCode).getFinancialYear();
  }
}

export const countryService = new CountryService();