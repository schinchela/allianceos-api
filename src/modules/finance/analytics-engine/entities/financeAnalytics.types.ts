export type FinanceInsightSeverity =
  | "INFO"
  | "LOW"
  | "MEDIUM"
  | "HIGH"
  | "CRITICAL";

export type FinanceInsightStatus =
  | "OPEN"
  | "ACKNOWLEDGED"
  | "RESOLVED"
  | "DISMISSED";

export interface FinanceInsightEvidence {
  source:
    | "LEDGER"
    | "SALES_INVOICE"
    | "PURCHASE_INVOICE";
  sourceLabel: string;
  route: string;
  filters: Record<string, string>;
  measure: string;
}

export interface FinanceAnalyticsInsight {
  id: string;
  insightCode: string;
  category: string;
  title: string;
  summary: string;
  explanation: string;
  severity: FinanceInsightSeverity;
  confidence: number;
  status: FinanceInsightStatus;
  metricValue: number | null;
  comparisonValue: number | null;
  varianceValue: number | null;
  variancePercent: number | null;
  currencyCode: string | null;
  evidence: FinanceInsightEvidence[];
  generatedAt: string;
  resolutionNotes: string | null;
}


export interface FinancePerformanceSeriesPoint {
  month: string;
  monthLabel: string;
  sales: number;
  purchases: number;
  payments: number;
  contribution: number;
  revenuePurchaseRatio: number | null;
}

export interface FinancePerformanceAnalytics {
  months: number;
  periodFrom: string;
  periodTo: string;
  currencyCode: string;
  totals: {
    sales: number;
    purchases: number;
    payments: number;
    contribution: number;
    revenuePurchaseRatio: number | null;
  };
  growth: {
    salesPercent: number | null;
    purchasesPercent: number | null;
    paymentsPercent: number | null;
    contributionPercent: number | null;
  };
  bestMonth: {
    month: string | null;
    monthLabel: string | null;
    contribution: number;
  };
  weakestMonth: {
    month: string | null;
    monthLabel: string | null;
    contribution: number;
  };
  series: FinancePerformanceSeriesPoint[];
}


export interface FinanceCashflowSeriesPoint {
  month: string;
  monthLabel: string;
  receipts: number;
  payments: number;
  netCashMovement: number;
  cumulativeCashMovement: number;
  postedSales: number;
  postedPurchases: number;
  receiptRealizationRatio: number | null;
  paymentSettlementRatio: number | null;
}

export interface FinanceCashflowAnalytics {
  months: number;
  periodFrom: string;
  periodTo: string;
  currencyCode: string;
  totals: {
    receipts: number;
    payments: number;
    netCashMovement: number;
    postedSales: number;
    postedPurchases: number;
    receiptRealizationRatio: number | null;
    paymentSettlementRatio: number | null;
  };
  positiveMonthCount: number;
  negativeMonthCount: number;
  bestMonth: {
    month: string | null;
    monthLabel: string | null;
    netCashMovement: number;
  };
  weakestMonth: {
    month: string | null;
    monthLabel: string | null;
    netCashMovement: number;
  };
  series: FinanceCashflowSeriesPoint[];
}


export interface FinanceCounterpartyExposure {
  partyId: string;
  partyCode: string | null;
  displayName: string;
  amount: number;
  transactionCount: number;
  sharePercent: number;
}

export interface FinanceWorkingCapitalAnalytics {
  months: number;
  periodFrom: string;
  periodTo: string;
  currencyCode: string;
  totals: {
    sales: number;
    purchases: number;
    receipts: number;
    payments: number;
    salesReceiptGap: number;
    purchasePaymentGap: number;
    receiptConversionRatio: number | null;
    paymentConversionRatio: number | null;
  };
  customerConcentration: {
    topPartySharePercent: number;
    topFiveSharePercent: number;
    uniquePartyCount: number;
    riskLevel: "LOW" | "MEDIUM" | "HIGH";
    parties: FinanceCounterpartyExposure[];
  };
  vendorConcentration: {
    topPartySharePercent: number;
    topFiveSharePercent: number;
    uniquePartyCount: number;
    riskLevel: "LOW" | "MEDIUM" | "HIGH";
    parties: FinanceCounterpartyExposure[];
  };
  monthlyConversion: Array<{
    month: string;
    monthLabel: string;
    sales: number;
    receipts: number;
    purchases: number;
    payments: number;
    receiptConversionRatio: number | null;
    paymentConversionRatio: number | null;
  }>;
}


export interface FinanceProfitabilitySeriesPoint {
  month: string;
  monthLabel: string;
  revenue: number;
  purchaseCost: number;
  contribution: number;
  marginPercent: number | null;
  revenueGrowthPercent: number | null;
  contributionGrowthPercent: number | null;
}

export interface FinanceProfitabilityAnalytics {
  months: number;
  periodFrom: string;
  periodTo: string;
  currencyCode: string;
  totals: {
    revenue: number;
    purchaseCost: number;
    contribution: number;
    marginPercent: number | null;
  };
  profitableMonthCount: number;
  lossMonthCount: number;
  averageMonthlyMarginPercent: number | null;
  bestMonth: {
    month: string | null;
    monthLabel: string | null;
    contribution: number;
    marginPercent: number | null;
  };
  weakestMonth: {
    month: string | null;
    monthLabel: string | null;
    contribution: number;
    marginPercent: number | null;
  };
  series: FinanceProfitabilitySeriesPoint[];
}


export type FinanceControlRiskLevel =
  | "LOW"
  | "MEDIUM"
  | "HIGH"
  | "CRITICAL";

export interface FinanceControlAnomaly {
  id: string;
  anomalyType:
    | "HIGH_VALUE_LEDGER"
    | "DUPLICATE_PATTERN"
    | "ZERO_VALUE_LEDGER"
    | "WEEKEND_POSTING"
    | "ACCOUNT_CONCENTRATION"
    | "SALES_VALUE_SPIKE"
    | "PURCHASE_VALUE_SPIKE";
  title: string;
  summary: string;
  riskLevel: FinanceControlRiskLevel;
  riskScore: number;
  amount: number | null;
  occurrenceCount: number;
  evidenceRoute: string;
  evidenceFilters: Record<string, string>;
}

export interface FinanceControlAnalytics {
  periodFrom: string;
  periodTo: string;
  currencyCode: string;
  summary: {
    totalAnomalies: number;
    criticalCount: number;
    highCount: number;
    mediumCount: number;
    lowCount: number;
    averageRiskScore: number;
    controlHealthScore: number;
  };
  metrics: {
    ledgerLineCount: number;
    highValueLedgerCount: number;
    duplicatePatternCount: number;
    zeroValueLedgerCount: number;
    weekendPostingCount: number;
    topAccountSharePercent: number;
    salesSpikeCount: number;
    purchaseSpikeCount: number;
  };
  anomalies: FinanceControlAnomaly[];
}
