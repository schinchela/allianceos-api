export type TaxDeterminationStatus =
  | "DETERMINED"
  | "PROVISIONAL"
  | "MULTIPLE_CANDIDATES"
  | "UNRESOLVED_CONDITIONS"
  | "NOT_FOUND";

export type TaxSupplyType =
  | "INTRA_STATE"
  | "INTER_STATE"
  | "UNION_TERRITORY"
  | "DOMESTIC"
  | "IMPORT"
  | "EXPORT";

export interface TaxDeterminationSourceContext {
  requestId?: string;
  sourceModule?:
    | "SALES"
    | "PURCHASE"
    | "INVENTORY"
    | "FINANCE"
    | "OTHER";
  sourceDocumentType?: string;
  sourceDocumentId?: string;
  sourceLineId?: string;
}

export interface TaxDeterminationRequest
  extends TaxDeterminationSourceContext {
  jurisdictionCode: string;
  taxRegimeCode: string;
  classificationSystem: string;
  classificationCode: string;
  description?: string;
  effectiveOn: string;
  supplyType?: TaxSupplyType;
  reverseCharge?: boolean;
  facts?: Record<string, unknown>;
}

export interface TaxRateBreakup {
  totalRate: number | null;
  components: Array<{
    componentCode: string;
    rate: number | null;
    amount?: number | null;
  }>;
  cessRate?: number | null;
  cessAmount?: number | null;
}

export interface TaxDeterminationProvenance {
  providerCode: string;
  activationId?: string | null;
  sourceAuthority?: string | null;
  notificationNumber?: string | null;
  notificationDate?: string | null;
  notificationSerialNumber?: string | null;
  scheduleCode?: string | null;
  scheduleName?: string | null;
  sourceRecordId?: string | null;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
}

export interface TaxDeterminationCandidate {
  classificationCode: string;
  description?: string | null;
  rateBreakup: TaxRateBreakup;
  provenance: TaxDeterminationProvenance;
  provisional: boolean;
  confidence?: "HIGH" | "MEDIUM" | "LOW";
  unresolvedReasons: string[];
}

export interface TaxDeterminationResult {
  status: TaxDeterminationStatus;
  requestId: string | null;
  sourceModule: string | null;
  sourceDocumentType: string | null;
  sourceDocumentId: string | null;
  sourceLineId: string | null;
  jurisdictionCode: string;
  taxRegimeCode: string;
  effectiveOn: string;
  selected: TaxDeterminationCandidate | null;
  provisional: TaxDeterminationCandidate | null;
  candidates: TaxDeterminationCandidate[];
  warnings: string[];
  missingFacts: string[];
  explanation: string;
}
