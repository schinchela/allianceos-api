export interface DirectTaxAccountMapping {
  id: string;

  tenantId: string;

  financeTenantId: string;

  organizationId: string;

  withholdingCode: string;

  sectionReference: string;

  paymentNatureCode: string;

  taxMechanism: "WITHHOLDING" | "COLLECTION";

  payableAccountId: string;

  payableAccountName: string;

  receivableAccountId?: string | null;

  receivableAccountName?: string | null;

  effectiveFrom: string;

  effectiveTo?: string | null;

  active: boolean;

  priority: number;

  metadata?: Record<string, unknown>;

  createdAt: string;

  updatedAt: string;

  createdBy?: string | null;

  updatedBy?: string | null;
}

export interface DirectTaxAccountMappingSearchInput {
  tenantId: string;

  financeTenantId: string;

  organizationId: string;

  withholdingCode: string;

  sectionReference: string;

  paymentNatureCode: string;

  taxMechanism: "WITHHOLDING" | "COLLECTION";

  transactionDate: string;
}