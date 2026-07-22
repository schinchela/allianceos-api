import { BaseFinanceService } from "../../shared/base/BaseFinanceService";

import type {
  FinanceVoucherExecutionResult,
} from "../../voucher-framework";

import {
  financeVoucherPipelineService,
} from "../../voucher-framework";

import {
  ReceiptVoucherPipelineBuilder,
} from "../builders";

import { ReceiptVoucherRules } from "../business-rules/receiptVoucher.rules";

import type {
  CancelReceiptVoucherInput,
  CreateReceiptVoucherInput,
  PostReceiptVoucherInput,
  ReceiptVoucher,
  ReceiptVoucherListFilter,
  ReceiptVoucherListItem,
  ReceiptVoucherValidationResult,
  UpdateReceiptVoucherInput,
} from "../entities";

import { ReceiptVoucherRepository } from "../repositories/receiptVoucher.repository";

import {
  validateCancelReceiptVoucher,
  validateCreateReceiptVoucher,
  validatePostReceiptVoucher,
  validateUpdateReceiptVoucher,
} from "../validators/receiptVoucher.validators";

type DecisionPipelineOutput = {
  plan: {
    mandatoryInstructions: Array<{
      action: string;
      payload: Record<string, unknown>;
    }>;
  };
};

export class ReceiptVoucherService extends BaseFinanceService {
  private readonly pipelineBuilder =
    new ReceiptVoucherPipelineBuilder();

  constructor(
    private readonly repository: ReceiptVoucherRepository,
  ) {
    super();
  }

  async create(params: {
    tenantId: string;
    financeTenantId: string;
    userId: string | null;
    input: CreateReceiptVoucherInput;
  }): Promise<ReceiptVoucher> {
    const input = validateCreateReceiptVoucher(params.input);
    ReceiptVoucherRules.validateCreate(input);

    const validation =
      ReceiptVoucherRules.calculateValidation(input.lines);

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
    input: UpdateReceiptVoucherInput;
  }): Promise<ReceiptVoucher> {
    const input = validateUpdateReceiptVoucher(params.input);
    ReceiptVoucherRules.validateUpdate(input);

    const validation = input.lines
      ? ReceiptVoucherRules.calculateValidation(input.lines)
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
}): Promise<ReceiptVoucher> {
    const voucher = await this.repository.getById({
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      id: params.id,
    });

    ReceiptVoucherRules.ensureDraft(voucher.status);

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
  }): Promise<ReceiptVoucherValidationResult> {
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
    input: PostReceiptVoucherInput;
  }): Promise<FinanceVoucherExecutionResult<ReceiptVoucher>> {
    const input = validatePostReceiptVoucher(params.input);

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
        postingRequestId: voucher.postingRequestId,
      },
    } as any,
  };
}

    ReceiptVoucherRules.ensurePostable(voucher.status);

    const validation = this.calculateVoucherValidation(voucher);

    if (!validation.isValid) {
      throw new Error(validation.errors.join("; "));
    }

    const pipelinePayloads =
      this.pipelineBuilder.buildPipelinePayloads(
        voucher,
        input,
        params.userId,
      );

    const frameworkExecution =
      await financeVoucherPipelineService.execute({
        eventCode: "ACCOUNTING_RECEIPT",
        voucherCode: "RECEIPT",

        tenantId: voucher.tenantId,
        financeTenantId: voucher.financeTenantId,
        organizationId: voucher.organizationId,
        financialYearId: voucher.financialYearId,

        sourceModule: "receipt-voucher-engine",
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
              tenantId: voucher.tenantId,
              financeTenantId: voucher.financeTenantId,
              organizationId: voucher.organizationId,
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
        "Receipt Voucher decision execution failed.",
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
  input: CancelReceiptVoucherInput;
}): Promise<ReceiptVoucher> {
    const input = validateCancelReceiptVoucher(params.input);

    const voucher = await this.repository.getById({
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      id: params.id,
    });

    ReceiptVoucherRules.ensureCancellable(voucher.status);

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
  }): Promise<ReceiptVoucher> {
    return this.repository.getById(params);
  }

  async list(params: {
    financeTenantId: string;
    organizationId: string;
    filters: ReceiptVoucherListFilter;
  }): Promise<ReceiptVoucherListItem[]> {
    return this.repository.list(params);
  }

  private calculateVoucherValidation(
    voucher: ReceiptVoucher,
  ): ReceiptVoucherValidationResult {
    return ReceiptVoucherRules.calculateValidation(
      voucher.lines.map((line) => ({
        incomeAccountId: line.incomeAccountId,
        amount: line.amount,
        narration: line.narration ?? undefined,
        partyId: line.partyId ?? undefined,
        costCenterId: line.costCenterId ?? undefined,
        projectId: line.projectId ?? undefined,
      })),
    );
  }
}