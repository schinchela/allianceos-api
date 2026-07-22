/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * professional.technical.rule.ts
 *
 * Package:
 * DTX-026
 */

import {
  createSimpleWithholdingRule,
} from "./shared";

export const technicalServicesRule =
  createSimpleWithholdingRule({
    ruleCode:
      "INDIA_DIRECT_TAX_TECHNICAL_SERVICES_DTX_026",
    ruleName:
      "India Direct Tax - Technical Services / Royalty / Call Centre",
    ruleFamily: "PROFESSIONAL_SERVICE",
    category: "PROFESSIONAL_SERVICE",
    paymentNatureCode: "TECHNICAL_SERVICES",
    priority: 102,
    packageCode: "DTX-026",
    sectionReference: "393",
    matchedMessage:
      "Transaction classified as technical services / royalty / call centre.",
    explanation: [
      "The transaction has been classified as technical services / royalty / call centre.",
    ],
    legalBasis: [
      "Income-tax Act, 2025 - Section 393.",
    ],
    notes:
      "Technical services / royalty / call centre.",
  });