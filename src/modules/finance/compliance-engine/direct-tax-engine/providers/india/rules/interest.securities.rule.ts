/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * interest.securities.rule.ts
 *
 * Package:
 * DTX-026
 */

import {
  createSimpleWithholdingRule,
} from "./shared";

export const interestOnSecuritiesRule =
  createSimpleWithholdingRule({
    ruleCode:
      "INDIA_DIRECT_TAX_INTEREST_ON_SECURITIES_DTX_026",
    ruleName:
      "India Direct Tax - Interest on Securities",
    ruleFamily: "INTEREST",
    category: "INTEREST",
    paymentNatureCode:
      "INTEREST_ON_SECURITIES",
    priority: 71,
    packageCode: "DTX-026",
    sectionReference: "393",
    matchedMessage:
      "Transaction classified as interest on securities.",
    explanation: [
      "The transaction has been classified as interest on securities.",
    ],
    legalBasis: [
      "Income-tax Act, 2025 - Section 393.",
    ],
    notes:
      "Interest on securities.",
  });