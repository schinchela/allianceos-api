import type {
  ComplianceCountryCode,
  ComplianceDomain,
} from "../entities";

export interface ComplianceLaw {
  lawCode: string;
  lawName: string;
  countryCode: ComplianceCountryCode;

  version: string;

  effectiveFrom: string;
  effectiveTo?: string | null;

  domains: ComplianceDomain[];

  enabled: boolean;

  metadata?: Record<string, unknown>;
}

export class ComplianceLawRegistry {
  private readonly laws = new Map<string, ComplianceLaw>();

  register(law: ComplianceLaw): void {
    const key = `${law.countryCode}:${law.lawCode}:${law.version}`;

    this.laws.set(key, law);
  }

  get(
    countryCode: ComplianceCountryCode,
    lawCode: string,
    version: string,
  ): ComplianceLaw | null {
    return (
      this.laws.get(`${countryCode}:${lawCode}:${version}`) ?? null
    );
  }

  list(countryCode?: ComplianceCountryCode): ComplianceLaw[] {
    const values = [...this.laws.values()];

    if (!countryCode) return values;

    return values.filter((x) => x.countryCode === countryCode);
  }
}

export const complianceLawRegistry =
  new ComplianceLawRegistry();