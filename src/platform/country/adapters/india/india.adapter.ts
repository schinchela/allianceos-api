import type { CountryAdapter } from "../../sdk/countryAdapter";

import {
  indiaAddressSchema,
  indiaCurrency,
  indiaDateFormat,
  indiaFinancialYear,
  indiaLegalEntityTypes,
  indiaPhoneRules,
  indiaPostalRules,
  indiaRegistrationTypes,
} from "./india.constants";

export const indiaAdapter: CountryAdapter = {
  country: {
    code: "IN",
    name: "India",
  },

  getLegalEntityTypes() {
    return indiaLegalEntityTypes;
  },

  getRegistrationTypes() {
    return indiaRegistrationTypes;
  },

  getAddressSchema() {
    return indiaAddressSchema;
  },

  getCurrency() {
    return indiaCurrency;
  },

  getPhoneRules() {
    return indiaPhoneRules;
  },

  getPostalRules() {
    return indiaPostalRules;
  },

  getDateFormat() {
    return indiaDateFormat;
  },

  getFinancialYear() {
    return indiaFinancialYear;
  },
};