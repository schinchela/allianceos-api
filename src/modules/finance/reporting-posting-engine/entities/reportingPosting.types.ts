import type {
  ReportingMappingResult,
} from "../../compliance-engine/reporting-mapping-engine";

export interface ReportingPostingContext {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId: string;
  userId?: string | null;
}

export interface ReportingPostingSource {
  postingRequestId?: string | null;
  ledgerEntryId?: string | null;
  sourceEngine?: string | null;
  sourceDocumentType?: string | null;
  sourceDocumentId?: string | null;
  sourceLineId?: string | null;
  transactionDate: string;
  partyId?: string | null;
  partyType?: string | null;
  partyRole?: string | null;
}

export interface ReportingPostingDirectTaxContext {
  directTaxCode?: string | null;
  challanCode?: string | null;
  returnCode?: string | null;
  certificateNumber?: string | null;
  sectionReference?: string | null;
  legacySectionReference?: string | null;
}

export interface CreateReportingRowsInput {
  context: ReportingPostingContext;
  source: ReportingPostingSource;
  mapping: ReportingMappingResult;
  directTax?: ReportingPostingDirectTaxContext | null;
  metadata?: Record<string, unknown>;
}

export interface ReportingPostingResult {
  success: boolean;
  rowsCreated: number;
}