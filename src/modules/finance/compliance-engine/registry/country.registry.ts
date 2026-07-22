import type { ComplianceCountryCode, ComplianceDomain } from "../entities";

export interface ComplianceCountry {
  countryCode: ComplianceCountryCode;
  countryName: string;
  isoAlpha2: string;
  isoAlpha3?: string;
  currencyCode?: string;
  enabled: boolean;
  supportedDomains: ComplianceDomain[];
  metadata?: Record<string, unknown>;
}

export class ComplianceCountryRegistry {
  private readonly countries = new Map<ComplianceCountryCode, ComplianceCountry>();

  register(country: ComplianceCountry): void {
    this.countries.set(country.countryCode, country);
  }

  get(countryCode: ComplianceCountryCode): ComplianceCountry | null {
    return this.countries.get(countryCode) ?? null;
  }

  list(): ComplianceCountry[] {
    return [...this.countries.values()].sort((a, b) =>
      a.countryName.localeCompare(b.countryName),
    );
  }

  isEnabled(countryCode: ComplianceCountryCode): boolean {
    return this.countries.get(countryCode)?.enabled ?? false;
  }
}

export const complianceCountryRegistry = new ComplianceCountryRegistry();

complianceCountryRegistry.register({
  countryCode: "IN",
  countryName: "India",
  isoAlpha2: "IN",
  isoAlpha3: "IND",
  currencyCode: "INR",
  enabled: true,
  supportedDomains: [
    "INDIRECT_TAX",
    "DIRECT_TAX",
    "WITHHOLDING",
    "STATUTORY_RETURN",
    "E_INVOICE",
    "E_WAY_BILL",
  ],
  metadata: {
    defaultIndirectTaxLaw: "INDIA_GST",
    defaultDirectTaxLaw: "INDIA_INCOME_TAX",
  },
});

complianceCountryRegistry.register({
  countryCode: "GLOBAL",
  countryName: "Global Default",
  isoAlpha2: "XX",
  currencyCode: "USD",
  enabled: true,
  supportedDomains: ["INDIRECT_TAX", "DIRECT_TAX", "WITHHOLDING"],
});