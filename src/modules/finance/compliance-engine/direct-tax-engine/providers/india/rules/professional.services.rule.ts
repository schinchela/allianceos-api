/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * professional.services.rule.ts
 *
 * Package:
 * DTX-026
 */

import {
  createSimpleWithholdingRule,
} from "./shared";

export const professionalServicesRule =
  createSimpleWithholdingRule({
    ruleCode:
      "INDIA_DIRECT_TAX_PROFESSIONAL_SERVICES_DTX_026",
    ruleName:
      "India Direct Tax - Professional Services",
    ruleFamily: "PROFESSIONAL_SERVICE",
    category: "PROFESSIONAL_SERVICE",
    paymentNatureCode: "PROFESSIONAL_SERVICES",
    priority: 103,
    packageCode: "DTX-026",
    sectionReference: "393",
    matchedMessage:
      "Transaction classified as professional services.",
    explanation: [
      "The transaction has been classified as fees for professional services.",
    ],
    legalBasis: [
      "Income-tax Act, 2025 - Section 393.",
    ],
    notes:
      "Professional services.",
  });