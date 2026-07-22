export type StatementValueType =
  | "AMOUNT"
  | "PERCENTAGE"
  | "RATIO"
  | "COUNT"
  | "DAYS"
  | "TEXT";

export type StatementPeriodType =
  | "MONTH"
  | "QUARTER"
  | "YEAR"
  | "CUSTOM";

export interface StatementPeriod {
  id: string;
  label: string;
  type: StatementPeriodType;
  fromDate: string;
  toDate: string;
  financialYearId?: string | null;
}

export interface StatementColumn {
  key: string;
  label: string;
  valueType: StatementValueType;
  period?: StatementPeriod | null;
}

export interface StatementRow {
  key: string;
  label: string;
  groupKey?: string | null;
  groupLabel?: string | null;
  accountId?: string | null;
  accountCode?: string | null;
  accountName?: string | null;
  accountType?: string | null;
  values: Record<string, number | string | null>;
  metadata?: Record<string, unknown>;
}

export interface VarianceValue {
  baseValue: number;
  comparisonValue: number;
  variance: number;
  variancePercentage: number | null;
}

export interface GrowthValue {
  previousValue: number;
  currentValue: number;
  growth: number;
  growthPercentage: number | null;
}

export interface CommonSizeValue {
  value: number;
  baseValue: number;
  percentage: number | null;
}

export interface TrendPoint {
  period: StatementPeriod;
  value: number;
  changeFromPrevious: number | null;
  changePercentageFromPrevious: number | null;
}

export interface RatioResult {
  code: string;
  name: string;
  category: string;
  numerator: number;
  denominator: number;
  value: number | null;
  displayValue: string;
  interpretation?: string | null;
  metadata?: Record<string, unknown>;
}

export interface DashboardKpi {
  code: string;
  label: string;
  value: number;
  valueType: StatementValueType;
  displayValue: string;
  comparison?: VarianceValue | null;
  trend?: TrendPoint[] | null;
  metadata?: Record<string, unknown>;
}

export interface StatementAnalyticsResult<TData = unknown> {
  columns: StatementColumn[];
  rows: StatementRow[];
  data: TData;
  metadata?: Record<string, unknown>;
}