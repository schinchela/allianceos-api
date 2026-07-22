import type {
  EInvoiceInput,
  EInvoiceResult,
} from "../entities";

export interface EInvoiceProviderInfo {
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

export interface EInvoiceProvider {
  readonly info: EInvoiceProviderInfo;

  supports(input: EInvoiceInput): boolean;

  prepare(input: EInvoiceInput): Promise<EInvoiceResult>;
}