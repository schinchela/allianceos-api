/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * rent.other.rule.ts
 *
 * Package:
 * DTX-026
 */

import {
  createSimpleWithholdingRule,
} from "./shared";

export const rentOtherRule =
  createSimpleWithholdingRule({
    ruleCode:
      "INDIA_DIRECT_TAX_RENT_OTHER_DTX_026",
    ruleName:
      "India Direct Tax - Rent Other Than Machinery / Plant / Equipment",
    ruleFamily: "RENT",
    category: "RENT",
    paymentNatureCode:
      "RENT_OTHER_THAN_MACHINERY_PLANT_EQUIPMENT",
    priority: 80,
    packageCode: "DTX-026",
    sectionReference: "393",
    matchedMessage:
      "Transaction classified as rent other than machinery / plant / equipment.",
    explanation: [
      "The transaction has been classified as rent other than machinery, plant, or equipment.",
    ],
    legalBasis: [
      "Income-tax Act, 2025 - Section 393.",
    ],
    notes:
      "Rent other than machinery / plant / equipment.",
  });