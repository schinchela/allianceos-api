import type {
  StatutorySettlementLiabilityStatus,
} from "./statutorySettlement.types";

export interface StatutoryLiability {
  id: string;

  tenantId: string;

  financeTenantId: string;

  organizationId: string;

  financialYearId: string;

  countryCode: string;

  regime: string;

  adapterCode: string;

  jurisdictionCode?: string | null;

  liabilityCode: string;

  liabilityName: string;

  periodFrom: string;

  periodTo: string;

  dueDate: string;

  status: StatutorySettlementLiabilityStatus;

  totalTaxableAmount: number;

  totalTaxAmount: number;

  totalInterestAmount: number;

  totalPenaltyAmount: number;

  totalFeeAmount: number;

  totalAmount: number;

  allocatedAmount: number;

  outstandingAmount: number;

  currencyCode: string;

  metadata?: Record<string, unknown>;

  sourceEngine?: string | null;

  sourceType?: string | null;

  sourceId?: string | null;

  sourceVersion?: string | null;

  createdAt: string;

  updatedAt: string;

  createdBy?: string | null;

  updatedBy?: string | null;
}

export interface CreateStatutoryLiabilityInput {
  tenantId: string;

  financeTenantId: string;

  organizationId: string;

  financialYearId: string;

  countryCode: string;

  regime: string;

  adapterCode: string;

  jurisdictionCode?: string | null;

  liabilityCode: string;

  liabilityName: string;

  periodFrom: string;

  periodTo: string;

  dueDate: string;

  totalTaxableAmount: number;

  totalTaxAmount: number;

  totalInterestAmount?: number;

  totalPenaltyAmount?: number;

  totalFeeAmount?: number;

  currencyCode: string;

  metadata?: Record<string, unknown>;

  sourceEngine?: string | null;

  sourceType?: string | null;

  sourceId?: string | null;

  sourceVersion?: string | null;
}