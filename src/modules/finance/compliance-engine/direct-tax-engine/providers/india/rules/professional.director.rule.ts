/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * professional.director.rule.ts
 *
 * Package:
 * DTX-026
 */

import {
  createSimpleWithholdingRule,
} from "./shared";

export const directorRemunerationRule =
  createSimpleWithholdingRule({
    ruleCode:
      "INDIA_DIRECT_TAX_DIRECTOR_REMUNERATION_DTX_026",
    ruleName:
      "India Direct Tax - Director Remuneration / Fees / Commission",
    ruleFamily: "PROFESSIONAL_SERVICE",
    category: "PROFESSIONAL_SERVICE",
    paymentNatureCode:
      "DIRECTOR_REMUNERATION_FEES_COMMISSION",
    priority: 101,
    packageCode: "DTX-026",
    sectionReference: "393",
    matchedMessage:
      "Transaction classified as director remuneration / fees / commission.",
    explanation: [
      "The transaction has been classified as director remuneration, fees, or commission.",
    ],
    legalBasis: [
      "Income-tax Act, 2025 - Section 393.",
    ],
    notes:
      "Director remuneration / fees / commission.",
  });