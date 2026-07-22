/**
 * AllianceOS Finance
 * Voucher Framework
 *
 * File:
 * financeEvent.types.ts
 *
 * Package:
 * FIN-VCH-001
 */

export type FinanceEventDomain =
  | "ACCOUNTING"
  | "PURCHASE"
  | "SALES"
  | "BANKING_TREASURY"
  | "TAX_COMPLIANCE"
  | "INVENTORY"
  | "MANUFACTURING"
  | "FIXED_ASSETS"
  | "PAYROLL"
  | "INVESTMENTS";

export type FinanceEventCategory =
  | "ACCOUNTING"
  | "PURCHASE"
  | "SALES"
  | "BANKING"
  | "TREASURY"
  | "TAX"
  | "PAYROLL"
  | "ASSET"
  | "INVENTORY"
  | "MANUFACTURING"
  | "INVESTMENT"
  | "SYSTEM";

export interface FinanceEventDefinition {
  eventCode: string;

  eventName: string;

  domain: FinanceEventDomain;

  category: FinanceEventCategory;

  description?: string;

  enabled: boolean;

  metadata?: Record<string, unknown>;
}