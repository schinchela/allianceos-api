export type TaxNoteType =
  | "TAX_DEBIT_NOTE"
  | "TAX_CREDIT_NOTE";

export type TaxNoteStatus =
  | "DRAFT"
  | "VALIDATED"
  | "APPROVED"
  | "POSTED"
  | "CANCELLED";

export type TaxNoteReportingStatus =
  | "NOT_READY"
  | "READY"
  | "REPORTED"
  | "AMENDED"
  | "EXCLUDED";

export type TaxNoteOriginalDocumentType =
  | "SALES_INVOICE"
  | "PURCHASE_INVOICE"
  | "TAX_DEBIT_NOTE"
  | "TAX_CREDIT_NOTE";

export type TaxNoteSupplyType =
  | "INTRA_STATE"
  | "INTER_STATE"
  | "EXPORT"
  | "SEZ"
  | "DEEMED_EXPORT"
  | "OUTSIDE_SCOPE";

export type TaxNoteItemType =
  | "GOODS"
  | "SERVICE"
  | "CHARGE"
  | "DISCOUNT"
  | "OTHER";

export type TaxClassificationSystem =
  | "HSN"
  | "SAC"
  | "CUSTOMS_TARIFF"
  | "VAT_CATEGORY";

export type TaxComponentCode =
  | "CGST"
  | "SGST"
  | "IGST"
  | "UTGST"
  | "CESS"
  | "OTHER";

export interface TaxNote {
  id: string;

  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId: string;

  taxNoteType: TaxNoteType;

  taxNoteNumber: string | null;
  taxNoteDate: string;

  originalDocumentType:
    TaxNoteOriginalDocumentType;

  originalDocumentId: string;
  originalDocumentNumber: string | null;
  originalDocumentDate: string | null;

  partyId: string;

  statutoryReasonCode: string;
  statutoryReasonDescription: string | null;

  referenceNumber: string | null;
  narration: string | null;

  jurisdictionCode: string;
  taxRegimeCode: string;

  placeOfSupplyCode: string | null;
  supplyType: TaxNoteSupplyType | null;

  originalTaxableAmount: number;
  revisedTaxableAmount: number;
  taxableAmountDifference: number;

  originalTaxAmount: number;
  revisedTaxAmount: number;
  taxAmountDifference: number;

  originalGrossAmount: number;
  revisedGrossAmount: number;
  grossAmountDifference: number;

  currencyCode: string;

  legislativeVersionId: string | null;
  determinationSnapshotId: string | null;

  returnPeriodId: string | null;
  returnPeriodCode: string | null;

  reportingStatus:
    TaxNoteReportingStatus;

  status: TaxNoteStatus;

  postingRequestId: string | null;

  approvedAt: string | null;
  approvedBy: string | null;

  postedAt: string | null;
  postedBy: string | null;

  cancelledAt: string | null;
  cancelledBy: string | null;
  cancellationReason: string | null;

  createdAt: string;
  createdBy: string | null;

  updatedAt: string | null;
  updatedBy: string | null;

  lines: TaxNoteLine[];
}

export interface TaxNoteLine {
  id: string;

  tenantId: string;
  financeTenantId: string;
  organizationId: string;

  taxNoteId: string;
  lineNumber: number;

  originalDocumentLineId: string | null;

  itemType: TaxNoteItemType;
  itemSourceId: string | null;
  description: string;

  classificationSystem:
    TaxClassificationSystem | null;

  classificationId: string | null;
  classificationCode: string | null;
  classificationDescription: string | null;

  quantity: number;
  unitCode: string | null;

  originalUnitRate: number;
  revisedUnitRate: number;

  originalTaxableAmount: number;
  revisedTaxableAmount: number;
  taxableAmountDifference: number;

  originalTaxRate: number;
  revisedTaxRate: number;

  originalTaxAmount: number;
  revisedTaxAmount: number;
  taxAmountDifference: number;

  originalGrossAmount: number;
  revisedGrossAmount: number;
  grossAmountDifference: number;

  taxTreatmentCode: string | null;
  taxProfileId: string | null;

  reverseChargeApplicable: boolean;
  cessApplicable: boolean;

  revenueOrExpenseAccountId: string | null;
  partyControlAccountId: string | null;

  cgstAccountId: string | null;
  sgstAccountId: string | null;
  igstAccountId: string | null;
  cessAccountId: string | null;

  legislativeVersionId: string | null;
  determinationSnapshotId: string | null;
  reportingMappingId: string | null;

  createdAt: string;
  createdBy: string | null;

  updatedAt: string | null;
  updatedBy: string | null;

  taxComponents: TaxNoteTaxComponent[];
}

export interface TaxNoteTaxComponent {
  id: string;

  tenantId: string;
  financeTenantId: string;
  organizationId: string;

  taxNoteId: string;
  taxNoteLineId: string;

  componentCode: TaxComponentCode;

