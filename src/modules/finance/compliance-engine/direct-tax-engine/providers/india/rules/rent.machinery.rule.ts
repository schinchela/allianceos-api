/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * rent.machinery.rule.ts
 *
 * Package:
 * DTX-026
 */

import {
  createSimpleWithholdingRule,
} from "./shared";

export const rentMachineryRule =
  createSimpleWithholdingRule({
    ruleCode:
      "INDIA_DIRECT_TAX_RENT_MACHINERY_DTX_026",
    ruleName:
      "India Direct Tax - Rent on Machinery / Plant / Equipment",
    ruleFamily: "RENT",
    category: "RENT",
    paymentNatureCode:
      "RENT_MACHINERY_PLANT_EQUIPMENT",
    priority: 81,
    packageCode: "DTX-026",
    sectionReference: "393",
    matchedMessage:
      "Transaction classified as rent on machinery / plant / equipment.",
    explanation: [
      "The transaction has been classified as rent on machinery, plant, or equipment.",
    ],
    legalBasis: [
      "Income-tax Act, 2025 - Section 393.",
    ],
    notes:
      "Rent on machinery / plant / equipment.",
  });