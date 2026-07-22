import type {
  ClassificationSystem,
} from "../classification";

export type LegislativeRateMatchScope =
  | "EXACT"
  | "PREFIX"
  | "CHAPTER"
  | "HEADING"
  | "SUBHEADING"
  | "TARIFF_ITEM"
  | "GROUP"
  | "CLASS"
  | "CODE";

export type LegislativeRateEntryType =
  | "STANDARD"
  | "CONCESSIONAL"
  | "NIL_RATED"
  | "EXEMPT"
  | "NON_TAXABLE"
  | "ZERO_RATED"
  | "SPECIAL"
  | "CESS_ONLY";

export type LegislativeTaxability =
  | "TAXABLE"
  | "NIL_RATED"
  | "EXEMPT"
  | "NON_TAXABLE"
  | "ZERO_RATED"
  | "OUTSIDE_SCOPE";

export type LegislativeRateStatus =
  | "DRAFT"
  | "ACTIVE"
  | "INACTIVE"
  | "SUPERSEDED"
  | "WITHDRAWN";

export type LegislativeCessCalculationBasis =
  | "PERCENTAGE_OF_VALUE"
  | "FIXED_PER_UNIT"
  | "PERCENTAGE_PLUS_FIXED"
  | "OTHER";

export interface LegislativeClassificationRate {
  id: string;
  importBatchId: string;

  providerCode: string;
  countryCode: string;
  lawCode: string;
  lawVersion: string;

  classificationId: string | null;
  classificationSystem: ClassificationSystem;
  classificationCode: string;
  normalizedClassificationCode: string;
  matchScope: LegislativeRateMatchScope;

  rateEntryType: LegislativeRateEntryType;
  taxability: LegislativeTaxability;

  totalGstRate: number;
  cgstRate: number;
  sgstRate: number;
  igstRate: number;
  utgstRate: number;

  cessRate: number | null;
  cessAmount: number | null;
  cessUnitCode: string | null;
  cessCalculationBasis:
    | LegislativeCessCalculationBasis
    | null;

  reverseChargeApplicable: boolean;
  reverseChargeCategory: string | null;
  inputTaxCreditAllowed: boolean | null;

  scheduleCode: string | null;
  scheduleName: string | null;
  notificationNumber: string;
  notificationDate: string | null;
  notificationSerialNumber: string | null;
  notificationEntryDescription: string | null;

  conditionExpression:
    | Record<string, unknown>
    | null;
  requiredConditions:
    | Record<string, unknown>
    | null;
  excludedConditions:
    | Record<string, unknown>
    | null;
  explanation: string | null;

  effectiveFrom: string;
  effectiveTo: string | null;
  status: LegislativeRateStatus;

  amendsRateId: string | null;
  supersedesRateId: string | null;
  supersededByRateId: string | null;

  sourceAuthority: string;
  sourceDocumentReference: string | null;
  sourceNote: string | null;
  metadata: Record<string, unknown> | null;

  createdAt: string;
  createdBy: string | null;
  updatedAt: string | null;
  updatedBy: string | null;
}

export interface CreateLegislativeClassificationRateInput {
  id: string;
  importBatchId: string;

  providerCode: string;
  countryCode: string;
  lawCode: string;
  lawVersion: string;

  classificationId?: string | null;
  classificationSystem: ClassificationSystem;
  classificationCode: string;
  matchScope?: LegislativeRateMatchScope;

  rateEntryType: LegislativeRateEntryType;
  taxability: LegislativeTaxability;

  totalGstRate?: number;
  cgstRate?: number;
  sgstRate?: number;
  igstRate?: number;
  utgstRate?: number;

  cessRate?: number | null;
  cessAmount?: number | null;
  cessUnitCode?: string | null;
  cessCalculationBasis?:
    | LegislativeCessCalculationBasis
    | null;

  reverseChargeApplicable?: boolean;
  reverseChargeCategory?: string | null;
  inputTaxCreditAllowed?: boolean | null;

  scheduleCode?: string | null;
  scheduleName?: string | null;
  notificationNumber: string;
  notificationDate?: string | null;
  notificationSerialNumber?: string | null;
  notificationEntryDescription?: string | null;

  conditionExpression?:
    | Record<string, unknown>
    | null;
  requiredConditions?:
    | Record<string, unknown>
    | null;
  excludedConditions?:
    | Record<string, unknown>
    | null;
  explanation?: string | null;

  effectiveFrom: string;
  effectiveTo?: string | null;
  status?: LegislativeRateStatus;

  amendsRateId?: string | null;
  supersedesRateId?: string | null;
  supersededByRateId?: string | null;

  sourceAuthority: string;
  sourceDocumentReference?: string | null;
  sourceNote?: string | null;
  metadata?: Record<string, unknown> | null;

  createdAt: string;
  createdBy?: string | null;
  updatedAt?: string | null;
  updatedBy?: string | null;
}

export interface LegislativeClassificationRateSearchInput {
  providerCode?: string;
  countryCode: string;
  lawCode: string;
  lawVersion?: string;
  classificationSystem?: ClassificationSystem;
  classificationCode?: string;
  transactionDate?: string;
  taxability?: LegislativeTaxability;
  rateEntryType?: LegislativeRateEntryType;
  reverseChargeApplicable?: boolean;
  importBatchId?: string;
  status?: LegislativeRateStatus;
  activeOnly?: boolean;
  limit?: number;
  offset?: number;
}

export interface LegislativeClassificationRateSearchResult {
  items: LegislativeClassificationRate[];
  total: number;
  limit: number;
  offset: number;
}

export interface LegislativeClassificationRateResolutionInput {
  providerCode: string;
  countryCode: string;
  lawCode: string;
  lawVersion?: string;
  classificationSystem: ClassificationSystem;
  classificationCode: string;
  transactionDate: string;
  includeConditional?: boolean;
}

export interface LegislativeClassificationRateResolutionResult {
  matched: boolean;
  exactMatches: LegislativeClassificationRate[];
  inheritedMatches: LegislativeClassificationRate[];
  allMatches: LegislativeClassificationRate[];
}
