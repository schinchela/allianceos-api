import type {
  IndiaGstDeterminationSnapshot,
  IndiaGstStatutoryDeterminationResult,
} from "../../compliance-engine/legislative-data-platform";

export type TransactionStatutorySnapshotDocumentType =
  | "SALES_INVOICE"
  | "PURCHASE_INVOICE"
  | "TAX_DEBIT_NOTE"
  | "TAX_CREDIT_NOTE";

export type TransactionStatutorySnapshotStatus =
  | "ACTIVE"
  | "SUPERSEDED"
  | "REVERSED";

export interface TransactionStatutorySnapshot {
  id: string;

  tenantId: string;
  financeTenantId: string;
  organizationId: string;

  documentType:
    TransactionStatutorySnapshotDocumentType;
  documentId: string;
  documentLineId: string;
  documentLineNumber: number;

  providerCode: string;
  countryCode: string;
  lawCode: string;
  lawVersion: string;

  transactionDate: string;
  classificationSystem:
    "HSN" | "SAC";
  requestedClassificationCode: string;

  resolvedClassificationId: string;
  resolvedClassificationCode: string;
  resolvedClassificationDescription: string;
  resolvedClassificationEffectiveFrom: string;
  resolvedClassificationEffectiveTo:
    string | null;

  selectedRateId: string;
  selectedRateEffectiveFrom: string;
  selectedRateEffectiveTo:
    string | null;

  taxability: string;
  rateEntryType: string;

  totalGstRate: number;
  cgstRate: number;
  sgstRate: number;
  igstRate: number;
  utgstRate: number;

  cessRate: number | null;
  cessAmount: number | null;
  cessUnitCode: string | null;
  cessCalculationBasis: string | null;

  reverseChargeApplicable: boolean;
  reverseChargeCategory: string | null;
  inputTaxCreditAllowed: boolean | null;

  notificationNumber: string;
  notificationDate: string | null;
  notificationSerialNumber: string | null;

  determinationVersion: string;
  determination:
    IndiaGstStatutoryDeterminationResult;
  determinationHash: string;

  snapshotStatus:
    TransactionStatutorySnapshotStatus;

  createdAt: string;
  createdBy: string | null;

  statusChangedAt: string | null;
  statusChangedBy: string | null;
  statusChangeReason: string | null;

  supersededByDocumentType:
    TransactionStatutorySnapshotDocumentType | null;
  supersededByDocumentId: string | null;
}

export interface CreateTransactionStatutorySnapshotInput {
  id: string;

  tenantId: string;
  financeTenantId: string;
  organizationId: string;

  documentType:
    TransactionStatutorySnapshotDocumentType;
  documentId: string;
  documentLineId: string;
  documentLineNumber: number;

  snapshot:
    IndiaGstDeterminationSnapshot;
  determination:
    IndiaGstStatutoryDeterminationResult;
  determinationHash: string;

  createdAt: string;
  createdBy?: string | null;
}


export interface TransactionStatutorySnapshotDocumentRef {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  documentType:
    TransactionStatutorySnapshotDocumentType;
  documentId: string;
}

export interface ReverseTransactionStatutorySnapshotsInput
  extends TransactionStatutorySnapshotDocumentRef {
  reason: string;
  changedBy?: string | null;
}

export interface SupersedeTransactionStatutorySnapshotsInput
  extends TransactionStatutorySnapshotDocumentRef {
  reason: string;
  changedBy?: string | null;
  supersededByDocumentType:
    TransactionStatutorySnapshotDocumentType;
  supersededByDocumentId: string;
}
