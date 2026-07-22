/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * commission.insurance.rule.ts
 *
 * Package:
 * DTX-026
 */

import {
  createSimpleWithholdingRule,
} from "./shared";

export const commissionInsuranceRule =
  createSimpleWithholdingRule({
    ruleCode:
      "INDIA_DIRECT_TAX_COMMISSION_INSURANCE_DTX_026",
    ruleName:
      "India Direct Tax - Insurance Commission / Brokerage",
    ruleFamily: "COMMISSION",
    category: "COMMISSION",
    paymentNatureCode:
      "COMMISSION_INSURANCE",
    priority: 61,
    packageCode: "DTX-026",
    sectionReference: "393",
    matchedMessage:
      "Transaction classified as insurance commission / brokerage.",
    explanation: [
      "The transaction has been classified as insurance commission or brokerage.",
    ],
    legalBasis: [
      "Income-tax Act, 2025 - Section 393.",
    ],
    notes:
      "Insurance commission or brokerage.",
  });