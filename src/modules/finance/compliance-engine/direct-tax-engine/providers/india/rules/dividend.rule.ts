/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * dividend.rule.ts
 *
 * Package:
 * DTX-010
 */

import {
  createSimpleWithholdingRule,
} from "./shared";

export const dividendRule =
  createSimpleWithholdingRule({
    ruleCode:
      "INDIA_DIRECT_TAX_DIVIDEND_DTX_010",
    ruleName:
      "India Direct Tax - Dividend Classification Rule",
    ruleFamily: "DIVIDEND",
    category: "DIVIDEND",
    paymentNatureCode: "DIVIDEND",
    priority: 50,
    packageCode: "DTX-010",
    sectionReference: "393",
    matchedMessage:
      "Transaction classified as dividend.",
    explanation: [
      "The transaction has been classified as Dividend.",
      "This package determines withholding applicability only.",
    ],
    legalBasis: [
      "Income-tax Act, 2025 - Section 393.",
    ],
    notes:
      "Dividend classification rule. Determines withholding applicability only.",
  });