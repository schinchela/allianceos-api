import type { ComplianceDecision } from "../../entities";

export type ReportingMappingDirection =
  | "OUTWARD"
  | "INWARD"
  | "ITC"
  | "TAX_PAYABLE"
  | "TAX_PAID"
  | "ADJUSTMENT"
  | "OTHER";

export interface ReportingMappingAmount {
  taxableValue: number;
  igstAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  utgstAmount: number;
  cessAmount: number;
  totalTaxAmount: number;
  grossAmount: number;
}

export interface ReportingMappingInput {
  countryCode: string;
  lawCode: string;
  lawVersion: string;
  transactionDate: string;
  transactionType: string;
  taxDirection: string;
  natureOfSupply?: string | null;
  placeOfSupplyState?: string | null;
  isExport?: boolean;
  isImport?: boolean;
  isSezSupply?: boolean;
  itcStatus?: string | null;
  amount: ReportingMappingAmount;
  metadata?: Record<string, unknown>;
}

export interface ReportingMappingLine {
  reportCode: string;
  reportName: string;
  scheduleCode: string;
  scheduleName: string;
  lineCode: string;
  lineName: string;
  bucketCode?: string | null;
  bucketName?: string | null;
  direction: ReportingMappingDirection;
  amount: ReportingMappingAmount;
  legalReference?: string | null;
  metadata: Record<string, unknown>;
}

export interface ReportingMappingResult {
  mappingCode: string;
  mappingName: string;
  countryCode: string;
  lawCode: string;
  lawVersion: string;
  mappings: ReportingMappingLine[];
  explanation: string;
  metadata: Record<string, unknown>;
}

export type ReportingMappingDecision =
  ComplianceDecision<ReportingMappingResult>;