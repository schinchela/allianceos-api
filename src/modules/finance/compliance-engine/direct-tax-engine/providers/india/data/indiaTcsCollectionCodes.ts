/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * indiaTcsCollectionCodes.ts
 */

import type {
  IndiaDirectTaxWithholdingCode,
} from "./indiaDirectTaxWithholdingCodes";

export const indiaTcsCollectionCodes: IndiaDirectTaxWithholdingCode[] = [
{
  serialNumber: 61,

  withholdingCode:
    "INDIA_TCS_SALE_OF_ALCOHOLIC_LIQUOR",

  paymentNatureCode:
    "SALE_OF_ALCOHOLIC_LIQUOR",

  taxMechanism: "COLLECTION",

  challanCode: "1068",

  sectionReference: "394",

  subSectionReference: "394(1)",

  legacySectionReference: "206C-A",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Sale of alcoholic liquor for human consumption",

  category: "TCS",

  residency: "BOTH",

  payerTypes: ["SELLER"],

  payeeTypes: ["BUYER"],

  threshold: {
    strategy: "NONE",
    thresholdAmount: 0,
    aggregateAmount: null,
    currencyCode: "INR",
    description: "No threshold",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 2,
    description: "2%",
  },

  returnForm: "27EQ",

  statementType: "TCS",

  lowerCertificateAllowed: false,
  nilCertificateAllowed: false,
  panMandatory: true,
  tanMandatory: true,
  surchargeApplicable: false,
  cessApplicable: false,

  effectiveFrom: "2025-04-01",
  effectiveTo: null,

  notes:
    "TCS on sale of alcoholic liquor for human consumption.",

  metadata: {
    collector: "Seller",
    chapter: "TCS",
  },
},
{
  serialNumber: 62,

  withholdingCode:
    "INDIA_TCS_SALE_OF_TENDU_LEAVES",

  paymentNatureCode:
    "SALE_OF_TENDU_LEAVES",

  taxMechanism: "COLLECTION",

  challanCode: "1069",

  sectionReference: "394",

  subSectionReference: "394(1)",

  legacySectionReference: "206C-I",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Sale of tendu leaves",

  category: "FOREST_PRODUCE",

  residency: "BOTH",

  payerTypes: ["SELLER"],

  payeeTypes: ["BUYER"],

  threshold: {
    strategy: "NONE",
    thresholdAmount: 0,
    aggregateAmount: null,
    currencyCode: "INR",
    description: "No threshold",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 2,
    description: "2%",
  },

  returnForm: "27EQ",

  statementType: "TCS",

  lowerCertificateAllowed: false,
  nilCertificateAllowed: false,
  panMandatory: true,
  tanMandatory: true,
  surchargeApplicable: false,
  cessApplicable: false,

  effectiveFrom: "2025-04-01",
  effectiveTo: null,

  notes:
    "TCS on sale of tendu leaves.",

  metadata: {
    collector: "Seller",
    chapter: "TCS",
  },
},
{
  serialNumber: 63,

  withholdingCode:
    "INDIA_TCS_SALE_OF_TIMBER_FOREST_LEASE",

  paymentNatureCode:
    "SALE_OF_TIMBER_FOREST_LEASE",

  taxMechanism: "COLLECTION",

  challanCode: "1070",

  sectionReference: "394",

  subSectionReference: "394(1)",

  legacySectionReference: "206C-B",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Sale of timber obtained under a forest lease",

  category: "FOREST_PRODUCE",

  residency: "BOTH",

  payerTypes: ["SELLER"],

  payeeTypes: ["BUYER"],

  threshold: {
    strategy: "NONE",
    thresholdAmount: 0,
    aggregateAmount: null,
    currencyCode: "INR",
    description: "No threshold",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 2,
    description: "2%",
  },

  returnForm: "27EQ",

  statementType: "TCS",

  lowerCertificateAllowed: false,
  nilCertificateAllowed: false,
  panMandatory: true,
  tanMandatory: true,
  surchargeApplicable: false,
  cessApplicable: false,

  effectiveFrom: "2025-04-01",
  effectiveTo: null,

  notes:
    "TCS on sale of timber obtained under a forest lease.",

  metadata: {
    collector: "Seller",
    chapter: "TCS",
  },
},
{
  serialNumber: 64,

  withholdingCode:
    "INDIA_TCS_SALE_OF_TIMBER_OTHER_MODE",

  paymentNatureCode:
    "SALE_OF_TIMBER_OTHER_MODE",

  taxMechanism: "COLLECTION",

  challanCode: "1071",

  sectionReference: "394",

  subSectionReference: "394(1)",

  legacySectionReference: "206C-C",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Sale of timber obtained by any mode other than under a forest lease",

  category: "FOREST_PRODUCE",

  residency: "BOTH",

  payerTypes: ["SELLER"],

  payeeTypes: ["BUYER"],

  threshold: {
    strategy: "NONE",
    thresholdAmount: 0,
    aggregateAmount: null,
    currencyCode: "INR",
    description: "No threshold",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 2,
    description: "2%",
  },

  returnForm: "27EQ",

  statementType: "TCS",

  lowerCertificateAllowed: false,
  nilCertificateAllowed: false,
  panMandatory: true,
  tanMandatory: true,
  surchargeApplicable: false,
  cessApplicable: false,

  effectiveFrom: "2025-04-01",
  effectiveTo: null,

  notes:
    "TCS on sale of timber obtained by any mode other than forest lease.",

  metadata: {
    collector: "Seller",
    chapter: "TCS",
  },
},
{
  serialNumber: 65,

  withholdingCode:
    "INDIA_TCS_SALE_OF_OTHER_FOREST_PRODUCE",

  paymentNatureCode:
    "SALE_OF_OTHER_FOREST_PRODUCE",

  taxMechanism: "COLLECTION",

  challanCode: "1072",

  sectionReference: "394",

  subSectionReference: "394(1)",

  legacySectionReference: "206C-D",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Sale of any forest produce other than timber or tendu leaves",

  category: "FOREST_PRODUCE",

  residency: "BOTH",

  payerTypes: ["SELLER"],

  payeeTypes: ["BUYER"],

  threshold: {
    strategy: "NONE",
    thresholdAmount: 0,
    aggregateAmount: null,
    currencyCode: "INR",
    description: "No threshold",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 2,
    description: "2%",
  },

  returnForm: "27EQ",

  statementType: "TCS",

  lowerCertificateAllowed: false,

  nilCertificateAllowed: false,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "TCS on sale of forest produce other than timber and tendu leaves.",

  metadata: {
    collector: "Seller",
    chapter: "TCS",
  },
},
{
  serialNumber: 66,

  withholdingCode:
    "INDIA_TCS_SALE_OF_SCRAP",

  paymentNatureCode:
    "SALE_OF_SCRAP",

  taxMechanism: "COLLECTION",

  challanCode: "1073",

  sectionReference: "394",

  subSectionReference: "394(1)",

  legacySectionReference: "206C-E",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Sale of scrap",

  category: "TCS",

  residency: "BOTH",

  payerTypes: ["SELLER"],

  payeeTypes: ["BUYER"],

  threshold: {
    strategy: "NONE",
    thresholdAmount: 0,
    aggregateAmount: null,
    currencyCode: "INR",
    description: "No threshold",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 2,
    description: "2%",
  },

  returnForm: "27EQ",

  statementType: "TCS",

  lowerCertificateAllowed: false,

  nilCertificateAllowed: false,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "TCS on sale of scrap.",

  metadata: {
    collector: "Seller",
    chapter: "TCS",
  },
},
{
  serialNumber: 67,

  withholdingCode:
    "INDIA_TCS_SALE_OF_MINERALS",

  paymentNatureCode:
    "SALE_OF_MINERALS",

  taxMechanism: "COLLECTION",

  challanCode: "1074",

  sectionReference: "394",

  subSectionReference: "394(1)",

  legacySectionReference: "206C-F",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Sale of minerals including coal, lignite and iron ore",

  category: "MINERAL",

  residency: "BOTH",

  payerTypes: ["SELLER"],

  payeeTypes: ["BUYER"],

  threshold: {
    strategy: "NONE",
    thresholdAmount: 0,
    aggregateAmount: null,
    currencyCode: "INR",
    description: "No threshold",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 1,
    description: "1%",
  },

  returnForm: "27EQ",

  statementType: "TCS",

  lowerCertificateAllowed: false,

  nilCertificateAllowed: false,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "Collection on sale of minerals including coal, lignite and iron ore.",

  metadata: {
    collector: "Seller",
    chapter: "TCS",
  },
},
{
  serialNumber: 68,

  withholdingCode:
    "INDIA_TCS_SALE_OF_MOTOR_VEHICLE",

  paymentNatureCode:
    "SALE_OF_MOTOR_VEHICLE",

  taxMechanism: "COLLECTION",

  challanCode: "1075",

  sectionReference: "394",

  subSectionReference: "394(2)",

  legacySectionReference: "206C(1F)",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Sale of motor vehicle exceeding the prescribed value",

  category: "MOTOR_VEHICLE",

  residency: "BOTH",

  payerTypes: ["SELLER"],

  payeeTypes: ["BUYER"],

  threshold: {
    strategy: "PER_TRANSACTION",
    thresholdAmount: 1000000,
    perTransactionAmount: 1000000,
    aggregateAmount: null,
    currencyCode: "INR",
    description:
      "Sale consideration exceeding ₹10,00,000 per vehicle",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 1,
    description: "1%",
  },

  returnForm: "27EQ",

  statementType: "TCS",

  lowerCertificateAllowed: false,

  nilCertificateAllowed: false,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "TCS on sale of motor vehicle exceeding ₹10 lakh.",

  metadata: {
    collector: "Seller",
    chapter: "TCS",
  },
},
{
  serialNumber: 69,

  withholdingCode:
    "INDIA_TCS_SALE_OF_WRIST_WATCH",

  paymentNatureCode:
    "SALE_OF_WRIST_WATCH",

  taxMechanism: "COLLECTION",

  challanCode: "1076",

  sectionReference: "394",

  subSectionReference: "394(2)",

  legacySectionReference: null,

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Sale of specified luxury goods - wrist watch",

  category: "TCS",

  residency: "BOTH",

  payerTypes: ["SELLER"],

  payeeTypes: ["BUYER"],

  threshold: {
    strategy: "PER_TRANSACTION",
    thresholdAmount: 1000000,
    perTransactionAmount: 1000000,
    aggregateAmount: null,
    currencyCode: "INR",
    description:
      "Specified luxury goods exceeding the prescribed value",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 1,
    description: "1%",
  },

  returnForm: "27EQ",

  statementType: "TCS",

  lowerCertificateAllowed: false,

  nilCertificateAllowed: false,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "TCS on sale of specified luxury goods - wrist watch.",

  metadata: {
    collector: "Seller",
    chapter: "TCS",
    specifiedGoods: true,
  },
},
{
  serialNumber: 70,

  withholdingCode:
    "INDIA_TCS_SALE_OF_ART_PIECE",

  paymentNatureCode:
    "SALE_OF_ART_PIECE",

  taxMechanism: "COLLECTION",

  challanCode: "1077",

  sectionReference: "394",

  subSectionReference: "394(2)",

  legacySectionReference: null,

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Sale of specified luxury goods - art piece such as antiques, paintings and sculptures",

  category: "TCS",

  residency: "BOTH",

  payerTypes: ["SELLER"],

  payeeTypes: ["BUYER"],

  threshold: {
    strategy: "PER_TRANSACTION",
    thresholdAmount: 1000000,
    perTransactionAmount: 1000000,
    aggregateAmount: null,
    currencyCode: "INR",
    description:
      "Specified luxury goods exceeding the prescribed value",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 1,
    description: "1%",
  },

  returnForm: "27EQ",

  statementType: "TCS",

  lowerCertificateAllowed: false,

  nilCertificateAllowed: false,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "TCS on sale of specified luxury goods - art pieces.",

  metadata: {
    collector: "Seller",
    chapter: "TCS",
    specifiedGoods: true,
  },
},
{
  serialNumber: 71,

  withholdingCode:
    "INDIA_TCS_SALE_OF_COLLECTIBLES",

  paymentNatureCode:
    "SALE_OF_COLLECTIBLES",

  taxMechanism: "COLLECTION",

  challanCode: "1078",

  sectionReference: "394",

  subSectionReference: "394(1)",

  legacySectionReference: null,

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Sale of specified luxury goods - collectibles such as coins and stamps",

  category: "TCS",

  residency: "BOTH",

  payerTypes: ["SELLER"],

  payeeTypes: ["BUYER"],

  threshold: {
    strategy: "PER_TRANSACTION",
    thresholdAmount: 1000000,
    perTransactionAmount: 1000000,
    aggregateAmount: null,
    currencyCode: "INR",
    description:
      "Specified luxury goods exceeding the prescribed value",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 1,
    description: "1%",
  },

  returnForm: "27EQ",

  statementType: "TCS",

  lowerCertificateAllowed: false,

  nilCertificateAllowed: false,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "TCS on sale of specified luxury goods - collectibles.",

  metadata: {
    collector: "Seller",
    chapter: "TCS",
    specifiedGoods: true,
  },
},
{
  serialNumber: 72,

  withholdingCode:
    "INDIA_TCS_SALE_OF_YACHT_HELICOPTER",

  paymentNatureCode:
    "SALE_OF_YACHT_HELICOPTER",

  taxMechanism: "COLLECTION",

  challanCode: "1079",

  sectionReference: "394",

  subSectionReference: "394(1)",

  legacySectionReference: null,

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Sale of specified luxury goods - yacht, rowing boat, canoe or helicopter",

  category: "TCS",

  residency: "BOTH",

  payerTypes: ["SELLER"],

  payeeTypes: ["BUYER"],

  threshold: {
    strategy: "PER_TRANSACTION",
    thresholdAmount: 1000000,
    perTransactionAmount: 1000000,
    aggregateAmount: null,
    currencyCode: "INR",
    description:
      "Specified luxury goods exceeding the prescribed value",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 1,
    description: "1%",
  },

  returnForm: "27EQ",

  statementType: "TCS",

  lowerCertificateAllowed: false,

  nilCertificateAllowed: false,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "TCS on sale of specified luxury goods - yacht, rowing boat, canoe or helicopter.",

  metadata: {
    collector: "Seller",
    chapter: "TCS",
    specifiedGoods: true,
  },
},
{
  serialNumber: 73,

  withholdingCode:
    "INDIA_TCS_SALE_OF_PAIR_OF_SUNGLASSES",

  paymentNatureCode:
    "SALE_OF_PAIR_OF_SUNGLASSES",

  taxMechanism: "COLLECTION",

  challanCode: "1080",

  sectionReference: "394",

  subSectionReference: "394(1)",

  legacySectionReference: null,

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Sale of specified luxury goods - pair of sunglasses",

  category: "TCS",

  residency: "BOTH",

  payerTypes: ["SELLER"],

  payeeTypes: ["BUYER"],

  threshold: {
    strategy: "PER_TRANSACTION",
    thresholdAmount: 1000000,
    perTransactionAmount: 1000000,
    aggregateAmount: null,
    currencyCode: "INR",
    description:
      "Specified luxury goods exceeding ₹10,00,000",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 1,
    description: "1%",
  },

  returnForm: "27EQ",

  statementType: "TCS",

  lowerCertificateAllowed: false,

  nilCertificateAllowed: false,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "TCS on sale of specified luxury goods - pair of sunglasses.",

  metadata: {
    collector: "Seller",
    chapter: "TCS",
    specifiedGoods: true,
  },
},
{
  serialNumber: 74,

  withholdingCode:
    "INDIA_TCS_SALE_OF_HANDBAG_PURSE",

  paymentNatureCode:
    "SALE_OF_HANDBAG_PURSE",

  taxMechanism: "COLLECTION",

  challanCode: "1081",

  sectionReference: "394",

  subSectionReference: "394(1)",

  legacySectionReference: null,

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Sale of specified luxury goods - handbag or purse",

  category: "TCS",

  residency: "BOTH",

  payerTypes: ["SELLER"],

  payeeTypes: ["BUYER"],

  threshold: {
    strategy: "PER_TRANSACTION",
    thresholdAmount: 1000000,
    perTransactionAmount: 1000000,
    aggregateAmount: null,
    currencyCode: "INR",
    description:
      "Specified luxury goods exceeding ₹10,00,000",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 1,
    description: "1%",
  },

  returnForm: "27EQ",

  statementType: "TCS",

  lowerCertificateAllowed: false,

  nilCertificateAllowed: false,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "TCS on sale of specified luxury goods - handbag or purse.",

  metadata: {
    collector: "Seller",
    chapter: "TCS",
    specifiedGoods: true,
  },
},
{
  serialNumber: 75,

  withholdingCode:
    "INDIA_TCS_SALE_OF_PAIR_OF_SHOES",

  paymentNatureCode:
    "SALE_OF_PAIR_OF_SHOES",

  taxMechanism: "COLLECTION",

  challanCode: "1082",

  sectionReference: "394",

  subSectionReference: "394(1)",

  legacySectionReference: null,

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Sale of specified luxury goods - pair of shoes",

  category: "TCS",

  residency: "BOTH",

  payerTypes: ["SELLER"],

  payeeTypes: ["BUYER"],

  threshold: {
    strategy: "PER_TRANSACTION",
    thresholdAmount: 1000000,
    perTransactionAmount: 1000000,
    aggregateAmount: null,
    currencyCode: "INR",
    description:
      "Specified luxury goods exceeding ₹10,00,000",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 1,
    description: "1%",
  },

  returnForm: "27EQ",

  statementType: "TCS",

  lowerCertificateAllowed: false,

  nilCertificateAllowed: false,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "TCS on sale of specified luxury goods - pair of shoes.",

  metadata: {
    collector: "Seller",
    chapter: "TCS",
    specifiedGoods: true,
  },
},
{
  serialNumber: 76,

  withholdingCode:
    "INDIA_TCS_SALE_OF_SPORTSWEAR_AND_EQUIPMENT",

  paymentNatureCode:
    "SALE_OF_SPORTSWEAR_AND_EQUIPMENT",

  taxMechanism: "COLLECTION",

  challanCode: "1083",

  sectionReference: "394",

  subSectionReference: "394(1)",

  legacySectionReference: null,

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Sale of specified luxury goods - sportswear and sports equipment",

  category: "TCS",

  residency: "BOTH",

  payerTypes: ["SELLER"],

  payeeTypes: ["BUYER"],

  threshold: {
    strategy: "PER_TRANSACTION",
    thresholdAmount: 1000000,
    perTransactionAmount: 1000000,
    aggregateAmount: null,
    currencyCode: "INR",
    description:
      "Specified luxury goods exceeding ₹10,00,000",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 1,
    description: "1%",
  },

  returnForm: "27EQ",

  statementType: "TCS",

  lowerCertificateAllowed: false,

  nilCertificateAllowed: false,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "TCS on sale of specified luxury goods - sportswear and sports equipment.",

  metadata: {
    collector: "Seller",
    chapter: "TCS",
    specifiedGoods: true,
  },
},
{
  serialNumber: 77,

  withholdingCode:
    "INDIA_TCS_SALE_OF_HORSE_FOR_RACING_POLO",

  paymentNatureCode:
    "SALE_OF_HORSE_FOR_RACING_POLO",

  taxMechanism: "COLLECTION",

  challanCode: "1084",

  sectionReference: "394",

  subSectionReference: "394(1)",

  legacySectionReference: null,

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Sale of specified luxury goods - horse for horse racing or polo",

  category: "TCS",

  residency: "BOTH",

  payerTypes: ["SELLER"],

  payeeTypes: ["BUYER"],

  threshold: {
    strategy: "PER_TRANSACTION",
    thresholdAmount: 1000000,
    perTransactionAmount: 1000000,
    aggregateAmount: null,
    currencyCode: "INR",
    description:
      "Specified luxury goods exceeding ₹10,00,000",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 1,
    description: "1%",
  },

  returnForm: "27EQ",

  statementType: "TCS",

  lowerCertificateAllowed: false,

  nilCertificateAllowed: false,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "TCS on sale of specified luxury goods - horse for racing or polo.",

  metadata: {
    collector: "Seller",
    chapter: "TCS",
    specifiedGoods: true,
  },
},
{
  serialNumber: 78,

  withholdingCode:
    "INDIA_TCS_SALE_OF_LUXURY_GOODS_OTHER",

  paymentNatureCode:
    "SALE_OF_LUXURY_GOODS_OTHER",

  taxMechanism: "COLLECTION",

  challanCode: "1085",

  sectionReference: "394",

  subSectionReference: "394(1)",

  legacySectionReference: null,

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Sale of any other notified specified luxury goods",

  category: "TCS",

  residency: "BOTH",

  payerTypes: ["SELLER"],

  payeeTypes: ["BUYER"],

  threshold: {
    strategy: "PER_TRANSACTION",
    thresholdAmount: 1000000,
    perTransactionAmount: 1000000,
    aggregateAmount: null,
    currencyCode: "INR",
    description:
      "Specified luxury goods exceeding ₹10,00,000",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 1,
    description: "1%",
  },

  returnForm: "27EQ",

  statementType: "TCS",

  lowerCertificateAllowed: false,

  nilCertificateAllowed: false,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "Residual category for any other luxury goods notified under the Act.",

  metadata: {
    collector: "Seller",
    chapter: "TCS",
    specifiedGoods: true,
  },
},
{
  serialNumber: 79,

  withholdingCode:
    "INDIA_TCS_LRS_EDUCATION_MEDICAL_REMITTANCE",

  paymentNatureCode:
    "LRS_EDUCATION_MEDICAL_REMITTANCE",

  taxMechanism: "COLLECTION",

  challanCode: "1086",

  sectionReference: "394",

  subSectionReference: "394(1)",

  legacySectionReference: "206C-T",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Remittance under Liberalised Remittance Scheme for education or medical treatment exceeding threshold",

  category: "REMITTANCE",

  residency: "BOTH",

  payerTypes: ["AUTHORIZED_DEALER"],

  payeeTypes: ["REMITTER"],

  threshold: {
    strategy: "EXCESS_OVER_THRESHOLD",
    thresholdAmount: 1000000,
    aggregateAmount: 1000000,
    currencyCode: "INR",
    description: "Amount exceeding ₹10,00,000",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 2,
    description: "2%",
  },

  returnForm: "27EQ",
  statementType: "TCS",

  lowerCertificateAllowed: false,
  nilCertificateAllowed: false,
  panMandatory: true,
  tanMandatory: true,
  surchargeApplicable: false,
  cessApplicable: false,

  effectiveFrom: "2025-04-01",
  effectiveTo: null,

  notes:
    "TCS on LRS remittance for education or medical treatment above ₹10 lakh.",

  metadata: {
    collector: "Authorized Dealer",
    chapter: "TCS",
  },
},
{
  serialNumber: 80,

  withholdingCode:
    "INDIA_TCS_LRS_OTHER_REMITTANCE",

  paymentNatureCode:
    "LRS_OTHER_REMITTANCE",

  taxMechanism: "COLLECTION",

  challanCode: "1087",

  sectionReference: "394",

  subSectionReference: "394(1)",

  legacySectionReference: "206C-Q",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Remittance under Liberalised Remittance Scheme for purposes other than education or medical treatment exceeding threshold",

  category: "REMITTANCE",

  residency: "BOTH",

  payerTypes: ["AUTHORIZED_DEALER"],

  payeeTypes: ["REMITTER"],

  threshold: {
    strategy: "EXCESS_OVER_THRESHOLD",
    thresholdAmount: 1000000,
    aggregateAmount: 1000000,
    currencyCode: "INR",
    description: "Amount exceeding ₹10,00,000",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 20,
    description: "20%",
  },

  returnForm: "27EQ",
  statementType: "TCS",

  lowerCertificateAllowed: false,
  nilCertificateAllowed: false,
  panMandatory: true,
  tanMandatory: true,
  surchargeApplicable: false,
  cessApplicable: false,

  effectiveFrom: "2025-04-01",
  effectiveTo: null,

  notes:
    "TCS on LRS remittance other than education or medical treatment above ₹10 lakh.",

  metadata: {
    collector: "Authorized Dealer",
    chapter: "TCS",
  },
},
{
  serialNumber: 81,

  withholdingCode:
    "INDIA_TCS_OVERSEAS_TOUR_PACKAGE_UPTO_10_LAKH",

  paymentNatureCode:
    "OVERSEAS_TOUR_PACKAGE_UPTO_10_LAKH",

  taxMechanism: "COLLECTION",

  challanCode: "1088",

  sectionReference: "394",

  subSectionReference: "394(1)",

  legacySectionReference: "206C-O",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Sale of overseas tour programme package up to ₹10,00,000",

  category: "TOUR_PACKAGE",

  residency: "BOTH",

  payerTypes: ["SELLER_OF_OVERSEAS_TOUR_PACKAGE"],

  payeeTypes: ["BUYER"],

  threshold: {
    strategy: "PER_TRANSACTION",
    thresholdAmount: 1000000,
    perTransactionAmount: 1000000,
    aggregateAmount: null,
    currencyCode: "INR",
    description:
      "Amount or aggregate of amounts up to ₹10,00,000",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 2,
    description: "2%",
  },

  returnForm: "27EQ",

  statementType: "TCS",

  lowerCertificateAllowed: false,

  nilCertificateAllowed: false,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "TCS on overseas tour programme package where amount or aggregate does not exceed ₹10 lakh.",

  metadata: {
    collector: "Seller of overseas tour programme package",
    chapter: "TCS",
  },
},
{
  serialNumber: 82,

  withholdingCode:
    "INDIA_TCS_OVERSEAS_TOUR_PACKAGE_ABOVE_10_LAKH",

  paymentNatureCode:
    "OVERSEAS_TOUR_PACKAGE_ABOVE_10_LAKH",

  taxMechanism: "COLLECTION",

  challanCode: "1089",

  sectionReference: "394",

  subSectionReference: "394(1)",

  legacySectionReference: "206C-O",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Sale of overseas tour programme package above ₹10,00,000",

  category: "TOUR_PACKAGE",

  residency: "BOTH",

  payerTypes: ["SELLER_OF_OVERSEAS_TOUR_PACKAGE"],

  payeeTypes: ["BUYER"],

  threshold: {
    strategy: "EXCESS_OVER_THRESHOLD",
    thresholdAmount: 1000000,
    aggregateAmount: 1000000,
    currencyCode: "INR",
    description:
      "Amount or aggregate of amounts above ₹10,00,000",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 2,
    description: "2%",
  },

  returnForm: "27EQ",

  statementType: "TCS",

  lowerCertificateAllowed: false,

  nilCertificateAllowed: false,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "TCS on overseas tour programme package where amount or aggregate exceeds ₹10 lakh.",

  metadata: {
    collector: "Seller of overseas tour programme package",
    chapter: "TCS",
  },
},
{
  serialNumber: 83,

  withholdingCode:
    "INDIA_TCS_PARKING_LOT_LEASE",

  paymentNatureCode:
    "PARKING_LOT",

  taxMechanism: "COLLECTION",

  challanCode: "1090",

  sectionReference: "394",

  subSectionReference: "394(2)",

  legacySectionReference: "206C(1C)",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Grant of lease or licence of parking lot",

  category: "TCS",

  residency: "BOTH",

  payerTypes: ["LESSOR"],

  payeeTypes: ["LICENSEE"],

  threshold: {
    strategy: "NONE",
    thresholdAmount: 0,
    aggregateAmount: null,
    currencyCode: "INR",
    description: "No threshold",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 2,
    description: "2%",
  },

  returnForm: "27EQ",

  statementType: "TCS",

  lowerCertificateAllowed: false,

  nilCertificateAllowed: false,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "Collection at source on grant of lease or licence of parking lot.",

  metadata: {
    collector: "Lessor",
    chapter: "TCS",
  },
},
{
  serialNumber: 84,

  withholdingCode:
    "INDIA_TCS_TOLL_PLAZA_LEASE",

  paymentNatureCode:
    "TOLL_PLAZA",

  taxMechanism: "COLLECTION",

  challanCode: "1091",

  sectionReference: "394",

  subSectionReference: "394(2)",

  legacySectionReference: "206C(1C)",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Grant of lease or licence of toll plaza",

  category: "TCS",

  residency: "BOTH",

  payerTypes: ["LESSOR"],

  payeeTypes: ["LICENSEE"],

  threshold: {
    strategy: "NONE",
    thresholdAmount: 0,
    aggregateAmount: null,
    currencyCode: "INR",
    description: "No threshold",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 2,
    description: "2%",
  },

  returnForm: "27EQ",

  statementType: "TCS",

  lowerCertificateAllowed: false,

  nilCertificateAllowed: false,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "Collection at source on grant of lease or licence of toll plaza.",

  metadata: {
    collector: "Lessor",
    chapter: "TCS",
  },
},
{
  serialNumber: 85,

  withholdingCode:
    "INDIA_TCS_MINE_QUARRY_LEASE",

  paymentNatureCode:
    "MINING_QUARRY",

  taxMechanism: "COLLECTION",

  challanCode: "1092",

  sectionReference: "394",

  subSectionReference: "394(2)",

  legacySectionReference: "206C(1C)",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Grant of lease or licence of mine or quarry",

  category: "MINERAL",

  residency: "BOTH",

  payerTypes: ["LESSOR"],

  payeeTypes: ["LICENSEE"],

  threshold: {
    strategy: "NONE",
    thresholdAmount: 0,
    aggregateAmount: null,
    currencyCode: "INR",
    description: "No threshold",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 2,
    description: "2%",
  },

  returnForm: "27EQ",

  statementType: "TCS",

  lowerCertificateAllowed: false,

  nilCertificateAllowed: false,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "Collection at source on grant of lease or licence of mine or quarry.",

  metadata: {
    collector: "Lessor",
    chapter: "TCS",
  },
},
{
  serialNumber: 86,

  withholdingCode:
    "INDIA_TCS_SALE_OF_GOODS",

  paymentNatureCode:
    "SALE_OF_GOODS_TCS",

  taxMechanism: "COLLECTION",

  challanCode: "1095",

  sectionReference: "394",

  subSectionReference: "394(3)",

  legacySectionReference: "206C(1H)",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Sale of goods exceeding the prescribed threshold",

  category: "SALE_OF_GOODS",

  residency: "BOTH",

  payerTypes: ["SELLER"],

  payeeTypes: ["BUYER"],

  threshold: {
    strategy: "EXCESS_OVER_THRESHOLD",
    thresholdAmount: 5000000,
    aggregateAmount: 5000000,
    currencyCode: "INR",
    description:
      "Consideration received exceeding ₹50,00,000 in a financial year",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 0.1,
    description: "0.1%",
  },

  returnForm: "27EQ",

  statementType: "TCS",

  lowerCertificateAllowed: false,

  nilCertificateAllowed: false,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "TCS collectible on receipt of consideration exceeding ₹50 lakh from a buyer, subject to statutory exclusions.",

  metadata: {
    collector: "Seller",
    chapter: "TCS",
    collectionBasis: "Receipt",
  },
},
{
  serialNumber: 87,

  withholdingCode:
    "INDIA_TCS_ECOMMERCE_OPERATOR",

  paymentNatureCode:
    "ECOMMERCE_OPERATOR",

  taxMechanism: "COLLECTION",

  challanCode: "1096",

  sectionReference: "394",

  subSectionReference: "394(3)",

  legacySectionReference: "206C(1I)",

  financeAct: "Income-tax Act, 2025",

  legislativeDefinition:
    "Collection by e-commerce operator from participants through digital or electronic facility",

  category: "TCS",

  residency: "BOTH",

  payerTypes: ["ECOMMERCE_OPERATOR"],

  payeeTypes: ["ECOMMERCE_PARTICIPANT"],

  threshold: {
    strategy: "NONE",
    thresholdAmount: 0,
    aggregateAmount: null,
    currencyCode: "INR",
    description: "As prescribed under the Act",
  },

  rate: {
    strategy: "FIXED",
    ratePercent: 1,
    description: "1%",
  },

  returnForm: "27EQ",

  statementType: "TCS",

  lowerCertificateAllowed: false,

  nilCertificateAllowed: false,

  panMandatory: true,

  tanMandatory: true,

  surchargeApplicable: false,

  cessApplicable: false,

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  notes:
    "Collection by e-commerce operator from e-commerce participants.",

  metadata: {
    collector: "E-Commerce Operator",
    chapter: "TCS",
  },
},
];