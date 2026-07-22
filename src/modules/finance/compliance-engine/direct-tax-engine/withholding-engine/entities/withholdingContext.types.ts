import type {
  DirectTaxThresholdDefinition,
} from "./threshold.types";

export interface DirectTaxWithholdingContext {
  tenantId: string;

  financeTenantId: string;

  organizationId: string;

  financialYearId: string;

  transactionDate: string;

  transactionAmount: number;

  aggregateFinancialYearAmount: number;

  sectionReference: string;

  paymentNatureCode: string;

  withholdingCode: string;

  taxDirection: "WITHHOLDING" | "COLLECTION";

  currencyCode: string;

  threshold: DirectTaxThresholdDefinition;

  partyId?: string | null;

  partyName?: string | null;

  pan?: string | null;

  tan?: string | null;

  residency?: string | null;

  metadata?: Record<string, unknown>;
}