import { PaymentVoucherRepository } from "../../payment-voucher-engine/repositories/paymentVoucher.repository";
import { PaymentVoucherService } from "../../payment-voucher-engine/services/paymentVoucher.service";
import type {
  CreatePaymentVoucherInput,
  PaymentMode,
  PaymentVoucher,
} from "../../payment-voucher-engine/entities";
import type { StatutorySettlementInstruction } from "../providers";

type SettlementInstructionPayload = {
  totalAmount?: number;
  challanType?: string;
  taxType?: string;
  liabilities?: Array<{
    liabilityId?: string;
    liabilityCode?: string;
    liabilityName?: string;
    dueDate?: string;
    outstandingAmount?: number;
    metadata?: Record<string, unknown>;
  }>;
};

export interface CreatePaymentFromStatutorySettlementInput {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId: string;

  settlementInstruction: StatutorySettlementInstruction;

  voucherDate: string;
  paymentMode: PaymentMode;
  paymentAccountId: string;
  expenseAccountId: string;

  payeePartyId?: string | null;
  referenceNumber?: string | null;
  narration?: string | null;
  instrumentNumber?: string | null;
  instrumentDate?: string | null;
  bankReferenceNumber?: string | null;

  userId?: string | null;
}

export class SettlementPaymentBridgeService {
  constructor(private readonly db: D1Database) {}

  async createPaymentVoucher(
    input: CreatePaymentFromStatutorySettlementInput,
  ): Promise<PaymentVoucher> {
    const service = new PaymentVoucherService(
      new PaymentVoucherRepository(this.db),
    );

    const paymentInput = this.buildPaymentVoucherInput(input);

    return service.create({
      tenantId: input.tenantId,
      financeTenantId: input.financeTenantId,
      userId: input.userId ?? null,
      input: paymentInput,
    });
  }

  private buildPaymentVoucherInput(
    input: CreatePaymentFromStatutorySettlementInput,
  ): CreatePaymentVoucherInput {
    const payload =
      input.settlementInstruction.payload as SettlementInstructionPayload;

    const totalAmount = Number(payload.totalAmount ?? 0);

    if (!Number.isFinite(totalAmount) || totalAmount <= 0) {
      throw new Error(
        "Statutory settlement payment requires a positive total amount.",
      );
    }

    const liabilities = Array.isArray(payload.liabilities)
      ? payload.liabilities
      : [];

    const narration =
      input.narration ??
      `${payload.taxType ?? "Statutory"} payment - ${
        payload.challanType ?? input.settlementInstruction.adapterCode
      }`;

    return {
      organizationId: input.organizationId,
      financialYearId: input.financialYearId,
      voucherDate: input.voucherDate,
      paymentMode: input.paymentMode,
      paymentAccountId: input.paymentAccountId,
      payeePartyId: input.payeePartyId ?? undefined,
      referenceNumber:
        input.referenceNumber ??
        input.settlementInstruction.paymentReference ??
        undefined,
      narration,
      instrumentNumber: input.instrumentNumber ?? undefined,
      instrumentDate: input.instrumentDate ?? undefined,
      bankReferenceNumber: input.bankReferenceNumber ?? undefined,

      settlements: liabilities.map((liability) => ({
        obligationId:
          liability.liabilityId ??
          input.settlementInstruction.adapterCode,
        amount: Number(liability.outstandingAmount ?? 0),
        remarks:
          liability.liabilityName ??
          input.settlementInstruction.reason,
        metadata: {
          ...(liability.metadata ?? {}),
          adapterCode: input.settlementInstruction.adapterCode,
          countryCode: input.settlementInstruction.countryCode,
          challanType: payload.challanType ?? null,
          taxType: payload.taxType ?? null,
          liabilityCode: liability.liabilityCode ?? null,
        },
      })) as any,

      lines: [
        {
          expenseAccountId: input.expenseAccountId,
          amount: totalAmount,
          narration,
        },
      ],
    };
  }
}