/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * commission.other.rule.ts
 *
 * Package:
 * DTX-026
 */

import {
  createSimpleWithholdingRule,
} from "./shared";

export const commissionOtherRule =
  createSimpleWithholdingRule({
    ruleCode:
      "INDIA_DIRECT_TAX_COMMISSION_OTHER_DTX_026",
    ruleName:
      "India Direct Tax - Commission / Brokerage Other Than Insurance",
    ruleFamily: "COMMISSION",
    category: "COMMISSION",
    paymentNatureCode:
      "COMMISSION_OTHER_THAN_INSURANCE",
    priority: 60,
    packageCode: "DTX-026",
    sectionReference: "393",
    matchedMessage:
      "Transaction classified as commission / brokerage other than insurance.",
    explanation: [
      "The transaction has been classified as commission or brokerage other than insurance.",
    ],
    legalBasis: [
      "Income-tax Act, 2025 - Section 393.",
    ],
    notes:
      "Commission or brokerage other than insurance.",
  });