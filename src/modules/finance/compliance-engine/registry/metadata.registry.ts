import type {
  ComplianceCountryCode,
  ComplianceDomain,
} from "../entities";

export type CompliancePackType =
  | "COUNTRY_PACK"
  | "LAW_PACK"
  | "RULE_PACK"
  | "ADAPTER_PACK"
  | "FILING_PACK"
  | "CERTIFICATE_PACK"
  | "RECONCILIATION_PACK"
  | "AI_EXPLANATION_PACK";

export interface ComplianceInstalledPack {
  packCode: string;
  packName: string;
  packType: CompliancePackType;
  countryCode: ComplianceCountryCode;
  lawCode?: string | null;
  lawVersion?: string | null;
  domain?: ComplianceDomain | null;
  version: string;
  enabled: boolean;
  installedAt: string;
  metadata?: Record<string, unknown>;
}

export class ComplianceMetadataRegistry {
  private readonly packs = new Map<string, ComplianceInstalledPack>();

  install(pack: ComplianceInstalledPack): void {
    const key = [
      pack.countryCode,
      pack.packType,
      pack.packCode,
      pack.version,
    ].join(":");

    this.packs.set(key, pack);
  }

  list(params?: {
    countryCode?: ComplianceCountryCode;
    packType?: CompliancePackType;
    lawCode?: string;
    lawVersion?: string;
    domain?: ComplianceDomain;
    enabledOnly?: boolean;
  }): ComplianceInstalledPack[] {
    return [...this.packs.values()].filter((pack) => {
      if (params?.countryCode && pack.countryCode !== params.countryCode) {
        return false;
      }

      if (params?.packType && pack.packType !== params.packType) {
        return false;
      }

      if (params?.lawCode && pack.lawCode !== params.lawCode) {
        return false;
      }

      if (params?.lawVersion && pack.lawVersion !== params.lawVersion) {
        return false;
      }

      if (params?.domain && pack.domain !== params.domain) {
        return false;
      }

      if (params?.enabledOnly && !pack.enabled) {
        return false;
      }

      return true;
    });
  }

  isInstalled(packCode: string, version?: string): boolean {
    return [...this.packs.values()].some((pack) => {
      if (pack.packCode !== packCode) return false;
      if (version && pack.version !== version) return false;
      return pack.enabled;
    });
  }
}

export const complianceMetadataRegistry = new ComplianceMetadataRegistry();

complianceMetadataRegistry.install({
  packCode: "INDIA_CORE",
  packName: "India Compliance Country Pack",
  packType: "COUNTRY_PACK",
  countryCode: "IN",
  version: "1.0.0",
  enabled: true,
  installedAt: "2026-07-04T00:00:00.000Z",
});

complianceMetadataRegistry.install({
  packCode: "INDIA_GST_2017",
  packName: "India GST Law Pack",
  packType: "LAW_PACK",
  countryCode: "IN",
  lawCode: "INDIA_GST",
  lawVersion: "2017",
  domain: "INDIRECT_TAX",
  version: "1.0.0",
  enabled: true,
  installedAt: "2026-07-04T00:00:00.000Z",
});