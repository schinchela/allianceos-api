/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * contract.individualHuf.rule.ts
 *
 * Package:
 * DTX-026
 */

import {
  createSimpleWithholdingRule,
} from "./shared";

export const contractIndividualHufRule =
  createSimpleWithholdingRule({
    ruleCode:
      "INDIA_DIRECT_TAX_CONTRACT_INDIVIDUAL_HUF_DTX_026",

    ruleName:
      "India Direct Tax - Contract Payment (Individual/HUF)",

    ruleFamily: "CONTRACT",

    category: "CONTRACT",

    paymentNatureCode:
      "CONTRACT_INDIVIDUAL_HUF",

    priority: 91,

    packageCode: "DTX-026",

    sectionReference: "393",

    matchedMessage:
      "Transaction classified as contract payment (Individual/HUF).",

    explanation: [
      "The transaction has been classified as a contract payment to an Individual/HUF.",
      "This package determines withholding applicability only.",
    ],

    legalBasis: [
      "Income-tax Act, 2025 - Section 393.",
    ],

    notes:
      "Contract payment made to Individual/HUF.",
  });