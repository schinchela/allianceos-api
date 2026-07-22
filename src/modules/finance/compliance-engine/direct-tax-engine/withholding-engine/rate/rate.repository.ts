import type {
  DirectTaxRateDefinition,
} from "./rate.types";

export interface DirectTaxRateQuery {
  tenantId: string;

  financeTenantId: string;

  organizationId: string;

  sectionReference: string;

  withholdingCode: string;

  paymentNatureCode: string;

  transactionDate: string;

  resident: boolean;

  isCompany?: boolean;

  metadata?: Record<string, unknown>;
}

export interface DirectTaxRateRepository {
  resolveRate(
    query: DirectTaxRateQuery,
  ): Promise<DirectTaxRateDefinition | null>;
}