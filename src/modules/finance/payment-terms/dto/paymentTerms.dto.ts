import type {
  PaymentTermApplicability,
  PaymentTermDueBasis,
  PaymentTermStatus,
} from "../types/paymentTerms.types";

export interface CreatePaymentTermDto {
  code: string;
  name: string;
  description: string | null;
  dueBasis: PaymentTermDueBasis;
  creditDays: number;
  graceDays: number;
  earlyDiscountPercent: number;
  earlyDiscountDays: number;
  applicability: PaymentTermApplicability;
  installmentEnabled: boolean;
  installmentMetadata: Record<string, unknown> | null;
}

export interface UpdatePaymentTermDto extends Partial<Omit<CreatePaymentTermDto, "code">> {
  code?: string;
  status?: PaymentTermStatus;
  expectedVersion: number;
}
