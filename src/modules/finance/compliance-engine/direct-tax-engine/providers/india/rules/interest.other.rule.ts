/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * interest.other.rule.ts
 *
 * Package:
 * DTX-026
 */

import {
  createSimpleWithholdingRule,
} from "./shared";

export const interestOtherRule =
  createSimpleWithholdingRule({
    ruleCode:
      "INDIA_DIRECT_TAX_INTEREST_OTHER_DTX_026",
    ruleName:
      "India Direct Tax - Interest Other Than Securities",
    ruleFamily: "INTEREST",
    category: "INTEREST",
    paymentNatureCode:
      "INTEREST_OTHER_THAN_SECURITIES_SPECIFIED_RECIPIENT",
    priority: 70,
    packageCode: "DTX-026",
    sectionReference: "393",
    matchedMessage:
      "Transaction classified as interest other than securities.",
    explanation: [
      "The transaction has been classified as interest other than securities.",
    ],
    legalBasis: [
      "Income-tax Act, 2025 - Section 393.",
    ],
    notes:
      "Interest other than securities.",
  });