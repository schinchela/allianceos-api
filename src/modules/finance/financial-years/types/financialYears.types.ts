export const FinanceFinancialYearStatus = {
  DRAFT: "DRAFT",
  OPEN: "OPEN",
  CLOSED: "CLOSED",
  LOCKED: "LOCKED",
} as const;

export const FinanceAccountingPeriodStatus = {
  OPEN: "OPEN",
  CLOSED: "CLOSED",
  LOCKED: "LOCKED",
} as const;

export type FinanceFinancialYearStatusCode =
  (typeof FinanceFinancialYearStatus)[keyof typeof FinanceFinancialYearStatus];

export type FinanceAccountingPeriodStatusCode =
  (typeof FinanceAccountingPeriodStatus)[keyof typeof FinanceAccountingPeriodStatus];

export type CreateFinancialYearDto = {
  organizationId: string;
  yearCode: string;
  yearName: string;
  startDate: string;
  endDate: string;
  status?: FinanceFinancialYearStatusCode;
  isCurrent?: boolean;
  notes?: string | null;
  generatePeriods?: boolean;
};

export type UpdateFinancialYearDto = Partial<
  Omit<CreateFinancialYearDto, "organizationId" | "generatePeriods">
>;

export type CreateAccountingPeriodDto = {
  organizationId: string;
  financialYearId: string;
  periodCode: string;
  periodName: string;
  periodType?: string;
  periodNumber: number;
  quarterNumber?: number | null;
  startDate: string;
  endDate: string;
  status?: FinanceAccountingPeriodStatusCode;
  isAdjustmentPeriod?: boolean;
  notes?: string | null;
};

export type UpdateAccountingPeriodDto = Partial<
  Omit<CreateAccountingPeriodDto, "organizationId" | "financialYearId">
>;