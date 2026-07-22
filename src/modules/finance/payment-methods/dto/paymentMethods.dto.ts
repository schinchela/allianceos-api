import type {
  PaymentMethodDirection,
  PaymentMethodFamily,
  PaymentMethodStatus,
  PaymentMethodTransactionType,
} from "../types/paymentMethods.types";

export interface CreatePaymentMethodDto {
  code: string;
  name: string;
  description: string | null;
  methodFamily: PaymentMethodFamily;
  direction: PaymentMethodDirection;
  defaultSettlementAccountId: string | null;
  requiresInstrumentNumber: boolean;
  requiresInstrumentDate: boolean;
  requiresMaturityDate: boolean;
  requiresBankReference: boolean;
  requiresTransactionReference: boolean;
  clearingRequired: boolean;
  reconciliationRequired: boolean;
  cashEquivalent: boolean;
  supportedTransactionTypes: PaymentMethodTransactionType[];
  metadata: Record<string, unknown> | null;
}

export interface UpdatePaymentMethodDto
  extends Partial<CreatePaymentMethodDto> {
  expectedVersion: number;
  status?: PaymentMethodStatus;
}
