export type DirectTaxAccountRole =
  | "DIRECT_TAX_PAYABLE"
  | "DIRECT_TAX_RECEIVABLE"
  | "TDS_PAYABLE"
  | "TCS_PAYABLE"
  | "TDS_RECEIVABLE"
  | "TCS_RECEIVABLE";

export interface DirectTaxAccountResolutionInput {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  taxMechanism: "WITHHOLDING" | "COLLECTION";
  withholdingCode: string;
  sectionReference: string;
  paymentNatureCode: string;
  metadata?: Record<string, unknown>;
}

export interface DirectTaxResolvedAccount {
  role: DirectTaxAccountRole;
  accountId: string;
  accountName: string;
  source: "METADATA" | "CONFIGURATION" | "DEFAULT";
  metadata?: Record<string, unknown>;
}