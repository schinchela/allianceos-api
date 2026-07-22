import type { FinanceD1Database } from "../../shared/base/BaseFinanceRepository";

export type { FinanceD1Database };
export type PaymentTermStatus = "ACTIVE" | "INACTIVE";
export type PaymentTermDueBasis = "INVOICE_DATE" | "END_OF_MONTH";
export type PaymentTermApplicability = "CUSTOMER" | "VENDOR" | "BOTH";
