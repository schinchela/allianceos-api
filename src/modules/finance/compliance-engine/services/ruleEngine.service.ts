import type { ComplianceCalculationInput } from "../entities";

import {
  complianceRuleRegistry,
  type ComplianceRule,
  type ComplianceRuleKind,
} from "../registry";


export class ComplianceRuleEngine {
  getRules(
    input: ComplianceCalculationInput,
    kind: ComplianceRuleKind,
  ): ComplianceRule[] {
    return complianceRuleRegistry.resolve({
      countryCode: input.context.countryCode,
      lawCode: input.context.lawCode,
      lawVersion: input.context.lawVersion,
      domain: input.domain,
      kind,
      transactionType: input.transactionType,
      transactionDate: input.context.transactionDate,
    });
  }

  execute(
    input: ComplianceCalculationInput,
    kind: ComplianceRuleKind,
  ): ComplianceRule[] {
    return this.getRules(input, kind);
  }
}

export const complianceRuleEngine =
  new ComplianceRuleEngine();