export type FinanceAccountType = "ASSET" | "LIABILITY" | "EQUITY" | "INCOME" | "EXPENSE";

export type FinanceNaturalBalance = "DEBIT" | "CREDIT";

export type FinanceRecordStatus = "ACTIVE" | "INACTIVE";

export interface FinanceD1Database {
  prepare(query: string): D1PreparedStatement;
}