  originalRate: number;
  revisedRate: number;

  originalAmount: number;
  revisedAmount: number;
  amountDifference: number;

  taxAccountId: string | null;

  createdAt: string;
  createdBy: string | null;
}

export interface TaxNoteEvent {
  id: string;

  tenantId: string;
  financeTenantId: string;
  organizationId: string;

  taxNoteId: string;
  eventType: string;
  eventPayload: string | null;

  createdAt: string;
  createdBy: string | null;
}

export interface CreateTaxNoteTaxComponentInput {
  componentCode: TaxComponentCode;

  originalRate?: number;
  revisedRate?: number;

  originalAmount?: number;
  revisedAmount?: number;

  taxAccountId?: string;
}

export interface CreateTaxNoteLineInput {
  originalDocumentLineId?: string;

  itemType: TaxNoteItemType;
  itemSourceId?: string;
  description: string;

  classificationSystem?:
    TaxClassificationSystem;

  classificationId?: string;
  classificationCode?: string;
  classificationDescription?: string;

  quantity?: number;
  unitCode?: string;

  originalUnitRate?: number;
  revisedUnitRate?: number;

  originalTaxableAmount: number;
  revisedTaxableAmount: number;

  originalTaxRate?: number;
  revisedTaxRate?: number;

  originalTaxAmount: number;
  revisedTaxAmount: number;

  originalGrossAmount: number;
  revisedGrossAmount: number;

  taxTreatmentCode?: string;
  taxProfileId?: string;

  reverseChargeApplicable?: boolean;
  cessApplicable?: boolean;

  revenueOrExpenseAccountId?: string;
  partyControlAccountId?: string;

  cgstAccountId?: string;
  sgstAccountId?: string;
  igstAccountId?: string;
  cessAccountId?: string;

  legislativeVersionId?: string;
  determinationSnapshotId?: string;
  reportingMappingId?: string;

  taxComponents?:
    CreateTaxNoteTaxComponentInput[];
}

export interface CreateTaxNoteInput {
  organizationId: string;
  financialYearId: string;

  taxNoteType: TaxNoteType;
  taxNoteDate: string;

  originalDocumentType:
    TaxNoteOriginalDocumentType;

  originalDocumentId: string;
  originalDocumentNumber?: string;
  originalDocumentDate?: string;

  partyId: string;

  statutoryReasonCode: string;
  statutoryReasonDescription?: string;

  referenceNumber?: string;
  narration?: string;

  jurisdictionCode?: string;
  taxRegimeCode?: string;

  placeOfSupplyCode?: string;
  supplyType?: TaxNoteSupplyType;

  currencyCode?: string;

  legislativeVersionId?: string;
  determinationSnapshotId?: string;

  returnPeriodId?: string;
  returnPeriodCode?: string;

  lines: CreateTaxNoteLineInput[];
}

export interface UpdateTaxNoteInput
  extends Partial<
    Omit<
      CreateTaxNoteInput,
      "taxNoteType" |
      "originalDocumentType" |
      "originalDocumentId"
    >
  > {}

export interface TaxNoteListFilter {
  organizationId: string;
  financialYearId?: string | null;

  taxNoteType?: TaxNoteType | null;
  status?: TaxNoteStatus | null;
  reportingStatus?:
    TaxNoteReportingStatus | null;

  partyId?: string | null;

  originalDocumentType?:
    TaxNoteOriginalDocumentType | null;

  originalDocumentId?: string | null;

  returnPeriodId?: string | null;

  fromDate?: string | null;
  toDate?: string | null;
}

export interface TaxNoteListItem {
  id: string;

  taxNoteType: TaxNoteType;
  taxNoteNumber: string | null;
  taxNoteDate: string;

  originalDocumentType:
    TaxNoteOriginalDocumentType;

  originalDocumentId: string;
  originalDocumentNumber: string | null;

  partyId: string;

  taxableAmountDifference: number;
  taxAmountDifference: number;
  grossAmountDifference: number;

  reportingStatus:
    TaxNoteReportingStatus;

  status: TaxNoteStatus;
}

export interface TaxNoteTotals {
  originalTaxableAmount: number;
  revisedTaxableAmount: number;
  taxableAmountDifference: number;

  originalTaxAmount: number;
  revisedTaxAmount: number;
  taxAmountDifference: number;

  originalGrossAmount: number;
  revisedGrossAmount: number;
  grossAmountDifference: number;
}

export interface TaxNoteValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];

  lineCount: number;

  originalTaxableAmount: number;
  revisedTaxableAmount: number;
  taxableAmountDifference: number;

  originalTaxAmount: number;
  revisedTaxAmount: number;
  taxAmountDifference: number;

  originalGrossAmount: number;
  revisedGrossAmount: number;
  grossAmountDifference: number;
}

export interface TaxNoteReportingReadinessResult {
  isReady: boolean;
  errors: string[];
  warnings: string[];
}
