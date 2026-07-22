import type {
  TransportComplianceInput,
  TransportComplianceResult,
} from "../entities";

export interface TransportComplianceProviderInfo {
  providerCode: string;
  providerName: string;
  countryCode: string;
  lawCode: string;
  lawVersion: string;
  effectiveFrom: string;
  effectiveTo?: string | null;
  priority: number;
  enabled: boolean;
}

export interface TransportComplianceProvider {
  readonly info: TransportComplianceProviderInfo;

  supports(input: TransportComplianceInput): boolean;

  prepare(input: TransportComplianceInput): Promise<TransportComplianceResult>;
}