import type {
  StatutoryLiability,
} from "../entities";

export interface StatutorySettlementGenerationContext {
  tenantId: string;

  financeTenantId: string;

  organizationId: string;

  financialYearId: string;

  liabilities: StatutoryLiability[];

  metadata?: Record<string, unknown>;
}

export interface StatutorySettlementInstruction {
  generated: boolean;

  adapterCode: string;

  countryCode: string;

  paymentReference?: string | null;

  payload: unknown;

  reason: string;

  metadata?: Record<string, unknown>;
}