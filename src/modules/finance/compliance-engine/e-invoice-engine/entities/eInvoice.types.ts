import type { ComplianceDecision } from "../../entities";

export type EInvoiceStatus =
  | "READY"
  | "GENERATED"
  | "FAILED"
  | "CANCELLED"
  | "NOT_APPLICABLE";

export interface EInvoiceValidationError {
  field: string;
  code: string;
  message: string;
}

export interface EInvoiceWarning {
  code: string;
  message: string;
}

export interface EInvoiceInput {
  countryCode: string;

  lawCode: string;

  lawVersion: string;

  transactionDate: string;

  invoiceNumber: string;

  invoiceDate: string;

  supplierGstin: string;

  recipientGstin?: string | null;

  documentType: string;

  taxableValue: number;

  totalTaxAmount: number;

  totalInvoiceValue: number;

  reportingCode?: string | null;

  metadata?: Record<string, unknown>;
}

export interface EInvoiceResult {
  status: EInvoiceStatus;

  providerCode: string;

  providerName: string;

  countryCode: string;

  lawCode: string;

  lawVersion: string;

  schemaVersion: string;

  irn?: string | null;

  acknowledgementNumber?: string | null;

  acknowledgementDate?: string | null;

  governmentReference?: string | null;

  signedInvoice?: string | null;

  signedQRCode?: string | null;

  qrCodePayload?: string | null;

  validationErrors: EInvoiceValidationError[];

  warnings: EInvoiceWarning[];

  explanation: string;

  metadata: Record<string, unknown>;
}

export type EInvoiceDecision =
  ComplianceDecision<EInvoiceResult>;