import { BaseFinanceService } from "../../shared/base/BaseFinanceService";
import { FinancePaymentApprovalService } from "../../payment-approval";

import type {
  FinanceVoucherExecutionResult,
} from "../../voucher-framework";

import {
  financeVoucherPipelineService,
} from "../../voucher-framework";

import {
  PaymentVoucherPipelineBuilder,
} from "../builders";

import { PaymentVoucherRules } from "../business-rules/paymentVoucher.rules";

import type {
  CancelPaymentVoucherInput,
  CreatePaymentVoucherInput,
  PaymentVoucher,
  PaymentVoucherListFilter,
  PaymentVoucherListItem,
  PaymentVoucherValidationResult,
  PostPaymentVoucherInput,
  UpdatePaymentVoucherInput,
} from "../entities";

import { PaymentVoucherRepository } from "../repositories/paymentVoucher.repository";

import {
  validateCancelPaymentVoucher,
  validateCreatePaymentVoucher,
  validatePostPaymentVoucher,
  validateUpdatePaymentVoucher,
} from "../validators/paymentVoucher.validators";

type DecisionPipelineOutput = {
  plan: {
    mandatoryInstructions: Array<{
      action: string;
      payload: Record<string, unknown>;
    }>;
  };
};

export class PaymentVoucherService extends BaseFinanceService {
  private readonly pipelineBuilder =
    new PaymentVoucherPipelineBuilder();

  constructor(
    private readonly repository: PaymentVoucherRepository,
  ) {
    super();
  }

  async create(params: {
    tenantId: string;
    financeTenantId: string;
    userId: string | null;
    input: CreatePaymentVoucherInput;
  }): Promise<PaymentVoucher> {
    const input = validateCreatePaymentVoucher(params.input);
    PaymentVoucherRules.validateCreate(input);

    const validation =
      PaymentVoucherRules.calculateValidation(input.lines);

    return this.repository.create({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      userId: params.userId,
      input,
      totalAmount: validation.totalAmount,
      now: this.now(),
    });
  }

