import type {
  IndiaGstStatutoryDeterminationResult,
} from "../../compliance-engine/legislative-data-platform";

export type TransactionStatutoryLineStatus =
  | "DETERMINED"
  | "MANUAL_REVIEW"
  | "FAILED"
  | "NOT_APPLICABLE";

export interface TransactionStatutoryLineInput {
  lineId: string;
  lineNumber: number;
  itemType:
    | "GOODS"
    | "SERVICE"
    | "CHARGE"
    | "DISCOUNT"
    | "OTHER";
  description: string;
  classificationCode?: string | null;
  reverseChargeApplicable?: boolean;
  conditionContext?:
    | Record<string, unknown>
    | null;
}

export interface TransactionStatutoryPreviewInput {
  documentType:
    | "SALES_INVOICE"
    | "TAX_DEBIT_NOTE"
    | "TAX_CREDIT_NOTE";
  documentId: string;
  transactionDate: string;
  supplyType?:
    | "INTRA_STATE"
    | "INTER_STATE"
    | "EXPORT"
    | "SEZ"
    | "DEEMED_EXPORT"
    | "OUTSIDE_SCOPE"
    | null;
  lawVersion?: string;
  lines: TransactionStatutoryLineInput[];
}

export interface TransactionStatutoryLinePreview {
  lineId: string;
  lineNumber: number;
  description: string;
  classificationSystem:
    | "HSN"
    | "SAC"
    | null;
  classificationCode: string | null;
  status: TransactionStatutoryLineStatus;
  determination:
    | IndiaGstStatutoryDeterminationResult
    | null;
  warnings: string[];
}

export interface TransactionStatutoryPreview {
  documentType:
    TransactionStatutoryPreviewInput["documentType"];
  documentId: string;
  transactionDate: string;
  providerCode: "INDIA_GST";
  lawCode: "INDIA_GST";
  lawVersion: string;
  lineCount: number;
  determinedLineCount: number;
  manualReviewLineCount: number;
  failedLineCount: number;
  blocking: boolean;
  lines: TransactionStatutoryLinePreview[];
}
