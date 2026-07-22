import type {
  ComplianceCountryCode,
  ComplianceDomain,
  ComplianceTransactionType,
} from "../entities";

export type ComplianceRuleKind =
  | "CALCULATION"
  | "VALIDATION"
  | "POSTING"
  | "RETURN_MAPPING"
  | "CERTIFICATE"
  | "FILING"
  | "RECONCILIATION";

export type ComplianceRuleModule =
  | "CORE"
  | "PLACE_OF_SUPPLY"
  | "VALUATION"
  | "RATE_DETERMINATION"
  | "REVERSE_CHARGE"
  | "INPUT_TAX_CREDIT"
  | "WITHHOLDING"
  | "RETURN_MAPPING"
  | "CERTIFICATE"
  | "FILING"
  | "RECONCILIATION";

export interface ComplianceRule {
  ruleCode: string;
  ruleName: string;
  countryCode: ComplianceCountryCode;
  lawCode: string;
  lawVersion: string;
  domain: ComplianceDomain;
  kind: ComplianceRuleKind;
  module: ComplianceRuleModule;
  transactionTypes: ComplianceTransactionType[];
  effectiveFrom: string;
  effectiveTo?: string | null;
  priority: number;
  enabled: boolean;
  config: Record<string, unknown>;
  metadata?: Record<string, unknown>;
}

export class ComplianceRuleRegistry {
  private readonly rules = new Map<string, ComplianceRule>();

  register(rule: ComplianceRule): void {
    const key = [
      rule.countryCode,
      rule.lawCode,
      rule.lawVersion,
      rule.module,
      rule.ruleCode,
      rule.effectiveFrom,
    ].join(":");

    this.rules.set(key, rule);
  }

  list(params?: {
    countryCode?: ComplianceCountryCode;
    lawCode?: string;
    lawVersion?: string;
    domain?: ComplianceDomain;
    kind?: ComplianceRuleKind;
    module?: ComplianceRuleModule;
    transactionType?: ComplianceTransactionType;
  }): ComplianceRule[] {
    return [...this.rules.values()]
      .filter((rule) => {
        if (params?.countryCode && rule.countryCode !== params.countryCode) {
          return false;
        }

        if (params?.lawCode && rule.lawCode !== params.lawCode) {
          return false;
        }

        if (params?.lawVersion && rule.lawVersion !== params.lawVersion) {
          return false;
        }

        if (params?.domain && rule.domain !== params.domain) {
          return false;
        }

        if (params?.kind && rule.kind !== params.kind) {
          return false;
        }

        if (params?.module && rule.module !== params.module) {
          return false;
        }

        if (
          params?.transactionType &&
          !rule.transactionTypes.includes(params.transactionType)
        ) {
          return false;
        }

        return true;
      })
      .sort((a, b) => b.priority - a.priority);
  }

  resolve(params: {
    countryCode: ComplianceCountryCode;
    lawCode: string;
    lawVersion: string;
    domain: ComplianceDomain;
    kind: ComplianceRuleKind;
    module?: ComplianceRuleModule;
    transactionType: ComplianceTransactionType;
    transactionDate: string;
  }): ComplianceRule[] {
    return this.list({
      countryCode: params.countryCode,
      lawCode: params.lawCode,
      lawVersion: params.lawVersion,
      domain: params.domain,
      kind: params.kind,
      module: params.module,
      transactionType: params.transactionType,
    }).filter((rule) => {
      const fromOk = rule.effectiveFrom <= params.transactionDate;
      const toOk = !rule.effectiveTo || rule.effectiveTo >= params.transactionDate;

      return rule.enabled && fromOk && toOk;
    });
  }
}

export const complianceRuleRegistry = new ComplianceRuleRegistry();