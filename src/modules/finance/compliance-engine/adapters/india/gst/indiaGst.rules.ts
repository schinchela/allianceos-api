import {
  complianceLawRegistry,
  type ComplianceLaw,
} from "../../../registry/law.registry";

import {
  complianceRuleRegistry,
  type ComplianceRule,
} from "../../../registry/rule.registry";

const indiaGstLaw2017: ComplianceLaw = {
  lawCode: "INDIA_GST",
  lawName: "Goods and Services Tax",
  countryCode: "IN",
  version: "2017",
  effectiveFrom: "2017-07-01",
  effectiveTo: null,
  domains: ["INDIRECT_TAX", "E_INVOICE", "E_WAY_BILL", "STATUTORY_RETURN"],
  enabled: true,
  metadata: {
    description: "India GST law pack.",
  },
};

const gstRules: ComplianceRule[] = [
  {
    ruleCode: "INDIA_GST_STANDARD_RATE",
    ruleName: "India GST Standard Rate",
    countryCode: "IN",
    lawCode: "INDIA_GST",
    lawVersion: "2017",
    domain: "INDIRECT_TAX",
    kind: "CALCULATION",
    module: "RATE_DETERMINATION",
    transactionTypes: ["SALES", "PURCHASE", "CREDIT_NOTE", "DEBIT_NOTE"],
    effectiveFrom: "2017-07-01",
    effectiveTo: null,
    priority: 100,
    enabled: true,
    config: {
      defaultRate: 18,
      components: {
        intraState: ["CGST", "SGST"],
        interState: ["IGST"],
      },
    },
  },
  {
    ruleCode: "INDIA_GST_PLACE_OF_SUPPLY",
    ruleName: "India GST Place of Supply",
    countryCode: "IN",
    lawCode: "INDIA_GST",
    lawVersion: "2017",
    domain: "INDIRECT_TAX",
    kind: "CALCULATION",
    module: "PLACE_OF_SUPPLY",
    transactionTypes: ["SALES", "PURCHASE", "CREDIT_NOTE", "DEBIT_NOTE"],
    effectiveFrom: "2017-07-01",
    effectiveTo: null,
    priority: 200,
    enabled: true,
    config: {
      intraStateWhenSourceEqualsDestination: true,
    },
  },
];

export function registerIndiaGstRules(): void {
  complianceLawRegistry.register(indiaGstLaw2017);

  for (const rule of gstRules) {
    complianceRuleRegistry.register(rule);
  }
}