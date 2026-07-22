/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * indiaNonResidentTdsWithholdingCodes.ts
 *
 * Package:
 * DTX-026
 */

import type {
  IndiaDirectTaxWithholdingCode,
} from "./indiaDirectTaxWithholdingCodes";

export const indiaNonResidentTdsWithholdingCodes: IndiaDirectTaxWithholdingCode[] = [
{
  serialNumber: 41,

  withholdingCode:
    "INDIA_DTX_WHT_SPORTS_ASSOCIATION_INCOME",

  paymentNatureCode:
    "SPORTS_ASSOCIATION_INCOME",

  taxMechanism: "WITHHOLDING",

  challanCode: "1039",

  sectionReference: "394",

  subSectionReference: "394(1)",

  legacySectionReference: "194E",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Income payable to a non-resident sports association or institution in relation to any game or sport played in India",

  category: "NON_RESIDENT",

  residency: "NON_RESIDENT",

  payerTypes: ["ANY_PERSON"],

  payeeTypes: ["SPORTS_ASSOCIATION"],

  threshold: {
    strategy: "NONE",
    thresholdAmount: 0,
    aggregateAmount: null,
    currencyCode: "INR",
    description: "No threshold",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 20,
    description: "20%",
  },

  returnForm: "27Q",

  statementType: "TDS",

  lowerCertificateAllowed: true,

  nilCertificateAllowed: false,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: true,

  cessApplicable: true,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "Income payable to a non-resident sports association or institution.",

  metadata: {
    payerOrDeductor: "Any person",
    chapter: "Non-Resident TDS",
  },
},
{
  serialNumber: 42,

  withholdingCode:
    "INDIA_DTX_WHT_SPORTSPERSON_INCOME",

  paymentNatureCode:
    "SPORTSPERSON_INCOME",

  taxMechanism: "WITHHOLDING",

  challanCode: "1040",

  sectionReference: "394",

  subSectionReference: "394(1)",

  legacySectionReference: "194E",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Income payable to a non-resident sportsperson in relation to participation in any game or sport in India",

  category: "NON_RESIDENT",

  residency: "NON_RESIDENT",

  payerTypes: ["ANY_PERSON"],

  payeeTypes: ["SPORTSPERSON"],

  threshold: {
    strategy: "NONE",
    thresholdAmount: 0,
    aggregateAmount: null,
    currencyCode: "INR",
    description: "No threshold",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 20,
    description: "20%",
  },

  returnForm: "27Q",

  statementType: "TDS",

  lowerCertificateAllowed: true,

  nilCertificateAllowed: false,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: true,

  cessApplicable: true,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "Income payable to a non-resident sportsperson.",

  metadata: {
    payerOrDeductor: "Any person",
    chapter: "Non-Resident TDS",
  },
},
{
  serialNumber: 43,

  withholdingCode:
    "INDIA_DTX_WHT_LONG_TERM_INFRASTRUCTURE_BOND_INTEREST_194LC",

  paymentNatureCode:
    "LONG_TERM_INFRASTRUCTURE_BOND_INTEREST",

  taxMechanism: "WITHHOLDING",

  challanCode: "1040",

  sectionReference: "393",

  subSectionReference: "393(2)",

  legacySectionReference: "194LC",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Interest payable to a non-resident in respect of monies borrowed in foreign currency under specified loan agreement or long-term infrastructure bond",

  category: "INFRASTRUCTURE_BOND",

  residency: "NON_RESIDENT",

  payerTypes: ["INDIAN_COMPANY", "BUSINESS_TRUST"],

  payeeTypes: ["NON_RESIDENT"],

  threshold: {
    strategy: "NONE",
    thresholdAmount: 0,
    aggregateAmount: null,
    currencyCode: "INR",
    description: "No threshold",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 5,
    description: "5%",
  },

  returnForm: "27Q",

  statementType: "TDS",

  lowerCertificateAllowed: true,

  nilCertificateAllowed: false,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: true,

  cessApplicable: true,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "Interest on specified foreign currency borrowing / long-term infrastructure bond.",

  metadata: {
    payerOrDeductor: "Indian company / business trust",
    chapter: "Non-Resident TDS",
  },
},
{
  serialNumber: 44,

  withholdingCode:
    "INDIA_DTX_WHT_RUPEE_DENOMINATED_BOND_INTEREST_194LD",

  paymentNatureCode:
    "RUPEE_DENOMINATED_BOND_INTEREST",

  taxMechanism: "WITHHOLDING",

  challanCode: "1041",

  sectionReference: "393",

  subSectionReference: "393(2)",

  legacySectionReference: "194LD",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Interest payable to a non-resident in respect of rupee denominated bonds",

  category: "INFRASTRUCTURE_BOND",

  residency: "NON_RESIDENT",

  payerTypes: ["INDIAN_COMPANY", "BUSINESS_TRUST"],

  payeeTypes: ["NON_RESIDENT"],

  threshold: {
    strategy: "NONE",
    thresholdAmount: 0,
    aggregateAmount: null,
    currencyCode: "INR",
    description: "No threshold",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 5,
    description: "5%",
  },

  returnForm: "27Q",

  statementType: "TDS",

  lowerCertificateAllowed: true,

  nilCertificateAllowed: false,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: true,

  cessApplicable: true,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "Interest on rupee denominated bond payable to non-resident.",

  metadata: {
    payerOrDeductor: "Indian company / business trust",
    chapter: "Non-Resident TDS",
  },
},
{
  serialNumber: 45,
  withholdingCode:
    "INDIA_DTX_WHT_IFSC_LISTED_LONG_TERM_BOND_INTEREST_194LC_PRE_2023",
  paymentNatureCode:
    "IFSC_LISTED_LONG_TERM_BOND_INTEREST_PRE_2023",
  taxMechanism: "WITHHOLDING",
  challanCode: "1042",
  sectionReference: "393",
  subSectionReference: "393(2)",
  legacySectionReference: "194LC",
  financeAct: "Income-tax Act, 2025",
  legislativeDefinition:
    "Interest payable on specified long-term bond or rupee denominated bond listed only on a recognised stock exchange in an IFSC, issued on or after 1 April 2020 but before 1 July 2023",
  category: "INFRASTRUCTURE_BOND",
  residency: "NON_RESIDENT",
  payerTypes: ["INDIAN_COMPANY"],
  payeeTypes: ["NON_RESIDENT"],
  threshold: {
    strategy: "NONE",
    thresholdAmount: 0,
    aggregateAmount: null,
    currencyCode: "INR",
    description: "No threshold",
  },
  rate: {
    strategy: "FIXED",
    ratePercent: 4,
    description: "4%",
  },
  returnForm: "27Q",
  statementType: "TDS",
  lowerCertificateAllowed: true,
  nilCertificateAllowed: false,
  panMandatory: true,
  tanMandatory: true,
  surchargeApplicable: true,
  cessApplicable: true,
  effectiveFrom: "2025-04-01",
  effectiveTo: null,
  notes:
    "IFSC listed long-term bond or rupee denominated bond interest - pre 1 July 2023 issue window.",
  metadata: {
    payerOrDeductor: "Indian company",
    chapter: "Non-Resident TDS",
  },
},
{
  serialNumber: 46,
  withholdingCode:
    "INDIA_DTX_WHT_IFSC_LISTED_LONG_TERM_BOND_INTEREST_194LC_POST_2023",
  paymentNatureCode:
    "IFSC_LISTED_LONG_TERM_BOND_INTEREST_POST_2023",
  taxMechanism: "WITHHOLDING",
  challanCode: "1043",
  sectionReference: "393",
  subSectionReference: "393(2)",
  legacySectionReference: "194LC",
  financeAct: "Income-tax Act, 2025",
  legislativeDefinition:
    "Interest payable on specified long-term bond or rupee denominated bond listed only on a recognised stock exchange in an IFSC, issued on or after 1 July 2023",
  category: "INFRASTRUCTURE_BOND",
  residency: "NON_RESIDENT",
  payerTypes: ["INDIAN_COMPANY"],
  payeeTypes: ["NON_RESIDENT"],
  threshold: {
    strategy: "NONE",
    thresholdAmount: 0,
    aggregateAmount: null,
    currencyCode: "INR",
    description: "No threshold",
  },
  rate: {
    strategy: "FIXED",
    ratePercent: 9,
    description: "9%",
  },
  returnForm: "27Q",
  statementType: "TDS",
  lowerCertificateAllowed: true,
  nilCertificateAllowed: false,
  panMandatory: true,
  tanMandatory: true,
  surchargeApplicable: true,
  cessApplicable: true,
  effectiveFrom: "2025-04-01",
  effectiveTo: null,
  notes:
    "IFSC listed long-term bond or rupee denominated bond interest - post 1 July 2023 issue window.",
  metadata: {
    payerOrDeductor: "Indian company",
    chapter: "Non-Resident TDS",
  },
},
{
  serialNumber: 47,

  withholdingCode:
    "INDIA_DTX_WHT_INFRASTRUCTURE_DEBT_FUND_INTEREST",

  paymentNatureCode:
    "INFRASTRUCTURE_DEBT_FUND_INTEREST",

  taxMechanism: "WITHHOLDING",

  challanCode: "1044",

  sectionReference: "393",

  subSectionReference: "393(2)",

  legacySectionReference: "194LB",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Income by way of interest from Infrastructure Debt Fund payable to a non-resident",

  category: "INFRASTRUCTURE_BOND",

  residency: "NON_RESIDENT",

  payerTypes: ["INFRASTRUCTURE_DEBT_FUND"],

  payeeTypes: ["NON_RESIDENT"],

  threshold: {
    strategy: "NONE",
    thresholdAmount: 0,
    aggregateAmount: null,
    currencyCode: "INR",
    description: "No threshold",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 5,
    description: "5%",
  },

  returnForm: "27Q",

  statementType: "TDS",

  lowerCertificateAllowed: true,

  nilCertificateAllowed: false,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: true,

  cessApplicable: true,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "Interest from infrastructure debt fund payable to non-resident.",

  metadata: {
    payerOrDeductor: "Infrastructure Debt Fund",
    chapter: "Non-Resident TDS",
  },
},
{
  serialNumber: 48,

  withholdingCode:
    "INDIA_DTX_WHT_BUSINESS_TRUST_INTEREST_NON_RESIDENT",

  paymentNatureCode:
    "BUSINESS_TRUST_INTEREST_NON_RESIDENT",

  taxMechanism: "WITHHOLDING",

  challanCode: "1045",

  sectionReference: "393",

  subSectionReference: "393(2)",

  legacySectionReference: "194LBA(a)",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Distributed income from business trust to non-resident unit holder, being interest income",

  category: "BUSINESS_TRUST",

  residency: "NON_RESIDENT",

  payerTypes: ["BUSINESS_TRUST"],

  payeeTypes: ["NON_RESIDENT_UNIT_HOLDER"],

  threshold: {
    strategy: "NONE",
    thresholdAmount: 0,
    aggregateAmount: null,
    currencyCode: "INR",
    description: "No threshold",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 5,
    description: "5%",
  },

  returnForm: "27Q",

  statementType: "TDS",

  lowerCertificateAllowed: true,

  nilCertificateAllowed: false,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: true,

  cessApplicable: true,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "Business trust interest distribution to non-resident unit holder.",

  metadata: {
    payerOrDeductor: "Business Trust",
    chapter: "Non-Resident TDS",
  },
},
{
  serialNumber: 49,

  withholdingCode:
    "INDIA_DTX_WHT_BUSINESS_TRUST_DIVIDEND_NON_RESIDENT",

  paymentNatureCode:
    "BUSINESS_TRUST_DIVIDEND_NON_RESIDENT",

  taxMechanism: "WITHHOLDING",

  challanCode: "1046",

  sectionReference: "393",

  subSectionReference: "393(2)",

  legacySectionReference: "194LBA(b)",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Distributed income from a Business Trust to a non-resident unit holder being dividend income",

  category: "BUSINESS_TRUST",

  residency: "NON_RESIDENT",

  payerTypes: ["BUSINESS_TRUST"],

  payeeTypes: ["NON_RESIDENT_UNIT_HOLDER"],

  threshold: {
    strategy: "NONE",
    thresholdAmount: 0,
    aggregateAmount: null,
    currencyCode: "INR",
    description: "No threshold",
  },

  rate: {
    strategy: "TREATY",
    ratePercent: null,
    description:
      "Rate as per the Income-tax Act or applicable DTAA",
  },

  returnForm: "27Q",

  statementType: "TDS",

  lowerCertificateAllowed: true,

  nilCertificateAllowed: true,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: true,

  cessApplicable: true,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "Business Trust dividend distribution to non-resident unit holder.",

  metadata: {
    payerOrDeductor: "Business Trust",
    chapter: "Non-Resident TDS",
    rateDetermination: "LEGISLATION_OR_DTAA",
  },
},
{
  serialNumber: 50,

  withholdingCode:
    "INDIA_DTX_WHT_BUSINESS_TRUST_REIT_RENT_NON_RESIDENT",

  paymentNatureCode:
    "BUSINESS_TRUST_REIT_RENT_NON_RESIDENT",

  taxMechanism: "WITHHOLDING",

  challanCode: "1047",

  sectionReference: "393",

  subSectionReference: "393(2)",

  legacySectionReference: "194LBA(c)",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Distributed income from a REIT Business Trust to a non-resident unit holder being rental income",

  category: "BUSINESS_TRUST",

  residency: "NON_RESIDENT",

  payerTypes: ["BUSINESS_TRUST_REIT"],

  payeeTypes: ["NON_RESIDENT_UNIT_HOLDER"],

  threshold: {
    strategy: "NONE",
    thresholdAmount: 0,
    aggregateAmount: null,
    currencyCode: "INR",
    description: "No threshold",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 30,
    description: "30%",
  },

  returnForm: "27Q",

  statementType: "TDS",

  lowerCertificateAllowed: true,

  nilCertificateAllowed: false,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: true,

  cessApplicable: true,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "REIT rental distribution by a Business Trust to a non-resident unit holder.",

  metadata: {
    payerOrDeductor: "Business Trust (REIT)",
    chapter: "Non-Resident TDS",
  },
},
{
  serialNumber: 51,

  withholdingCode:
    "INDIA_DTX_WHT_INVESTMENT_FUND_INCOME_NON_RESIDENT",

  paymentNatureCode:
    "INVESTMENT_FUND_INCOME_NON_RESIDENT",

  taxMechanism: "WITHHOLDING",

  challanCode: "1048",

  sectionReference: "394",

  subSectionReference: "394(2)",

  legacySectionReference: "194LBB",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Income distributed by an Investment Fund to a non-resident unit holder",

  category: "INVESTMENT_FUND",

  residency: "NON_RESIDENT",

  payerTypes: ["INVESTMENT_FUND"],

  payeeTypes: ["NON_RESIDENT_UNIT_HOLDER"],

  threshold: {
    strategy: "NONE",
    thresholdAmount: 0,
    aggregateAmount: null,
    currencyCode: "INR",
    description: "No threshold",
  },

  rate: {
    strategy: "TREATY",
    ratePercent: null,
    description:
      "Rate under the Income-tax Act or applicable DTAA",
  },

  returnForm: "27Q",

  statementType: "TDS",

  lowerCertificateAllowed: true,

  nilCertificateAllowed: true,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: true,

  cessApplicable: true,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "Investment Fund income distributed to a non-resident unit holder.",

  metadata: {
    payerOrDeductor: "Investment Fund",
    chapter: "Non-Resident TDS",
    rateDetermination: "LEGISLATION_OR_DTAA",
  },
},
{
  serialNumber: 52,

  withholdingCode:
    "INDIA_DTX_WHT_SECURITISATION_TRUST_INCOME_NON_RESIDENT",

  paymentNatureCode:
    "SECURITISATION_TRUST_INCOME_NON_RESIDENT",

  taxMechanism: "WITHHOLDING",

  challanCode: "1049",

  sectionReference: "394",

  subSectionReference: "394(2)",

  legacySectionReference: "194LBC",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Income distributed by a Securitisation Trust to a non-resident investor",

  category: "INVESTMENT_FUND",

  residency: "NON_RESIDENT",

  payerTypes: ["SECURITISATION_TRUST"],

  payeeTypes: ["NON_RESIDENT_INVESTOR"],

  threshold: {
    strategy: "NONE",
    thresholdAmount: 0,
    aggregateAmount: null,
    currencyCode: "INR",
    description: "No threshold",
  },

  rate: {
    strategy: "TREATY",
    ratePercent: null,
    description:
      "Rate under the Income-tax Act or applicable DTAA",
  },

  returnForm: "27Q",

  statementType: "TDS",

  lowerCertificateAllowed: true,

  nilCertificateAllowed: true,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: true,

  cessApplicable: true,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "Securitisation Trust income distributed to a non-resident investor.",

  metadata: {
    payerOrDeductor: "Securitisation Trust",
    chapter: "Non-Resident TDS",
    rateDetermination: "LEGISLATION_OR_DTAA",
  },
},
{
  serialNumber: 53,

  withholdingCode:
    "INDIA_DTX_WHT_MUTUAL_FUND_UNITS_INCOME_NON_RESIDENT",

  paymentNatureCode:
    "MUTUAL_FUND_UNITS_INCOME_NON_RESIDENT",

  taxMechanism: "WITHHOLDING",

  challanCode: "1050",

  sectionReference: "393",

  subSectionReference: "393(2)",

  legacySectionReference: "196A",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Income in respect of units of specified mutual fund or from specified company payable to a non-resident",

  category: "INVESTMENT_FUND",

  residency: "NON_RESIDENT",

  payerTypes: [
    "MUTUAL_FUND",
    "SPECIFIED_COMPANY",
  ],

  payeeTypes: ["NON_RESIDENT"],

  threshold: {
    strategy: "NONE",
    thresholdAmount: 0,
    aggregateAmount: null,
    currencyCode: "INR",
    description: "No threshold",
  },

  rate: {
    strategy: "TREATY",
    ratePercent: null,
    description:
      "20% or rate provided in the applicable agreement, whichever is lower",
  },

  returnForm: "27Q",

  statementType: "TDS",

  lowerCertificateAllowed: true,

  nilCertificateAllowed: true,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: true,

  cessApplicable: true,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "Non-resident income from mutual fund units or specified company. Treaty/agreement rate comparison applies.",

  metadata: {
    payerOrDeductor:
      "Mutual fund / specified company",
    chapter: "Non-Resident TDS",
    baseRatePercent: 20,
    rateDetermination:
      "LOWER_OF_ACT_OR_AGREEMENT",
  },
},
{
  serialNumber: 54,

  withholdingCode:
    "INDIA_DTX_WHT_UNITS_REFERRED_SECTION_208_INCOME",

  paymentNatureCode:
    "SECTION_208_UNITS_INCOME",

  taxMechanism: "WITHHOLDING",

  challanCode: "1051",

  sectionReference: "393",

  subSectionReference: "393(2)",

  legacySectionReference: "196B",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Income in respect of units referred to in section 208 payable to a non-resident",

  category: "INVESTMENT_FUND",

  residency: "NON_RESIDENT",

  payerTypes: ["ANY_PERSON"],

  payeeTypes: ["NON_RESIDENT"],

  threshold: {
    strategy: "NONE",
    thresholdAmount: 0,
    aggregateAmount: null,
    currencyCode: "INR",
    description: "No threshold",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 10,
    description: "10%",
  },

  returnForm: "27Q",

  statementType: "TDS",

  lowerCertificateAllowed: true,

  nilCertificateAllowed: false,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: true,

  cessApplicable: true,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "Income in respect of units referred to in section 208.",

  metadata: {
    payerOrDeductor: "Any person",
    chapter: "Non-Resident TDS",
  },
},
{
  serialNumber: 55,

  withholdingCode:
    "INDIA_DTX_WHT_SECTION_208_UNITS_LONG_TERM_CAPITAL_GAIN",

  paymentNatureCode:
    "SECTION_208_UNITS_LONG_TERM_CAPITAL_GAIN",

  taxMechanism: "WITHHOLDING",

  challanCode: "1052",

  sectionReference: "393",

  subSectionReference: "393(2)",

  legacySectionReference: "196B",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Long-term capital gains arising from transfer of units referred to in section 208 by a non-resident",

  category: "CAPITAL_GAIN",

  residency: "NON_RESIDENT",

  payerTypes: ["ANY_PERSON"],

  payeeTypes: ["NON_RESIDENT"],

  threshold: {
    strategy: "NONE",
    thresholdAmount: 0,
    aggregateAmount: null,
    currencyCode: "INR",
    description: "No threshold",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 12.5,
    description: "12.5%",
  },

  returnForm: "27Q",

  statementType: "TDS",

  lowerCertificateAllowed: true,

  nilCertificateAllowed: false,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: true,

  cessApplicable: true,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "Long-term capital gains on transfer of units referred to in section 208.",

  metadata: {
    payerOrDeductor: "Any person",
    chapter: "Non-Resident TDS",
  },
},
{
  serialNumber: 56,

  withholdingCode:
    "INDIA_DTX_WHT_FOREIGN_CURRENCY_BONDS_GDR_INCOME",

  paymentNatureCode:
    "GDR_INCOME",

  taxMechanism: "WITHHOLDING",

  challanCode: "1053",

  sectionReference: "393",

  subSectionReference: "393(2)",

  legacySectionReference: "196C",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Income by way of interest or dividend on foreign currency bonds or Global Depository Receipts payable to a non-resident",

  category: "FOREIGN_INSTITUTIONAL_INVESTOR",

  residency: "NON_RESIDENT",

  payerTypes: ["INDIAN_COMPANY"],

  payeeTypes: ["NON_RESIDENT"],

  threshold: {
    strategy: "NONE",
    thresholdAmount: 0,
    aggregateAmount: null,
    currencyCode: "INR",
    description: "No threshold",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 10,
    description: "10%",
  },

  returnForm: "27Q",

  statementType: "TDS",

  lowerCertificateAllowed: true,

  nilCertificateAllowed: false,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: true,

  cessApplicable: true,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "Interest or dividend on foreign currency bonds or Global Depository Receipts.",

  metadata: {
    payerOrDeductor: "Indian Company",
    chapter: "Non-Resident TDS",
  },
},
{
  serialNumber: 57,

  withholdingCode:
    "INDIA_DTX_WHT_FOREIGN_CURRENCY_BONDS_GDR_LONG_TERM_CAPITAL_GAIN",

  paymentNatureCode:
    "GDR_LONG_TERM_CAPITAL_GAIN",

  taxMechanism: "WITHHOLDING",

  challanCode: "1054",

  sectionReference: "393",

  subSectionReference: "393(2)",

  legacySectionReference: "196C",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Long-term capital gains arising from transfer of foreign currency bonds or Global Depository Receipts payable to a non-resident",

  category: "CAPITAL_GAIN",

  residency: "NON_RESIDENT",

  payerTypes: ["INDIAN_COMPANY"],

  payeeTypes: ["NON_RESIDENT"],

  threshold: {
    strategy: "NONE",
    thresholdAmount: 0,
    aggregateAmount: null,
    currencyCode: "INR",
    description: "No threshold",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 12.5,
    description: "12.5%",
  },

  returnForm: "27Q",

  statementType: "TDS",

  lowerCertificateAllowed: true,

  nilCertificateAllowed: false,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: true,

  cessApplicable: true,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "Long-term capital gains arising from transfer of foreign currency bonds or Global Depository Receipts.",

  metadata: {
    payerOrDeductor: "Indian Company",
    chapter: "Non-Resident TDS",
  },
},
{
  serialNumber: 58,

  withholdingCode:
    "INDIA_DTX_WHT_FII_SECURITIES_INCOME_196D_20_PERCENT",

  paymentNatureCode:
    "FII_SECURITIES_INCOME_20_PERCENT",

  taxMechanism: "WITHHOLDING",

  challanCode: "1055",

  sectionReference: "393",

  subSectionReference: "393(2)",

  legacySectionReference: "196D",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Income in respect of securities referred to in section 210(1), taxable at 20%",

  category: "FOREIGN_INSTITUTIONAL_INVESTOR",

  residency: "NON_RESIDENT",

  payerTypes: ["ANY_PERSON"],

  payeeTypes: ["FOREIGN_INSTITUTIONAL_INVESTOR"],

  threshold: {
    strategy: "NONE",
    thresholdAmount: 0,
    aggregateAmount: null,
    currencyCode: "INR",
    description: "No threshold",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 20,
    description: "20%",
  },

  returnForm: "27Q",

  statementType: "TDS",

  lowerCertificateAllowed: true,

  nilCertificateAllowed: false,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: true,

  cessApplicable: true,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "Foreign institutional investor securities income taxable at 20%.",

  metadata: {
    payerOrDeductor: "Any person",
    chapter: "Non-Resident TDS",
  },
},
{
  serialNumber: 59,

  withholdingCode:
    "INDIA_DTX_WHT_FII_SECURITIES_INCOME_196D_10_PERCENT",

  paymentNatureCode:
    "FII_SECURITIES_INCOME_10_PERCENT",

  taxMechanism: "WITHHOLDING",

  challanCode: "1056",

  sectionReference: "393",

  subSectionReference: "393(2)",

  legacySectionReference: "196D",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Income in respect of securities referred to in section 210(1), taxable at 10%",

  category: "FOREIGN_INSTITUTIONAL_INVESTOR",

  residency: "NON_RESIDENT",

  payerTypes: ["ANY_PERSON"],

  payeeTypes: ["FOREIGN_INSTITUTIONAL_INVESTOR"],

  threshold: {
    strategy: "NONE",
    thresholdAmount: 0,
    aggregateAmount: null,
    currencyCode: "INR",
    description: "No threshold",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 10,
    description: "10%",
  },

  returnForm: "27Q",

  statementType: "TDS",

  lowerCertificateAllowed: true,

  nilCertificateAllowed: false,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: true,

  cessApplicable: true,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "Foreign Institutional Investor securities income taxable at 10%.",

  metadata: {
    payerOrDeductor: "Any person",
    chapter: "Non-Resident TDS",
  },
},
{
  serialNumber: 60,

  withholdingCode:
    "INDIA_DTX_WHT_OTHER_NON_RESIDENT_PAYMENT",

  paymentNatureCode:
    "OTHER_NON_RESIDENT_PAYMENT",

  taxMechanism: "WITHHOLDING",

  challanCode: "1057",

  sectionReference: "393",

  subSectionReference: "393(2)",

  legacySectionReference: "195",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Interest (other than sections 194LB, 194LC and 194LD) or any other sum chargeable under the Act payable to a non-resident",

  category: "NON_RESIDENT",

  residency: "NON_RESIDENT",

  payerTypes: ["ANY_PERSON"],

  payeeTypes: ["NON_RESIDENT"],

  threshold: {
    strategy: "NONE",
    thresholdAmount: 0,
    aggregateAmount: null,
    currencyCode: "INR",
    description: "No threshold",
  },

  rate: {
    strategy: "AVERAGE_RATE",
    ratePercent: null,
    description:
      "Average rate or applicable rate under the Act / DTAA",
  },

  returnForm: "27Q",

  statementType: "TDS",

  lowerCertificateAllowed: true,

  nilCertificateAllowed: true,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: true,

  cessApplicable: true,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "General non-resident payment under section 195. Rate determination depends on the Act, applicable DTAA, lower deduction certificate and other statutory provisions.",

  metadata: {
    payerOrDeductor: "Any person",
    chapter: "Non-Resident TDS",
    rateDetermination: "AVERAGE_RATE_OR_DTAA",
  },
},
];