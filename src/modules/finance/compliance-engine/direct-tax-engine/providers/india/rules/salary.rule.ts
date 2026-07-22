/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * salary.rule.ts
 *
 * Package:
 * DTX-011
 */

import {
  createSimpleWithholdingRule,
} from "./shared";

export const salaryRule =
  createSimpleWithholdingRule({
    ruleCode:
      "INDIA_DIRECT_TAX_SALARY_DTX_011",
    ruleName:
      "India Direct Tax - Salary Classification Rule",
    ruleFamily: "SALARY",
    category: "SALARY",
    paymentNatureCode: "SALARY",
    priority: 40,
    packageCode: "DTX-011",
    sectionReference: "393",
    matchedMessage:
      "Transaction classified as salary.",
    explanation: [
      "The transaction has been classified as Salary.",
      "This package determines withholding applicability only.",
    ],
    legalBasis: [
      "Income-tax Act, 2025 - Section 393.",
    ],
    notes:
      "Salary classification rule. Determines withholding applicability only.",
  });