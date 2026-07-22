export type FinanceRecordStatus = "ACTIVE" | "INACTIVE";
export type FinanceTenantStatus = "ACTIVE" | "SUSPENDED";
export type FinanceTenantType = "ASSOCIATION" | "COMPANY" | "PROFESSIONAL_BODY" | "OTHER";

export interface FinanceD1Database {
  prepare(query: string): D1PreparedStatement;
}