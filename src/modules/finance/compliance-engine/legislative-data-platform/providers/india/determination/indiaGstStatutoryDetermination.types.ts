import type {
  ClassificationSystem,
  LegislativeClassification,
} from "../../../classification";

import type {
  LegislativeClassificationRate,
} from "../../../rates";

export interface IndiaGstStatutoryDeterminationRequest {
  classificationSystem:
    | Extract<
        ClassificationSystem,
        "HSN" | "SAC"
      >;
  classificationCode: string;
  transactionDate: string;

  lawVersion?: string;
  includeConditionalRates?: boolean;

  supplyType?:
    | "INTRA_STATE"
    | "INTER_STATE"
    | "EXPORT"
    | "SEZ"
    | "DEEMED_EXPORT"
    | "UNKNOWN";

  reverseChargeContext?:
    | "FORWARD_CHARGE"
    | "REVERSE_CHARGE"
    | "UNKNOWN";

  conditionContext?:
    | Record<string, unknown>
    | null;

  metadata?:
    | Record<string, unknown>
    | null;
}

export type IndiaGstDeterminationSeverity =
  | "INFO"
  | "WARNING"
  | "ERROR";

export interface IndiaGstDeterminationIssue {
  severity: IndiaGstDeterminationSeverity;
  code: string;
  message: string;
  rateId?: string;
  classificationId?: string;
}

export interface IndiaGstRateCandidate {
  rate: LegislativeClassificationRate;
  matchType: "EXACT" | "INHERITED";
  conditional: boolean;
  conditionMatched:
    | boolean
    | null;
  selected: boolean;
  rejectionReasons: string[];
}

export interface IndiaGstSelectedTaxTreatment {
  rateId: string;
  classificationRateCode: string;
  matchType: "EXACT" | "INHERITED";

  rateEntryType:
    LegislativeClassificationRate["rateEntryType"];
  taxability:
    LegislativeClassificationRate["taxability"];

  totalGstRate: number;
  cgstRate: number;
  sgstRate: number;
  igstRate: number;
  utgstRate: number;

  cessRate: number | null;
  cessAmount: number | null;
  cessUnitCode: string | null;
  cessCalculationBasis:
    LegislativeClassificationRate["cessCalculationBasis"];

  reverseChargeApplicable: boolean;
  reverseChargeCategory: string | null;
  inputTaxCreditAllowed: boolean | null;

  notificationNumber: string;
  notificationDate: string | null;
  notificationSerialNumber: string | null;
  notificationEntryDescription: string | null;

  effectiveFrom: string;
  effectiveTo: string | null;

  sourceAuthority: string;
  sourceDocumentReference: string | null;
}

export interface IndiaGstDeterminationSnapshot {
  providerCode: "INDIA_GST";
  countryCode: "IN";
  lawCode: "INDIA_GST";
  lawVersion: string;

  transactionDate: string;
  classificationSystem:
    | Extract<
        ClassificationSystem,
        "HSN" | "SAC"
      >;
  requestedClassificationCode: string;

  resolvedClassificationId: string;
  resolvedClassificationCode: string;
  resolvedClassificationDescription: string;
  resolvedClassificationEffectiveFrom: string;
  resolvedClassificationEffectiveTo: string | null;

  selectedRateId: string;
  selectedRateEffectiveFrom: string;
  selectedRateEffectiveTo: string | null;

  taxability:
    LegislativeClassificationRate["taxability"];
  rateEntryType:
    LegislativeClassificationRate["rateEntryType"];

  totalGstRate: number;
  cgstRate: number;
  sgstRate: number;
  igstRate: number;
  utgstRate: number;

  cessRate: number | null;
  cessAmount: number | null;
  cessUnitCode: string | null;
  cessCalculationBasis:
    LegislativeClassificationRate["cessCalculationBasis"];

  reverseChargeApplicable: boolean;
  reverseChargeCategory: string | null;
  inputTaxCreditAllowed: boolean | null;

  notificationNumber: string;
  notificationDate: string | null;
  notificationSerialNumber: string | null;

  determinedAt: string;
  determinationVersion: "1.0";
}

export interface IndiaGstStatutoryDeterminationResult {
  success: boolean;

  classification:
    | LegislativeClassification
    | null;

  selectedTreatment:
    | IndiaGstSelectedTaxTreatment
    | null;

  candidates: IndiaGstRateCandidate[];
  issues: IndiaGstDeterminationIssue[];

  ambiguous: boolean;
  requiresManualReview: boolean;

  snapshot:
    | IndiaGstDeterminationSnapshot
    | null;
}
