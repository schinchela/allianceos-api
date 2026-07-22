import type {
  ComplianceAdapterInfo,
  ComplianceCalculationInput,
  ComplianceCalculationResult,
  ComplianceCountryCode,
} from "../entities";

import {
  bootstrapComplianceRegistry,
  complianceAdapterRegistry,
  complianceCountryRegistry,
  complianceLawRegistry,
  complianceMetadataRegistry,
  complianceRuleRegistry,
  complianceSimulationRegistry,
  type ComplianceCountry,
  type ComplianceInstalledPack,
  type ComplianceLaw,
  type ComplianceRule,
  type ComplianceSimulationPack,
} from "../registry";

export class ComplianceService {
  constructor() {
    bootstrapComplianceRegistry();
  }

  async calculate(
    input: ComplianceCalculationInput
  ): Promise<ComplianceCalculationResult> {
    const adapter = complianceAdapterRegistry.resolve(input);

    return adapter.calculate(input);
  }

  listAdapters(): ComplianceAdapterInfo[] {
    return complianceAdapterRegistry.list();
  }

  listCountries(): ComplianceCountry[] {
    return complianceCountryRegistry.list();
  }

  listInstalledPacks(params?: {
    countryCode?: ComplianceCountryCode;
  }): ComplianceInstalledPack[] {
    return complianceMetadataRegistry.list({
      countryCode: params?.countryCode,
      enabledOnly: true,
    });
  }

  listLaws(countryCode?: ComplianceCountryCode): ComplianceLaw[] {
    return complianceLawRegistry.list(countryCode);
  }

  listRules(params?: {
    countryCode?: ComplianceCountryCode;
    lawCode?: string;
    lawVersion?: string;
  }): ComplianceRule[] {
    return complianceRuleRegistry.list(params);
  }

  listSimulations(params?: {
    countryCode?: ComplianceCountryCode;
    lawCode?: string;
  }): ComplianceSimulationPack[] {
    return complianceSimulationRegistry.list(params);
  }
}