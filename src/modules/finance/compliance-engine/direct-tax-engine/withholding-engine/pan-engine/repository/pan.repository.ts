import type {
  DirectTaxPanDefinition,
} from "../entities";

export interface DirectTaxPanQuery {
  tenantId: string;

  financeTenantId: string;

  organizationId: string;

  pan: string | null;

  transactionDate: string;

  sectionReference: string;

  metadata?: Record<string, unknown>;
}

export interface DirectTaxPanRepository {
  resolvePan(
    query: DirectTaxPanQuery,
  ): Promise<DirectTaxPanDefinition | null>;
}