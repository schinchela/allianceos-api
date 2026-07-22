/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * contract.other.rule.ts
 *
 * Package:
 * DTX-026
 */

import {
  createSimpleWithholdingRule,
} from "./shared";

export const contractOtherRule =
  createSimpleWithholdingRule({
    ruleCode:
      "INDIA_DIRECT_TAX_CONTRACT_OTHER_DTX_026",

    ruleName:
      "India Direct Tax - Contract Payment (Other than Individual/HUF)",

    ruleFamily: "CONTRACT",

    category: "CONTRACT",

    paymentNatureCode:
      "CONTRACT_OTHER_THAN_INDIVIDUAL_HUF",

    priority: 90,

    packageCode: "DTX-026",

    sectionReference: "393",

    matchedMessage:
      "Transaction classified as contract payment (Other than Individual/HUF).",

    explanation: [
      "The transaction has been classified as a contract payment to a person other than an Individual/HUF.",
      "This package determines withholding applicability only.",
    ],

    legalBasis: [
      "Income-tax Act, 2025 - Section 393.",
    ],

    notes:
      "Contract payment made to a contractor other than Individual/HUF.",
  });