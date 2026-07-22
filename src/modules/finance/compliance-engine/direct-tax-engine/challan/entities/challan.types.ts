export type DirectTaxChallanStatus =
  | "DRAFT"
  | "READY"
  | "SUBMITTED"
  | "PAID"
  | "CANCELLED";

export type DirectTaxChallanLineSource =
  | "DIRECT_TAX_DETERMINATION"
  | "VOUCHER"
  | "MANUAL";

export interface DirectTaxChallanLine {
  id: string;
  challanId: string;
  lineNumber: number;
  sourceType: DirectTaxChallanLineSource;
  sourceDocumentId?: string | null;
  sourceLineId?: string | null;
  partyId?: string | null;
  partyName?: string | null;
  pan?: string | null;
  paymentNatureCode: string;
  withholdingCode: string;
  challanCode: string;
  sectionReference: string;
  legacySectionReference?: string | null;
  taxableAmount: number;
  taxAmount: number;
  surchargeAmount: number;
  cessAmount: number;
  interestAmount: number;
  penaltyAmount: number;
  feeAmount: number;
  totalAmount: number;
  metadata?: Record<string, unknown>;
  createdAt: string;
  createdBy?: string | null;
}

export interface DirectTaxChallan {
  id: string;
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId: string;
  challanNumber: string;
  challanCode: string;
  sectionReference: string;
  legacySectionReference?: string | null;
  assessmentYear?: string | null;
  taxPeriodFrom: string;
  taxPeriodTo: string;
  dueDate?: string | null;
  paymentDate?: string | null;
  cin?: string | null;
  bsrCode?: string | null;
  bankReferenceNumber?: string | null;
  status: DirectTaxChallanStatus;
  totalTaxableAmount: number;
  totalTaxAmount: number;
  totalSurchargeAmount: number;
  totalCessAmount: number;
  totalInterestAmount: number;
  totalPenaltyAmount: number;
  totalFeeAmount: number;
  totalAmount: number;
  remarks?: string | null;
  metadata?: Record<string, unknown>;
  lines: DirectTaxChallanLine[];
  createdAt: string;
  updatedAt: string;
  createdBy?: string | null;
  updatedBy?: string | null;
}

export interface CreateDirectTaxChallanLineInput {
  sourceType?: DirectTaxChallanLineSource;
  sourceDocumentId?: string | null;
  sourceLineId?: string | null;
  partyId?: string | null;
  partyName?: string | null;
  pan?: string | null;
  paymentNatureCode: string;
  withholdingCode: string;
  challanCode: string;
  sectionReference: string;
  legacySectionReference?: string | null;
  taxableAmount: number;
  taxAmount: number;
  surchargeAmount?: number;
  cessAmount?: number;
  interestAmount?: number;
  penaltyAmount?: number;
  feeAmount?: number;
  metadata?: Record<string, unknown>;
}

export interface CreateDirectTaxChallanInput {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId: string;
  challanNumber?: string | null;
  challanCode: string;
  sectionReference: string;
  legacySectionReference?: string | null;
  assessmentYear?: string | null;
  taxPeriodFrom: string;
  taxPeriodTo: string;
  dueDate?: string | null;
  remarks?: string | null;
  metadata?: Record<string, unknown>;
  lines: CreateDirectTaxChallanLineInput[];
}

export interface MarkDirectTaxChallanPaidInput {
  paymentDate: string;
  cin?: string | null;
  bsrCode?: string | null;
  bankReferenceNumber?: string | null;
  remarks?: string | null;
}

export interface DirectTaxChallanListFilter {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId?: string | null;
  challanCode?: string | null;
  sectionReference?: string | null;
  status?: DirectTaxChallanStatus | null;
  fromDate?: string | null;
  toDate?: string | null;
}