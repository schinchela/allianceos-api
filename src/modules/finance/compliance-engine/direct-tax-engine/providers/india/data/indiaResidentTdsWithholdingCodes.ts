/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * indiaDirectTaxWithholdingCodes.ts
 *
 * Package:
 * DTX-025
 */

import type {
  IndiaDirectTaxWithholdingCode,
} from "./indiaDirectTaxWithholdingCodes";

export const indiaResidentTdsWithholdingCodes: IndiaDirectTaxWithholdingCode[] = [
  {
  serialNumber: 1,

  withholdingCode:
    "INDIA_DTX_WHT_SALARY_PRIVATE_EMPLOYEE",

  paymentNatureCode: "SALARY",

  taxMechanism: "WITHHOLDING",

  challanCode: "1002",

  sectionReference: "392",

  subSectionReference: null,

  legacySectionReference: "192",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Salary to employees other than Government employees - Private Employees",

  category: "SALARY",

  residency: "RESIDENT",

  payerTypes: ["EMPLOYER"],

  payeeTypes: ["EMPLOYEE"],

  threshold: {
    strategy: "SLAB",
    thresholdAmount: null,
    aggregateAmount: null,
    currencyCode: "INR",
    description: "As per slab",
  },

  rate: {
    strategy: "SLAB",
    ratePercent: null,
    description: "Slab rate",
  },

  returnForm: "24Q",

  statementType: "TDS",

  lowerCertificateAllowed: false,

  nilCertificateAllowed: false,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "Salary TDS for employees other than government employees.",

  metadata: {
    payerOrDeductor: "Employer",
  },
},
{
  serialNumber: 2,

  withholdingCode:
    "INDIA_DTX_WHT_CONTRACT_INDIVIDUAL_HUF",

  paymentNatureCode:
    "CONTRACT_INDIVIDUAL_HUF",

  taxMechanism: "WITHHOLDING",

  challanCode: "1023",

  sectionReference: "393",

  subSectionReference: "393(1)",

  legacySectionReference: "194C",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Contractor payment where contractor is individual or HUF",

  category: "CONTRACT",

  residency: "RESIDENT",

  payerTypes: ["DESIGNATED_PERSON"],

  payeeTypes: ["INDIVIDUAL", "HUF"],

  threshold: {
    strategy: "PER_TRANSACTION_OR_AGGREGATE",
    thresholdAmount: null,
    perTransactionAmount: 30000,
    aggregateAmount: 100000,
    currencyCode: "INR",
    description:
      "₹30,000 per payment or ₹1,00,000 aggregate",
  },

  rate: {
    strategy: "PAYEE_TYPE",
    ratePercent: 1,
    description: "1%",
  },

  returnForm: "26Q",

  statementType: "TDS",

  lowerCertificateAllowed: true,

  nilCertificateAllowed: true,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "Contract payment to individual or HUF contractor.",

  metadata: {
    payerOrDeductor: "Any designated person",
  },
},
  {
  serialNumber: 3,

  withholdingCode:
    "INDIA_DTX_WHT_CONTRACT_OTHER_THAN_INDIVIDUAL_HUF",

  paymentNatureCode:
    "CONTRACT_OTHER_THAN_INDIVIDUAL_HUF",

  taxMechanism: "WITHHOLDING",

  challanCode: "1024",

  sectionReference: "393",

  subSectionReference: "393(1)",

  legacySectionReference: "194C",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Contractor payment where contractor is other than Individual or HUF",

  category: "CONTRACT",

  residency: "RESIDENT",

  payerTypes: ["DESIGNATED_PERSON"],

  payeeTypes: [
    "COMPANY",
    "FIRM",
    "LLP",
    "AOP",
    "BOI",
    "TRUST",
    "LOCAL_AUTHORITY",
    "ARTIFICIAL_JURIDICAL_PERSON",
  ],

  threshold: {
    strategy: "PER_TRANSACTION_OR_AGGREGATE",
    thresholdAmount: null,
    perTransactionAmount: 30000,
    aggregateAmount: 100000,
    currencyCode: "INR",
    description:
      "₹30,000 per payment or ₹1,00,000 aggregate",
  },

  rate: {
    strategy: "PAYEE_TYPE",
    ratePercent: 2,
    description: "2%",
  },

  returnForm: "26Q",

  statementType: "TDS",

  lowerCertificateAllowed: true,

  nilCertificateAllowed: true,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "Contract payment to contractor other than Individual or HUF.",

  metadata: {
    payerOrDeductor: "Any designated person",
  },
},
{
  serialNumber: 4,

  withholdingCode:
    "INDIA_DTX_WHT_TECHNICAL_SERVICES_ROYALTY_CALL_CENTRE",

  paymentNatureCode:
    "TECHNICAL_SERVICES",

  taxMechanism: "WITHHOLDING",

  challanCode: "1026",

  sectionReference: "393",

  subSectionReference: "393(1)",

  legacySectionReference: "194J(a)",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Fees for technical services, cinematographic film royalty or call centre payments",

  category: "PROFESSIONAL_SERVICE",

  residency: "RESIDENT",

  payerTypes: ["SPECIFIED_PERSON"],

  payeeTypes: ["ALL"],

  threshold: {
    strategy: "AGGREGATE",
    thresholdAmount: 50000,
    aggregateAmount: 50000,
    currencyCode: "INR",
    description: "₹50,000 aggregate during the financial year",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 2,
    description: "2%",
  },

  returnForm: "26Q",

  statementType: "TDS",

  lowerCertificateAllowed: true,

  nilCertificateAllowed: true,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "Includes technical services, specified royalty and call centre payments.",

  metadata: {
    payerOrDeductor: "Specified person",
  },
},
  {
  serialNumber: 5,

  withholdingCode:
    "INDIA_DTX_WHT_DIRECTOR_REMUNERATION_FEES_COMMISSION",

  paymentNatureCode:
    "DIRECTOR_REMUNERATION_FEES_COMMISSION",

  taxMechanism: "WITHHOLDING",

  challanCode: "1028",

  sectionReference: "393",

  subSectionReference: "393(1)",

  legacySectionReference: "194J(b)",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Remuneration, fees or commission paid to a director of a company, other than salary covered under section 392",

  category: "PROFESSIONAL_SERVICE",

  residency: "RESIDENT",

  payerTypes: ["SPECIFIED_PERSON"],

  payeeTypes: ["DIRECTOR"],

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

  returnForm: "26Q",

  statementType: "TDS",

  lowerCertificateAllowed: true,

  nilCertificateAllowed: true,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "Director remuneration, fees or commission. New section shown first; old section retained for reference.",

  metadata: {
    payerOrDeductor: "Specified person",
  },
},
{
  serialNumber: 6,

  withholdingCode:
    "INDIA_DTX_WHT_PROFESSIONAL_SERVICES",

  paymentNatureCode: "PROFESSIONAL_SERVICES",

  taxMechanism: "WITHHOLDING",

  challanCode: "1027",

  sectionReference: "393",

  subSectionReference: "393(1)",

  legacySectionReference: "194J(b)",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Fees for professional services or any sum referred to in section 26(2)(h)",

  category: "PROFESSIONAL_SERVICE",

  residency: "RESIDENT",

  payerTypes: ["SPECIFIED_PERSON"],

  payeeTypes: ["ALL"],

  threshold: {
    strategy: "AGGREGATE",
    thresholdAmount: 50000,
    aggregateAmount: 50000,
    currencyCode: "INR",
    description: "₹50,000 aggregate during the financial year",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 10,
    description: "10%",
  },

  returnForm: "26Q",

  statementType: "TDS",

  lowerCertificateAllowed: true,

  nilCertificateAllowed: true,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "Professional services entry mapped to challan code 1027 as per the 2026-27 chart.",

  metadata: {
    payerOrDeductor: "Specified person",
  },
},
  {
  serialNumber: 7,

  withholdingCode: "INDIA_DTX_WHT_PURCHASE_OF_GOODS",

  paymentNatureCode: "PURCHASE_OF_GOODS",

  taxMechanism: "WITHHOLDING",

  challanCode: "1031",

  sectionReference: "393",

  subSectionReference: "393(1)",

  legacySectionReference: "194Q",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition: "Purchase of goods",

  category: "GOODS_PURCHASE",

  residency: "RESIDENT",

  payerTypes: ["ANY_PERSON"],

  payeeTypes: ["ALL"],

  threshold: {
    strategy: "EXCESS_OVER_THRESHOLD",
    thresholdAmount: 5000000,
    aggregateAmount: 5000000,
    currencyCode: "INR",
    description: "0.1% on amount in excess of ₹50,00,000",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 0.1,
    description: "0.10%",
  },

  returnForm: "26Q",

  statementType: "TDS",

  lowerCertificateAllowed: true,

  nilCertificateAllowed: true,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "TDS on purchase of goods. Deduction applies on amount exceeding ₹50,00,000.",

  metadata: {
    payerOrDeductor: "Any person",
  },
},
{
  serialNumber: 8,

  withholdingCode:
    "INDIA_DTX_WHT_RENT_MACHINERY_PLANT_EQUIPMENT",

  paymentNatureCode:
    "RENT_MACHINERY_PLANT_EQUIPMENT",

  taxMechanism: "WITHHOLDING",

  challanCode: "1008",

  sectionReference: "393",

  subSectionReference: "393(1)",

  legacySectionReference: "194I(a)",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Rent on machinery, plant or equipment",

  category: "RENT",

  residency: "RESIDENT",

  payerTypes: ["SPECIFIED_PERSON"],

  payeeTypes: ["ALL"],

  threshold: {
    strategy: "MONTHLY_OR_PART_MONTH",
    thresholdAmount: 50000,
    monthlyAmount: 50000,
    aggregateAmount: null,
    currencyCode: "INR",
    description: "₹50,000 per month or part of a month",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 2,
    description: "2%",
  },

  returnForm: "26Q",

  statementType: "TDS",

  lowerCertificateAllowed: true,

  nilCertificateAllowed: true,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "Rent on machinery, plant or equipment. New section and challan code are primary; old section retained for reference.",

  metadata: {
    payerOrDeductor: "Specified person",
  },
},
  {
  serialNumber: 9,

  withholdingCode:
    "INDIA_DTX_WHT_RENT_OTHER_THAN_MACHINERY_PLANT_EQUIPMENT",

  paymentNatureCode:
    "RENT_OTHER_THAN_MACHINERY_PLANT_EQUIPMENT",

  taxMechanism: "WITHHOLDING",

  challanCode: "1009",

  sectionReference: "393",

  subSectionReference: "393(1)",

  legacySectionReference: "194I(b)",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Rent other than machinery, plant or equipment",

  category: "RENT",

  residency: "RESIDENT",

  payerTypes: ["SPECIFIED_PERSON"],

  payeeTypes: ["ALL"],

  threshold: {
    strategy: "MONTHLY_OR_PART_MONTH",
    thresholdAmount: 50000,
    monthlyAmount: 50000,
    aggregateAmount: null,
    currencyCode: "INR",
    description: "₹50,000 per month or part of a month",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 10,
    description: "10%",
  },

  returnForm: "26Q",

  statementType: "TDS",

  lowerCertificateAllowed: true,

  nilCertificateAllowed: true,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "Rent other than machinery, plant or equipment.",

  metadata: {
    payerOrDeductor: "Specified person",
  },
},
{
  serialNumber: 10,

  withholdingCode:
    "INDIA_DTX_WHT_INSURANCE_COMMISSION_BROKERAGE",

  paymentNatureCode: "COMMISSION_INSURANCE",

  taxMechanism: "WITHHOLDING",

  challanCode: "1005",

  sectionReference: "393",

  subSectionReference: "393(1)",

  legacySectionReference: "194D",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Commission or brokerage - insurance",

  category: "COMMISSION",

  residency: "RESIDENT",

  payerTypes: ["ANY_PERSON"],

  payeeTypes: ["INDIVIDUAL", "OTHER"],

  threshold: {
    strategy: "AGGREGATE",
    thresholdAmount: 20000,
    aggregateAmount: 20000,
    currencyCode: "INR",
    description: "₹20,000 aggregate during the financial year",
  },

  rate: {
    strategy: "PAYEE_TYPE",
    ratePercent: 2,
    description:
      "2% in case of Individual; 10% in case of others",
  },

  returnForm: "26Q",

  statementType: "TDS",

  lowerCertificateAllowed: true,

  nilCertificateAllowed: true,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "Insurance commission or brokerage. Chart indicates 2% for Individual and 10% for others.",

  metadata: {
    payerOrDeductor: "Any person",
    rateVariants: [
      {
        payeeType: "INDIVIDUAL",
        ratePercent: 2,
      },
      {
        payeeType: "OTHER",
        ratePercent: 10,
      },
    ],
  },
},
  {
  serialNumber: 11,

  withholdingCode:
    "INDIA_DTX_WHT_COMMISSION_BROKERAGE_OTHER_THAN_INSURANCE",

  paymentNatureCode: "COMMISSION_OTHER_THAN_INSURANCE",

  taxMechanism: "WITHHOLDING",

  challanCode: "1006",

  sectionReference: "393",

  subSectionReference: "393(1)",

  legacySectionReference: "194H",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Commission or brokerage other than insurance",

  category: "COMMISSION",

  residency: "RESIDENT",

  payerTypes: ["SPECIFIED_PERSON"],

  payeeTypes: ["ALL"],

  threshold: {
    strategy: "AGGREGATE",
    thresholdAmount: 20000,
    aggregateAmount: 20000,
    currencyCode: "INR",
    description: "₹20,000 aggregate during the financial year",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 2,
    description: "2%",
  },

  returnForm: "26Q",

  statementType: "TDS",

  lowerCertificateAllowed: true,

  nilCertificateAllowed: true,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "Commission or brokerage other than insurance.",

  metadata: {
    payerOrDeductor: "Specified person",
  },
},
{
  serialNumber: 12,

  withholdingCode:
    "INDIA_DTX_WHT_BENEFIT_OR_PERQUISITE_BUSINESS_PROFESSION",

  paymentNatureCode: "BENEFIT_OR_PERQUISITE",

  taxMechanism: "WITHHOLDING",

  challanCode: "1033",

  sectionReference: "393",

  subSectionReference: "393(1)",

  legacySectionReference: "194R",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Benefit or perquisite, whether convertible into money or not, arising from business or profession of any resident",

  category: "BENEFIT_OR_PERQUISITE",

  residency: "RESIDENT",

  payerTypes: ["SPECIFIED_PERSON"],

  payeeTypes: ["RESIDENT"],

  threshold: {
    strategy: "AGGREGATE",
    thresholdAmount: 20000,
    aggregateAmount: 20000,
    currencyCode: "INR",
    description: "₹20,000 aggregate during the financial year",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 10,
    description: "10%",
  },

  returnForm: "26Q",

  statementType: "TDS",

  lowerCertificateAllowed: true,

  nilCertificateAllowed: true,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "Benefit or perquisite arising from business or profession.",

  metadata: {
    payerOrDeductor: "Specified person",
  },
},
  {
  serialNumber: 13,

  withholdingCode:
    "INDIA_DTX_WHT_INTEREST_ON_SECURITIES",

  paymentNatureCode:
    "INTEREST_ON_SECURITIES",

  taxMechanism: "WITHHOLDING",

  challanCode: "1019",

  sectionReference: "393",

  subSectionReference: "393(1)",

  legacySectionReference: "193",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Interest on securities",

  category: "INTEREST",

  residency: "RESIDENT",

  payerTypes: ["ANY_PERSON"],

  payeeTypes: ["ALL"],

  threshold: {
    strategy: "AGGREGATE",
    thresholdAmount: 10000,
    aggregateAmount: 10000,
    currencyCode: "INR",
    description: "₹10,000 aggregate during the financial year",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 10,
    description: "10%",
  },

  returnForm: "26Q",

  statementType: "TDS",

  lowerCertificateAllowed: true,

  nilCertificateAllowed: true,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "Interest on securities.",

  metadata: {
    payerOrDeductor: "Any person",
  },
},
{
  serialNumber: 14,

  withholdingCode:
    "INDIA_DTX_WHT_INTEREST_OTHER_THAN_SECURITIES_SENIOR_CITIZEN",

  paymentNatureCode:
    "INTEREST_OTHER_THAN_SECURITIES_SENIOR_CITIZEN",

  taxMechanism: "WITHHOLDING",

  challanCode: "1020",

  sectionReference: "393",

  subSectionReference: "393(1)",

  legacySectionReference: "194A",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Interest other than interest on securities where deductee/payee is a senior citizen",

  category: "INTEREST",

  residency: "RESIDENT",

  payerTypes: ["BANKING_COMPANY", "COOPERATIVE_BANK", "POST_OFFICE"],

  payeeTypes: ["SENIOR_CITIZEN"],

  threshold: {
    strategy: "AGGREGATE",
    thresholdAmount: 100000,
    aggregateAmount: 100000,
    currencyCode: "INR",
    description: "₹1,00,000 aggregate during the financial year",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 10,
    description: "10%",
  },

  returnForm: "26Q",

  statementType: "TDS",

  lowerCertificateAllowed: true,
  nilCertificateAllowed: true,
  panMandatory: true,
  tanMandatory: true,
  surchargeApplicable: false,
  cessApplicable: false,

  effectiveFrom: "2025-04-01",
  effectiveTo: null,

  notes:
    "Interest other than securities where payee is senior citizen.",

  metadata: {
    payerOrDeductor:
      "Banking company / Co-operative bank / Notified post office",
  },
},
{
  serialNumber: 15,

  withholdingCode:
    "INDIA_DTX_WHT_INTEREST_OTHER_THAN_SECURITIES_NON_SENIOR_CITIZEN",

  paymentNatureCode:
    "INTEREST_OTHER_THAN_SECURITIES_NON_SENIOR_CITIZEN",

  taxMechanism: "WITHHOLDING",

  challanCode: "1021",

  sectionReference: "393",

  subSectionReference: "393(1)",

  legacySectionReference: "194A",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Interest other than interest on securities where deductee/payee is other than senior citizen",

  category: "INTEREST",

  residency: "RESIDENT",

  payerTypes: ["BANKING_COMPANY", "COOPERATIVE_BANK", "POST_OFFICE"],

  payeeTypes: ["NON_SENIOR_CITIZEN"],

  threshold: {
    strategy: "AGGREGATE",
    thresholdAmount: 50000,
    aggregateAmount: 50000,
    currencyCode: "INR",
    description: "₹50,000 aggregate during the financial year",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 10,
    description: "10%",
  },

  returnForm: "26Q",

  statementType: "TDS",

  lowerCertificateAllowed: true,
  nilCertificateAllowed: true,
  panMandatory: true,
  tanMandatory: true,
  surchargeApplicable: false,
  cessApplicable: false,

  effectiveFrom: "2025-04-01",
  effectiveTo: null,

  notes:
    "Interest other than securities where payee is not a senior citizen.",

  metadata: {
    payerOrDeductor:
      "Banking company / Co-operative bank / Notified post office",
  },
},
{
  serialNumber: 16,

  withholdingCode:
    "INDIA_DTX_WHT_INTEREST_OTHER_THAN_SECURITIES_SPECIFIED_RECIPIENT",

  paymentNatureCode:
    "INTEREST_OTHER_THAN_SECURITIES_SPECIFIED_RECIPIENT",

  taxMechanism: "WITHHOLDING",

  challanCode: "1022",

  sectionReference: "393",

  subSectionReference: "393(1)",

  legacySectionReference: "194A",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Interest other than interest on securities - specified recipient case",

  category: "INTEREST",

  residency: "RESIDENT",

  payerTypes: ["OTHER"],

  payeeTypes: ["ALL"],

  threshold: {
    strategy: "AGGREGATE",
    thresholdAmount: 10000,
    aggregateAmount: 10000,
    currencyCode: "INR",
    description: "₹10,000 aggregate during the financial year",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 10,
    description: "10%",
  },

  returnForm: "26Q",

  statementType: "TDS",

  lowerCertificateAllowed: true,
  nilCertificateAllowed: true,
  panMandatory: true,
  tanMandatory: true,
  surchargeApplicable: false,
  cessApplicable: false,

  effectiveFrom: "2025-04-01",
  effectiveTo: null,

  notes:
    "Interest other than securities in specified recipient case.",

  metadata: {
    payerOrDeductor:
      "Person other than banking company / co-operative bank / notified post office",
  },
},
{
  serialNumber: 16,

  withholdingCode:
    "INDIA_DTX_WHT_INTEREST_OTHER_THAN_SECURITIES_SPECIFIED_RECIPIENT",

  paymentNatureCode:
    "INTEREST_OTHER_THAN_SECURITIES_SPECIFIED_RECIPIENT",

  taxMechanism: "WITHHOLDING",

  challanCode: "1022",

  sectionReference: "393",

  subSectionReference: "393(1)",

  legacySectionReference: "194A",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Interest other than interest on securities - specified recipient case",

  category: "INTEREST",

  residency: "RESIDENT",

  payerTypes: [
    "BANKING_COMPANY",
    "COOPERATIVE_BANK",
    "POST_OFFICE",
    "OTHER",
  ],

  payeeTypes: ["ALL"],

  threshold: {
    strategy: "AGGREGATE",
    thresholdAmount: 10000,
    aggregateAmount: 10000,
    currencyCode: "INR",
    description: "₹10,000 aggregate during the financial year",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 10,
    description: "10%",
  },

  returnForm: "26Q",

  statementType: "TDS",

  lowerCertificateAllowed: true,

  nilCertificateAllowed: true,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "Interest other than interest on securities for specified recipient cases.",

  metadata: {
    payerOrDeductor:
      "Person other than Banking company / Co-operative society carrying on banking business / notified Post Office",
  },
},
 
  {
  serialNumber: 17,

  withholdingCode:
    "INDIA_DTX_WHT_PARTNER_REMUNERATION_INTEREST",

  paymentNatureCode:
    "PARTNER_REMUNERATION_INTEREST",

  taxMechanism: "WITHHOLDING",

  challanCode: "1067",

  sectionReference: "393",

  subSectionReference: "393(3)",

  legacySectionReference: "194T",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Salary, remuneration, commission, bonus or interest paid or credited to a partner of a firm",

  category: "PARTNER_PAYMENT",

  residency: "RESIDENT",

  payerTypes: ["FIRM"],

  payeeTypes: ["PARTNER"],

  threshold: {
    strategy: "AGGREGATE",
    thresholdAmount: 20000,
    aggregateAmount: 20000,
    currencyCode: "INR",
    description: "₹20,000 aggregate during the financial year",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 10,
    description: "10%",
  },

  returnForm: "26Q",

  statementType: "TDS",

  lowerCertificateAllowed: true,

  nilCertificateAllowed: true,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "Partner remuneration, salary, commission, bonus or interest paid by a firm.",

  metadata: {
    payerOrDeductor: "Any person, being a firm",
  },
},
{
  serialNumber: 18,

  withholdingCode:
    "INDIA_DTX_WHT_JDA_CONSIDERATION_NOT_IN_KIND",

  paymentNatureCode:
    "JDA_CONSIDERATION",

  taxMechanism: "WITHHOLDING",

  challanCode: "1011",

  sectionReference: "393",

  subSectionReference: "393(1)",

  legacySectionReference: "194IC",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Consideration, not being consideration in kind, under agreement referred to in section 67(14)",

  category: "PROPERTY_TRANSFER",

  residency: "RESIDENT",

  payerTypes: ["ANY_PERSON"],

  payeeTypes: ["ALL"],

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

  returnForm: "26Q",

  statementType: "TDS",

  lowerCertificateAllowed: true,

  nilCertificateAllowed: true,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "JDA consideration not in kind. Mapped to challan code 1011 and old section 194IC from the chart.",

  metadata: {
    payerOrDeductor: "Any person",
  },
},
  {
  serialNumber: 19,

  withholdingCode:
    "INDIA_DTX_WHT_WINNINGS_LOTTERY_CROSSWORD_GAMBLING_BETTING",

  paymentNatureCode:
    "LOTTERY_WINNINGS",

  taxMechanism: "WITHHOLDING",

  challanCode: "1058",

  sectionReference: "393",

  subSectionReference: "393(3)",

  legacySectionReference: "194B",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Winnings from lottery, crossword puzzle, card game, gambling, betting or any other game",

  category: "WINNINGS",

  residency: "BOTH",

  payerTypes: ["ANY_PERSON"],

  payeeTypes: ["ALL"],

  threshold: {
    strategy: "PER_TRANSACTION",
    thresholdAmount: 10000,
    perTransactionAmount: 10000,
    aggregateAmount: null,
    currencyCode: "INR",
    description: "₹10,000 in case of a single transaction",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 30,
    description: "30%",
  },

  returnForm: "26Q",

  statementType: "TDS",

  lowerCertificateAllowed: false,

  nilCertificateAllowed: false,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "Winnings other than online gaming and horse race winnings.",

  metadata: {
    payerOrDeductor: "Any person",
  },
},
{
  serialNumber: 20,

  withholdingCode:
    "INDIA_DTX_WHT_WINNINGS_ONLINE_GAMES",

  paymentNatureCode:
    "ONLINE_GAMING_WINNINGS",

  taxMechanism: "WITHHOLDING",

  challanCode: "1060",

  sectionReference: "393",

  subSectionReference: "393(3)",

  legacySectionReference: "194BA",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Winnings from online games",

  category: "WINNINGS",

  residency: "BOTH",

  payerTypes: ["ANY_PERSON"],

  payeeTypes: ["ALL"],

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

  returnForm: "26Q",

  statementType: "TDS",

  lowerCertificateAllowed: false,

  nilCertificateAllowed: false,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "Online gaming winnings. Chart shows challan code 1060 with no threshold.",

  metadata: {
    payerOrDeductor: "Any person",
  },
},
  {
  serialNumber: 21,

  withholdingCode:
    "INDIA_DTX_WHT_WINNINGS_HORSE_RACE",

  paymentNatureCode: "HORSE_RACE_WINNINGS",

  taxMechanism: "WITHHOLDING",

  challanCode: "1062",

  sectionReference: "393",

  subSectionReference: "393(3)",

  legacySectionReference: "194BB",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Winnings from horse race",

  category: "WINNINGS",

  residency: "BOTH",

  payerTypes: ["BOOKMAKER", "LICENSED_RACE_COURSE"],

  payeeTypes: ["ALL"],

  threshold: {
    strategy: "PER_TRANSACTION",
    thresholdAmount: 10000,
    perTransactionAmount: 10000,
    aggregateAmount: null,
    currencyCode: "INR",
    description: "₹10,000 in case of a single transaction",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 30,
    description: "30%",
  },

  returnForm: "26Q",

  statementType: "TDS",

  lowerCertificateAllowed: false,

  nilCertificateAllowed: false,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "Winnings from horse race.",

  metadata: {
    payerOrDeductor:
      "Bookmaker or licensed race-course person",
  },
},
{
  serialNumber: 22,

  withholdingCode:
    "INDIA_DTX_WHT_LOTTERY_TICKET_COMMISSION_REMUNERATION_PRIZE",

  paymentNatureCode:
    "LOTTERY_TICKET_COMMISSION",

  taxMechanism: "WITHHOLDING",

  challanCode: "1063",

  sectionReference: "393",

  subSectionReference: "393(3)",

  legacySectionReference: "194G",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Commission, remuneration or prize on lottery tickets",

  category: "COMMISSION",

  residency: "BOTH",

  payerTypes: ["ANY_PERSON"],

  payeeTypes: ["LOTTERY_TICKET_DISTRIBUTOR"],

  threshold: {
    strategy: "AGGREGATE",
    thresholdAmount: 20000,
    aggregateAmount: 20000,
    currencyCode: "INR",
    description: "₹20,000 aggregate during the financial year",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 2,
    description: "2%",
  },

  returnForm: "26Q",

  statementType: "TDS",

  lowerCertificateAllowed: true,

  nilCertificateAllowed: true,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "Commission, remuneration or prize on lottery tickets.",

  metadata: {
    payerOrDeductor: "Any person",
  },
},
  {
  serialNumber: 23,

  withholdingCode:
    "INDIA_DTX_WHT_ECOMMERCE_PARTICIPANT_PAYMENT",

  paymentNatureCode:
    "ECOMMERCE_PARTICIPANT_PAYMENT",

  taxMechanism: "WITHHOLDING",

  challanCode: "1035",

  sectionReference: "393",

  subSectionReference: "393(1)",

  legacySectionReference: "194O",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Sale of goods or provision of services by an e-commerce participant facilitated by an e-commerce operator",

  category: "ECOMMERCE",

  residency: "RESIDENT",

  payerTypes: ["ECOMMERCE_OPERATOR"],

  payeeTypes: ["ECOMMERCE_PARTICIPANT"],

  threshold: {
    strategy: "AGGREGATE",
    thresholdAmount: 500000,
    aggregateAmount: 500000,
    currencyCode: "INR",
    description: "₹5,00,000 for Individual/HUF",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 0.1,
    description: "0.10%",
  },

  returnForm: "26Q",

  statementType: "TDS",

  lowerCertificateAllowed: true,

  nilCertificateAllowed: true,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "E-commerce participant payment facilitated by an e-commerce operator.",

  metadata: {
    payerOrDeductor: "Any e-commerce operator",
    thresholdAppliesTo: ["INDIVIDUAL", "HUF"],
  },
},
{
  serialNumber: 24,

  withholdingCode:
    "INDIA_DTX_WHT_TRANSFER_OF_VIRTUAL_DIGITAL_ASSET",

  paymentNatureCode:
    "VIRTUAL_DIGITAL_ASSET_TRANSFER",

  taxMechanism: "WITHHOLDING",

  challanCode: "1037",

  sectionReference: "393",

  subSectionReference: "393(1)",

  legacySectionReference: "194S",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Consideration for transfer of virtual digital asset",

  category: "VIRTUAL_DIGITAL_ASSET",

  residency: "BOTH",

  payerTypes: ["ANY_PERSON"],

  payeeTypes: ["ALL"],

  threshold: {
    strategy: "AGGREGATE",
    thresholdAmount: 10000,
    aggregateAmount: 10000,
    currencyCode: "INR",
    description: "₹10,000",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 1,
    description: "1%",
  },

  returnForm: "26Q",

  statementType: "TDS",

  lowerCertificateAllowed: false,

  nilCertificateAllowed: false,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "Transfer of virtual digital asset by person other than Individual/HUF. Separate in-kind or insufficient-cash case should be modelled under challan code 1038 if needed.",

  metadata: {
    payerOrDeductor: "Any person",
  },
},
  {
  serialNumber: 25,

  withholdingCode:
    "INDIA_DTX_WHT_TRANSFER_OF_IMMOVABLE_PROPERTY",

  paymentNatureCode:
    "IMMOVABLE_PROPERTY_TRANSFER",

  taxMechanism: "WITHHOLDING",

  challanCode: null, // Replace with the confirmed challan code once verified

  sectionReference: "393",

  subSectionReference: "393(1)",

  legacySectionReference: "194IA",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Payment on transfer of immovable property (other than agricultural land)",

  category: "PROPERTY_TRANSFER",

  residency: "RESIDENT",

  payerTypes: ["PURCHASER"],

  payeeTypes: ["TRANSFEROR"],

  threshold: {
    strategy: "AGGREGATE_OR_STAMP_DUTY_VALUE",
    thresholdAmount: 5000000,
    aggregateAmount: 5000000,
    currencyCode: "INR",
    description:
      "Consideration or stamp duty value of ₹50,00,000 or more",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 1,
    description: "1%",
  },

  returnForm: "26Q",

  statementType: "TDS",

  lowerCertificateAllowed: true,

  nilCertificateAllowed: true,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "Transfer of immovable property other than agricultural land. Threshold is based on the higher of aggregate consideration or stamp duty value.",

  metadata: {
    payerOrDeductor:
      "Person purchasing immovable property other than compulsory acquisition cases",
  },
},
{
  serialNumber: 26,

  withholdingCode:
    "INDIA_DTX_WHT_EMPLOYEE_ACCUMULATED_BALANCE",

  paymentNatureCode:
    "EMPLOYEE_ACCUMULATED_BALANCE",

  taxMechanism: "WITHHOLDING",

  challanCode: "1004",

  sectionReference: "392",

  subSectionReference: "392(2)",

  legacySectionReference: "192A",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Taxable accumulated balance payable to an employee from a recognised provident fund",

  category: "SALARY",

  residency: "RESIDENT",

  payerTypes: ["TRUSTEE", "EMPLOYER"],

  payeeTypes: ["EMPLOYEE"],

  threshold: {
    strategy: "NONE",
    thresholdAmount: 0,
    aggregateAmount: null,
    currencyCode: "INR",
    description: "No threshold",
  },

  rate: {
    strategy: "SLAB",
    ratePercent: null,
    description: "Applicable slab rate",
  },

  returnForm: "24Q",

  statementType: "TDS",

  lowerCertificateAllowed: false,

  nilCertificateAllowed: false,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "Tax deduction on taxable accumulated recognised provident fund balance.",

  metadata: {
    payerOrDeductor:
      "Trustee or Employer",
  },
},
{
  serialNumber: 27,

  withholdingCode:
    "INDIA_DTX_WHT_COMPULSORY_ACQUISITION_COMPENSATION",

  paymentNatureCode:
    "COMPULSORY_ACQUISITION_COMPENSATION",

  taxMechanism: "WITHHOLDING",

  challanCode: "1012",

  sectionReference: "393",

  subSectionReference: "393(1)",

  legacySectionReference: "194LA",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Compensation or enhanced compensation on compulsory acquisition of certain immovable property",

  category: "PROPERTY_TRANSFER",

  residency: "RESIDENT",

  payerTypes: ["ACQUIRING_AUTHORITY"],

  payeeTypes: ["LAND_OWNER"],

  threshold: {
    strategy: "AGGREGATE",
    thresholdAmount: 500000,
    aggregateAmount: 500000,
    currencyCode: "INR",
    description:
      "Aggregate compensation exceeding ₹5,00,000",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 10,
    description: "10%",
  },

  returnForm: "26Q",

  statementType: "TDS",

  lowerCertificateAllowed: true,

  nilCertificateAllowed: true,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "Compensation paid on compulsory acquisition of specified immovable property.",

  metadata: {
    payerOrDeductor:
      "Person responsible for payment of compensation",
  },
},
{
  serialNumber: 28,

  withholdingCode:
    "INDIA_DTX_WHT_MUTUAL_FUND_UNITS_INCOME",

  paymentNatureCode:
    "MUTUAL_FUND_UNITS_INCOME",

  taxMechanism: "WITHHOLDING",

  challanCode: "1013",

  sectionReference: "393",

  subSectionReference: "393(1)",

  legacySectionReference: "194K",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Income payable to a resident assessee in respect of units of specified mutual fund, specified undertaking or specified company",

  category: "INVESTMENT_FUND",

  residency: "RESIDENT",

  payerTypes: [
    "MUTUAL_FUND",
    "SPECIFIED_UNDERTAKING",
    "SPECIFIED_COMPANY",
  ],

  payeeTypes: ["RESIDENT_UNIT_HOLDER"],

  threshold: {
    strategy: "AGGREGATE",
    thresholdAmount: 10000,
    aggregateAmount: 10000,
    currencyCode: "INR",
    description:
      "₹10,000 aggregate during the financial year",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 10,
    description: "10%",
  },

  returnForm: "26Q",

  statementType: "TDS",

  lowerCertificateAllowed: true,

  nilCertificateAllowed: true,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "Income from units of specified mutual fund, specified undertaking or specified company.",

  metadata: {
    payerOrDeductor:
      "Mutual fund / specified undertaking / specified company",
  },
},
{
  serialNumber: 29,

  withholdingCode:
    "INDIA_DTX_WHT_BUSINESS_TRUST_INTEREST",

  paymentNatureCode:
    "BUSINESS_TRUST_INTEREST",

  taxMechanism: "WITHHOLDING",

  challanCode: "1014",

  sectionReference: "393",

  subSectionReference: "393(1)",

  legacySectionReference: "194LBA",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Certain income in the form of interest from units of a business trust to a resident unit holder",

  category: "INVESTMENT_FUND",

  residency: "RESIDENT",

  payerTypes: ["BUSINESS_TRUST"],

  payeeTypes: ["RESIDENT_UNIT_HOLDER"],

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

  returnForm: "26Q",

  statementType: "TDS",

  lowerCertificateAllowed: true,

  nilCertificateAllowed: true,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "Business trust interest distribution to resident unit holder.",

  metadata: {
    payerOrDeductor: "Business trust",
  },
},{
  serialNumber: 30,

  withholdingCode:
    "INDIA_DTX_WHT_BUSINESS_TRUST_DIVIDEND",

  paymentNatureCode:
    "BUSINESS_TRUST_DIVIDEND",

  taxMechanism: "WITHHOLDING",

  challanCode: "1015",

  sectionReference: "393",

  subSectionReference: "393(1)",

  legacySectionReference: "194LBA",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Certain income in the form of dividend from units of a business trust to a resident unit holder",

  category: "INVESTMENT_FUND",

  residency: "RESIDENT",

  payerTypes: ["BUSINESS_TRUST"],

  payeeTypes: ["RESIDENT_UNIT_HOLDER"],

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

  returnForm: "26Q",

  statementType: "TDS",

  lowerCertificateAllowed: true,

  nilCertificateAllowed: true,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "Business trust dividend distribution to resident unit holder.",

  metadata: {
    payerOrDeductor: "Business trust",
  },
},
{
  serialNumber: 31,

  withholdingCode:
    "INDIA_DTX_WHT_BUSINESS_TRUST_REIT_RENT",

  paymentNatureCode:
    "BUSINESS_TRUST_REIT_RENT",

  taxMechanism: "WITHHOLDING",

  challanCode: "1016",

  sectionReference: "393",

  subSectionReference: "393(1)",

  legacySectionReference: "194LBA",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Income in the nature of rent from units of a business trust being a Real Estate Investment Trust (REIT) to a resident unit holder",

  category: "INVESTMENT_FUND",

  residency: "RESIDENT",

  payerTypes: ["BUSINESS_TRUST_REIT"],

  payeeTypes: ["RESIDENT_UNIT_HOLDER"],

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

  returnForm: "26Q",

  statementType: "TDS",

  lowerCertificateAllowed: true,

  nilCertificateAllowed: true,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "REIT rental distribution by a business trust to a resident unit holder.",

  metadata: {
    payerOrDeductor: "Business trust (REIT)",
  },
},
{
  serialNumber: 32,

  withholdingCode:
    "INDIA_DTX_WHT_INVESTMENT_FUND_INCOME",

  paymentNatureCode:
    "INVESTMENT_FUND_INCOME",

  taxMechanism: "WITHHOLDING",

  challanCode: "1017",

  sectionReference: "393",

  subSectionReference: "393(1)",

  legacySectionReference: "194LBB",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Income, other than exempt income, in respect of units of an Investment Fund payable to a unit holder",

  category: "INVESTMENT_FUND",

  residency: "RESIDENT",

  payerTypes: ["INVESTMENT_FUND"],

  payeeTypes: ["UNIT_HOLDER"],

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

  returnForm: "26Q",

  statementType: "TDS",

  lowerCertificateAllowed: true,

  nilCertificateAllowed: true,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "Income distributed by an Investment Fund to a resident unit holder.",

  metadata: {
    payerOrDeductor: "Investment Fund",
  },
},
{
  serialNumber: 33,

  withholdingCode:
    "INDIA_DTX_WHT_SECURITISATION_TRUST_INCOME",

  paymentNatureCode:
    "SECURITISATION_TRUST_INCOME",

  taxMechanism: "WITHHOLDING",

  challanCode: "1018",

  sectionReference: "393",

  subSectionReference: "393(1)",

  legacySectionReference: "194LBC",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Income in respect of an investment in a securitisation trust payable to an investor",

  category: "INVESTMENT_FUND",

  residency: "RESIDENT",

  payerTypes: ["SECURITISATION_TRUST"],

  payeeTypes: ["INVESTOR"],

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

  returnForm: "26Q",

  statementType: "TDS",

  lowerCertificateAllowed: true,

  nilCertificateAllowed: true,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "Income distributed by a securitisation trust to an investor.",

  metadata: {
    payerOrDeductor: "Securitisation Trust",
  },
},
{
  serialNumber: 34,

  withholdingCode:
    "INDIA_DTX_WHT_LIFE_INSURANCE_POLICY_PAYMENT",

  paymentNatureCode:
    "LIFE_INSURANCE_POLICY_PAYMENT",

  taxMechanism: "WITHHOLDING",

  challanCode: "1030",

  sectionReference: "393",

  subSectionReference: "393(1)",

  legacySectionReference: "194DA",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Payment in respect of a life insurance policy not exempt under the Income-tax Act",

  category: "INSURANCE",

  residency: "RESIDENT",

  payerTypes: ["LIFE_INSURANCE_COMPANY"],

  payeeTypes: ["POLICY_HOLDER"],

  threshold: {
    strategy: "AGGREGATE",
    thresholdAmount: 100000,
    aggregateAmount: 100000,
    currencyCode: "INR",
    description:
      "Aggregate payment exceeding ₹1,00,000 during the financial year",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 2,
    description:
      "2% of income component of the payment",
  },

  returnForm: "26Q",

  statementType: "TDS",

  lowerCertificateAllowed: true,

  nilCertificateAllowed: true,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "Applies only where the life insurance policy proceeds are taxable. TDS is on the income component as prescribed.",

  metadata: {
    payerOrDeductor:
      "Life Insurance Company",
  },
},
{
  serialNumber: 35,

  withholdingCode:
    "INDIA_DTX_WHT_SPECIFIED_SENIOR_CITIZEN_BANK_PAYMENT",

  paymentNatureCode:
    "SPECIFIED_SENIOR_CITIZEN_BANK_PAYMENT",

  taxMechanism: "WITHHOLDING",

  challanCode: "1032",

  sectionReference: "392",

  subSectionReference: "392(3)",

  legacySectionReference: "194P",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Specified senior citizen covered under the notified bank scheme",

  category: "SALARY",

  residency: "RESIDENT",

  payerTypes: ["SPECIFIED_BANK"],

  payeeTypes: ["SENIOR_CITIZEN"],

  threshold: {
    strategy: "NONE",
    thresholdAmount: 0,
    aggregateAmount: null,
    currencyCode: "INR",
    description:
      "No separate threshold. Tax computed by the specified bank.",
  },

  rate: {
    strategy: "SLAB",
    ratePercent: null,
    description:
      "Tax computed as per applicable slab after eligible deductions",
  },

  returnForm: "24Q",

  statementType: "TDS",

  lowerCertificateAllowed: false,

  nilCertificateAllowed: false,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "Specified senior citizen scheme where the specified bank computes tax liability. Filing of return may not be required if statutory conditions are satisfied.",

  metadata: {
    payerOrDeductor:
      "Specified Bank",
  },
},
{
  serialNumber: 36,

  withholdingCode:
    "INDIA_DTX_WHT_BENEFIT_OR_PERQUISITE_IN_KIND",

  paymentNatureCode:
    "BENEFIT_OR_PERQUISITE_IN_KIND",

  taxMechanism: "WITHHOLDING",

  challanCode: "1034",

  sectionReference: "393",

  subSectionReference: "393(1)",

  legacySectionReference: "194R",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Benefit or perquisite provided wholly or partly in kind where tax is required to be paid before release of the benefit",

  category: "BENEFIT_OR_PERQUISITE",

  residency: "RESIDENT",

  payerTypes: ["SPECIFIED_PERSON"],

  payeeTypes: ["RESIDENT"],

  threshold: {
    strategy: "AGGREGATE",
    thresholdAmount: 20000,
    aggregateAmount: 20000,
    currencyCode: "INR",
    description:
      "Aggregate value exceeding ₹20,000 during the financial year",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 10,
    description: "10%",
  },

  returnForm: "26Q",

  statementType: "TDS",

  lowerCertificateAllowed: false,

  nilCertificateAllowed: false,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "Benefit or perquisite provided wholly or partly in kind. Tax must be ensured before releasing the benefit.",

  metadata: {
    payerOrDeductor: "Specified person",
    settlementType: "IN_KIND",
  },
},
{
  serialNumber: 37,

  withholdingCode:
    "INDIA_DTX_WHT_TRANSFER_OF_VIRTUAL_DIGITAL_ASSET_IN_KIND",

  paymentNatureCode:
    "VIRTUAL_DIGITAL_ASSET_TRANSFER_IN_KIND",

  taxMechanism: "WITHHOLDING",

  challanCode: "1038",

  sectionReference: "393",

  subSectionReference: "393(1)",

  legacySectionReference: "194S",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Transfer of virtual digital asset where consideration is wholly or partly in kind or cash is insufficient for deduction",

  category: "VIRTUAL_DIGITAL_ASSET",

  residency: "BOTH",

  payerTypes: ["ANY_PERSON"],

  payeeTypes: ["ALL"],

  threshold: {
    strategy: "AGGREGATE",
    thresholdAmount: 10000,
    aggregateAmount: 10000,
    currencyCode: "INR",
    description:
      "Aggregate consideration exceeding ₹10,000 during the financial year",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 1,
    description: "1%",
  },

  returnForm: "26Q",

  statementType: "TDS",

  lowerCertificateAllowed: false,

  nilCertificateAllowed: false,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "Transfer of virtual digital asset where consideration is wholly or partly in kind or cash available is insufficient for deduction.",

  metadata: {
    payerOrDeductor: "Any person",
    settlementType: "IN_KIND_OR_INSUFFICIENT_CASH",
  },
},
{
  serialNumber: 38,

  withholdingCode:
    "INDIA_DTX_WHT_WINNINGS_LOTTERY_CROSSWORD_GAMBLING_BETTING_IN_KIND",

  paymentNatureCode:
    "LOTTERY_WINNINGS_IN_KIND",

  taxMechanism: "WITHHOLDING",

  challanCode: "1059",

  sectionReference: "393",

  subSectionReference: "393(3)",

  legacySectionReference: "194B",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Winnings from lottery, crossword puzzle, card game, gambling, betting or any other game where winnings are wholly or partly in kind",

  category: "WINNINGS",

  residency: "BOTH",

  payerTypes: ["ANY_PERSON"],

  payeeTypes: ["ALL"],

  threshold: {
    strategy: "PER_TRANSACTION",
    thresholdAmount: 10000,
    perTransactionAmount: 10000,
    aggregateAmount: null,
    currencyCode: "INR",
    description:
      "₹10,000 per winning transaction",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 30,
    description: "30%",
  },

  returnForm: "26Q",

  statementType: "TDS",

  lowerCertificateAllowed: false,

  nilCertificateAllowed: false,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "Applies where winnings are wholly or partly in kind. Tax must be collected before releasing the prize.",

  metadata: {
    payerOrDeductor: "Any person",
    settlementType: "IN_KIND",
  },
},
{
  serialNumber: 39,

  withholdingCode:
    "INDIA_DTX_WHT_WINNINGS_ONLINE_GAMES_IN_KIND",

  paymentNatureCode:
    "ONLINE_GAMING_WINNINGS_IN_KIND",

  taxMechanism: "WITHHOLDING",

  challanCode: "1061",

  sectionReference: "393",

  subSectionReference: "393(3)",

  legacySectionReference: "194BA",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Net winnings from online games where winnings are wholly or partly in kind",

  category: "WINNINGS",

  residency: "BOTH",

  payerTypes: ["ONLINE_GAMING_INTERMEDIARY"],

  payeeTypes: ["PLAYER"],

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

  returnForm: "26Q",

  statementType: "TDS",

  lowerCertificateAllowed: false,

  nilCertificateAllowed: false,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "Applies where online gaming winnings are wholly or partly in kind or tax cannot be deducted from cash winnings.",

  metadata: {
    payerOrDeductor: "Online Gaming Intermediary",
    settlementType: "IN_KIND",
  },
},
{
  serialNumber: 40,

  withholdingCode:
    "INDIA_DTX_WHT_CASH_WITHDRAWAL_COOPERATIVE_SOCIETY",

  paymentNatureCode:
    "CASH_WITHDRAWAL_COOPERATIVE_SOCIETY",

  taxMechanism: "WITHHOLDING",

  challanCode: "1064",

  sectionReference: "393",

  subSectionReference: "393(1)",

  legacySectionReference: "194N",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Cash withdrawal by a co-operative society exceeding the prescribed threshold",

  category: "CASH_WITHDRAWAL",

  residency: "RESIDENT",

  payerTypes: ["COOPERATIVE_SOCIETY"],

  payeeTypes: ["ACCOUNT_HOLDER"],

  threshold: {
    strategy: "AGGREGATE",
    thresholdAmount: 30000000,
    aggregateAmount: 30000000,
    currencyCode: "INR",
    description:
      "Aggregate cash withdrawals exceeding ₹3,00,00,000 during the financial year",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 2,
    description:
      "2% (higher rate may apply in specified non-filer cases)",
  },

  returnForm: "26Q",

  statementType: "TDS",

  lowerCertificateAllowed: false,

  nilCertificateAllowed: false,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "Cash withdrawal by a co-operative society. Higher rates for specified non-filers should be determined by the rate engine rather than being hardcoded in legislative data.",

  metadata: {
    payerOrDeductor:
      "Co-operative Society",
    higherRateSupported: true,
    higherRateReason:
      "Specified non-filer provisions",
  },
},
];

