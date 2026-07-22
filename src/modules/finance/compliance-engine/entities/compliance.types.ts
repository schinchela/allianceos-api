export type ComplianceCountryCode =
  | "IN"
  | "AE"
  | "GB"
  | "US"
  | "AU"
  | "CA"
  | "SG"
  | "MY"
  | "SA"
  | "ZA"
  | "NZ"
  | "GLOBAL";

export type ComplianceDomain =
  | "INDIRECT_TAX"
  | "DIRECT_TAX"
  | "WITHHOLDING"
  | "PAYROLL"
  | "COMPANY_LAW"
  | "BANKING"
  | "AUDIT"
  | "CUSTOMS"
  | "STATUTORY_RETURN"
  | "E_INVOICE"
  | "E_WAY_BILL";

export type ComplianceTransactionType =
  | "SALES"
  | "PURCHASE"
  | "RECEIPT"
  | "PAYMENT"
  | "JOURNAL"
  | "CONTRA"
  | "CREDIT_NOTE"
  | "DEBIT_NOTE"
  | "PAYROLL"
  | "IMPORT"
  | "EXPORT";

export type ComplianceTaxDirection =
  | "OUTPUT"
  | "INPUT"
  | "WITHHOLDING"
  | "COLLECTION"
  | "NONE";

export type ComplianceTaxTreatment =
  | "TAXABLE"
  | "EXEMPT"
  | "NIL_RATED"
  | "ZERO_RATED"
  | "NON_TAXABLE"
  | "REVERSE_CHARGE";

export type CompliancePostingImpactType =
  | "DEBIT"
  | "CREDIT"
  | "MEMO"
  | "NONE";

export interface ComplianceContext {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId: string;
  countryCode: ComplianceCountryCode;
  lawCode: string;
  lawVersion: string;
  transactionDate: string;
  userId?: string | null;
}

export interface CompliancePartyContext {
  partyId?: string | null;
  partyType?: "CUSTOMER" | "VENDOR" | "EMPLOYEE" | "GOVERNMENT" | "OTHER";
  taxRegistrationNumber?: string | null;
  stateCode?: string | null;
  countryCode?: ComplianceCountryCode | null;
  isRegistered?: boolean;
  isCompositionDealer?: boolean;
  isSEZ?: boolean;
}

export interface ComplianceLineInput {
  lineId?: string | null;
  itemType?: "GOODS" | "SERVICES" | "CAPITAL_GOODS" | "EXPENSE" | "OTHER";
  description?: string | null;
  hsnOrSac?: string | null;
  quantity?: number;
  unitPrice?: number;
  taxableAmount: number;
  taxInclusive?: boolean;
  taxRate?: number;
  taxTreatment?: ComplianceTaxTreatment;
  metadata?: Record<string, unknown>;
}

export interface ComplianceCalculationInput {
  context: ComplianceContext;
  domain: ComplianceDomain;
  transactionType: ComplianceTransactionType;
  taxDirection: ComplianceTaxDirection;
  supplier?: CompliancePartyContext;
  recipient?: CompliancePartyContext;
  placeOfSupplyStateCode?: string | null;
  sourceStateCode?: string | null;
  destinationStateCode?: string | null;
  currencyCode?: string;
  exchangeRate?: number;
  lines: ComplianceLineInput[];
  metadata?: Record<string, unknown>;
}

export interface ComplianceTaxComponent {
  componentCode: string;
  componentName: string;
  rate: number;
  taxableAmount: number;
  taxAmount: number;
  postingAccountRole?: string | null;
  metadata?: Record<string, unknown>;
}

export interface ComplianceLineResult {
  lineId?: string | null;
  taxableAmount: number;
  totalTaxAmount: number;
  grossAmount: number;
  components: ComplianceTaxComponent[];
  treatment: ComplianceTaxTreatment;
  metadata?: Record<string, unknown>;
}

export interface CompliancePostingImpact {
  impactType: CompliancePostingImpactType;
  accountRole: string;
  amount: number;
  lineId?: string | null;
  componentCode?: string | null;
  narration?: string | null;
  metadata?: Record<string, unknown>;
}

export interface ComplianceCalculationResult {
  adapterCode: string;
  countryCode: ComplianceCountryCode;
  lawCode: string;
  lawVersion: string;
  transactionType: ComplianceTransactionType;
  totalTaxableAmount: number;
  totalTaxAmount: number;
  totalGrossAmount: number;
  lines: ComplianceLineResult[];
  postingImpacts: CompliancePostingImpact[];
  returnMappings?: ComplianceReturnMapping[];
  warnings: string[];
  metadata?: Record<string, unknown>;
}

export interface ComplianceReturnMapping {
  returnCode: string;
  tableCode?: string | null;
  bucketCode: string;
  amount: number;
  taxAmount?: number;
  metadata?: Record<string, unknown>;
}

export interface ComplianceAdapterInfo {
  adapterCode: string;
  countryCode: ComplianceCountryCode;
  lawCode: string;
  lawVersion: string;
  domains: ComplianceDomain[];
  effectiveFrom: string;
  effectiveTo?: string | null;
  description?: string;
}