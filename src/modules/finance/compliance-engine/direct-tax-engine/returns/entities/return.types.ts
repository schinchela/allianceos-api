export type DirectTaxReturnStatus =
  | "DRAFT"
  | "READY"
  | "FILED"
  | "REVISED"
  | "CANCELLED";

export interface DirectTaxReturnChallan {
  id: string;
  returnId: string;
  challanId: string;
  challanNumber: string;
  challanCode: string;
  sectionReference: string;
  legacySectionReference?: string | null;
  totalAmount: number;
  createdAt: string;
  createdBy?: string | null;
}

export interface DirectTaxReturn {
  id: string;
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId: string;
  returnNumber: string;
  returnType: string;
  formCode: string;
  sectionReference: string;
  legacySectionReference?: string | null;
  assessmentYear?: string | null;
  quarter?: string | null;
  periodFrom: string;
  periodTo: string;
  status: DirectTaxReturnStatus;
  filedAt?: string | null;
  acknowledgementNumber?: string | null;
  filingReferenceNumber?: string | null;
  totalChallans: number;
  totalDeductees: number;
  totalTaxableAmount: number;
  totalTaxAmount: number;
  totalSurchargeAmount: number;
  totalCessAmount: number;
  totalInterestAmount: number;
  totalFeeAmount: number;
  totalAmount: number;
  remarks?: string | null;
  metadata?: Record<string, unknown>;
  challans: DirectTaxReturnChallan[];
  createdAt: string;
  updatedAt: string;
  createdBy?: string | null;
  updatedBy?: string | null;
}

export interface CreateDirectTaxReturnInput {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId: string;
  returnNumber?: string | null;
  returnType: string;
  formCode: string;
  sectionReference: string;
  legacySectionReference?: string | null;
  assessmentYear?: string | null;
  quarter?: string | null;
  periodFrom: string;
  periodTo: string;
  remarks?: string | null;
  metadata?: Record<string, unknown>;
  challanIds: string[];
}

export interface MarkDirectTaxReturnFiledInput {
  filedAt?: string | null;
  acknowledgementNumber: string;
  filingReferenceNumber?: string | null;
  remarks?: string | null;
}

export interface DirectTaxReturnListFilter {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId?: string | null;
  returnType?: string | null;
  formCode?: string | null;
  status?: DirectTaxReturnStatus | null;
  fromDate?: string | null;
  toDate?: string | null;
}