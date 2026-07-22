import type {
  ComplianceCountryCode,
  ComplianceDomain,
} from "../entities";

export type CompliancePackageScope =
  | "GLOBAL"
  | "COUNTRY"
  | "INDUSTRY"
  | "CLIENT"
  | "AI";

export type CompliancePackageType =
  | "COUNTRY"
  | "LAW"
  | "RULE"
  | "ADAPTER"
  | "RETURN"
  | "CERTIFICATE"
  | "VALIDATION"
  | "RECONCILIATION"
  | "FILING"
  | "ANALYTICS"
  | "SIMULATION"
  | "WORKFLOW"
  | "AI";

export interface CompliancePackage {
  packageCode: string;
  packageName: string;

  scope: CompliancePackageScope;
  packageType: CompliancePackageType;

  countryCode?: ComplianceCountryCode | null;
  industryCode?: string | null;
  clientCode?: string | null;

  lawCode?: string | null;
  lawVersion?: string | null;
  domain?: ComplianceDomain | null;

  version: string;
  dependencies: string[];
  enabled: boolean;

  metadata?: Record<string, unknown>;
}

export class CompliancePackageRegistry {
  private readonly packages = new Map<string, CompliancePackage>();

  register(pkg: CompliancePackage): void {
    this.packages.set(pkg.packageCode, pkg);
  }

  get(packageCode: string): CompliancePackage | null {
    return this.packages.get(packageCode) ?? null;
  }

  list(params?: {
    scope?: CompliancePackageScope;
    packageType?: CompliancePackageType;
    countryCode?: ComplianceCountryCode;
    industryCode?: string;
    clientCode?: string;
    domain?: ComplianceDomain;
    enabledOnly?: boolean;
  }): CompliancePackage[] {
    return [...this.packages.values()]
      .filter((pkg) => {
        if (params?.scope && pkg.scope !== params.scope) return false;
        if (params?.packageType && pkg.packageType !== params.packageType) {
          return false;
        }
        if (params?.countryCode && pkg.countryCode !== params.countryCode) {
          return false;
        }
        if (params?.industryCode && pkg.industryCode !== params.industryCode) {
          return false;
        }
        if (params?.clientCode && pkg.clientCode !== params.clientCode) {
          return false;
        }
        if (params?.domain && pkg.domain !== params.domain) return false;
        if (params?.enabledOnly && !pkg.enabled) return false;

        return true;
      })
      .sort((a, b) => a.packageName.localeCompare(b.packageName));
  }

  installed(packageCode: string): boolean {
    return this.packages.get(packageCode)?.enabled ?? false;
  }

  dependenciesSatisfied(packageCode: string): boolean {
    const pkg = this.get(packageCode);

    if (!pkg) return false;

    return pkg.dependencies.every((dependency) =>
      this.installed(dependency),
    );
  }
}

export const compliancePackageRegistry =
  new CompliancePackageRegistry();