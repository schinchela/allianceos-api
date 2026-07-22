export interface DirectTaxThresholdHistoryQuery {
  tenantId: string;

  financeTenantId: string;

  organizationId: string;

  financialYearId: string;

  partyId?: string | null;

  pan?: string | null;

  withholdingCode: string;

  paymentNatureCode: string;

  transactionDate: string;

  metadata?: Record<string, unknown>;
}

export interface DirectTaxThresholdHistory {
  aggregateFinancialYearAmount: number;

  previousDeductedAmount: number;

  previousTransactionCount: number;

  metadata?: Record<string, unknown>;
}

export interface DirectTaxThresholdRepository {
  getHistory(
    query: DirectTaxThresholdHistoryQuery,
  ): Promise<DirectTaxThresholdHistory>;
}