  async update(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    id: string;
    userId: string | null;
    input: UpdatePaymentVoucherInput;
  }): Promise<PaymentVoucher> {
    const input = validateUpdatePaymentVoucher(params.input);
    PaymentVoucherRules.validateUpdate(input);

    const validation = input.lines
      ? PaymentVoucherRules.calculateValidation(input.lines)
      : null;

    return this.repository.update({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      id: params.id,
      input,
      totalAmount: validation?.totalAmount ?? null,
      userId: params.userId,
      now: this.now(),
    });
  }

 async validate(params: {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  id: string;
  userId: string | null;
}): Promise<PaymentVoucher> {
    const voucher = await this.repository.getById({
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      id: params.id,
    });

    PaymentVoucherRules.ensureDraft(voucher.status);

    const validation = this.calculateVoucherValidation(voucher);

    if (!validation.isValid) {
      throw new Error(validation.errors.join("; "));
    }

    return this.repository.markValidated({
  tenantId: params.tenantId,
  financeTenantId: params.financeTenantId,
  organizationId: params.organizationId,
  id: params.id,
  userId: params.userId,
  now: this.now(),
});
  }

  async calculateValidation(params: {
    financeTenantId: string;
    organizationId: string;
    id: string;
  }): Promise<PaymentVoucherValidationResult> {
    const voucher = await this.repository.getById({
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      id: params.id,
    });

    return this.calculateVoucherValidation(voucher);
  }

  async post(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    id: string;
    userId: string | null;
    input: PostPaymentVoucherInput;
  }): Promise<FinanceVoucherExecutionResult<PaymentVoucher>> {
    const input = validatePostPaymentVoucher(params.input);

    const voucher = await this.repository.getById({
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      id: params.id,
    });

    if (
  voucher.status === "POSTED" &&
  voucher.postingRequestId
) {
  return {
    document: voucher,
    decision: {
      plan: {
        mandatoryInstructions: [],
      },
    },
    frameworkExecution: {
      success: true,
      pipelineResults: {},
      metadata: {
        idempotent: true,
        postingRequestId:
          voucher.postingRequestId,
      },
    } as any,
  };
}
    PaymentVoucherRules.ensurePostable(voucher.status);

    const validation = this.calculateVoucherValidation(voucher);

    if (!validation.isValid) {
      throw new Error(validation.errors.join("; "));
    }

    await new FinancePaymentApprovalService(
      this.repository.database,
    ).assertApprovedOrCreate({
      tenantId: voucher.tenantId,
      financeTenantId: voucher.financeTenantId,
      organizationId: voucher.organizationId,
      paymentType: "PAYMENT_VOUCHER",
      paymentId: voucher.id,
      amount: voucher.totalAmount,
      currencyCode: "INR",
      title:
        `Payment Voucher ${voucher.voucherNumber || voucher.id}`,
      description:
        voucher.narration ||
        "Payment Voucher requires approval before posting.",
      userId: params.userId,
    });

    const pipelinePayloads =
      this.pipelineBuilder.buildPipelinePayloads(
        voucher,
        input,
        params.userId,
      );

    const frameworkExecution =
      await financeVoucherPipelineService.execute({
        eventCode: "ACCOUNTING_PAYMENT",
        voucherCode: "PAYMENT",

        tenantId: voucher.tenantId,
        financeTenantId: voucher.financeTenantId,
        organizationId: voucher.organizationId,
        financialYearId: voucher.financialYearId,

        sourceModule: "payment-voucher-engine",
        sourceDocumentId: voucher.id,
        sourceDocumentNumber:
          voucher.voucherNumber ?? undefined,
        sourceDocumentDate: voucher.voucherDate,

        pipelinePayloads,

        metadata: {
          frameworkMode: "EXECUTE",
          userId: params.userId ?? "system",
          db: this.repository.database,

          onPostingCreated: async (
            postingRequestId: string,
          ) => {
            await this.repository.markPosted({
              financeTenantId: voucher.financeTenantId,
              organizationId: voucher.organizationId,
              tenantId: voucher.tenantId,
              id: voucher.id,
              postingRequestId,
              userId: params.userId,
              now: this.now(),
            });
          },

          buildReportingInput: ({
            postingRequestId,
          }: {
            postingRequestId: string;
            taxDetermination: unknown;
            reportingPayload: unknown;
          }) =>
            this.pipelineBuilder.buildReportingPosting(
              voucher,
              postingRequestId,
              params.userId,
            ),
        },
      });

    const decisionPipelineResult =
      frameworkExecution.pipelineResults.decision;

    const decisionResult =
      decisionPipelineResult?.output?.decision as
        | DecisionPipelineOutput
        | undefined;

    if (
      !frameworkExecution.success ||
      !decisionPipelineResult?.success ||
      !decisionResult
    ) {
      throw new Error(
        "Payment Voucher decision execution failed.",
      );
    }

    const updatedVoucher = await this.repository.getById({
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      id: params.id,
    });

    return {
      document: updatedVoucher,
      decision: decisionResult,
      frameworkExecution,
    };
  }

  async cancel(params: {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  id: string;
  userId: string | null;
  input: CancelPaymentVoucherInput;
}): Promise<PaymentVoucher> {
    const input = validateCancelPaymentVoucher(params.input);

    const voucher = await this.repository.getById({
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      id: params.id,
    });

    PaymentVoucherRules.ensureCancellable(voucher.status);

   return this.repository.cancel({
  tenantId: params.tenantId,
  financeTenantId: params.financeTenantId,
  organizationId: params.organizationId,
  id: params.id,
  reason: input.reason,
  userId: params.userId,
  now: this.now(),
});
  }

  async get(params: {
    financeTenantId: string;
    organizationId: string;
    id: string;
  }): Promise<PaymentVoucher> {
    return this.repository.getById(params);
  }

  async list(params: {
    financeTenantId: string;
    organizationId: string;
    filters: PaymentVoucherListFilter;
  }): Promise<PaymentVoucherListItem[]> {
    return this.repository.list(params);
  }

  private calculateVoucherValidation(
    voucher: PaymentVoucher,
  ): PaymentVoucherValidationResult {
    return PaymentVoucherRules.calculateValidation(
      voucher.lines.map((line) => ({
        expenseAccountId: line.expenseAccountId,
        amount: line.amount,
        narration: line.narration ?? undefined,
        partyId: line.partyId ?? undefined,
        costCenterId: line.costCenterId ?? undefined,
        projectId: line.projectId ?? undefined,
      })),
    );
  }
}