import { BaseFinanceService } from "../../shared/base/BaseFinanceService";
import { NumberSeriesService } from "../../number-series/services/numberSeries.service";

import type {
  FinanceVoucherExecutionResult,
} from "../../voucher-framework";

import {
  financeVoucherPipelineService,
} from "../../voucher-framework";

import {
  ContraVoucherPipelineBuilder,
} from "../builders";

import { ContraVoucherRules } from "../business-rules/contraVoucher.rules";

import type {
  CancelContraVoucherInput,
  ContraVoucher,
  ContraVoucherListFilter,
  ContraVoucherListItem,
  ContraVoucherValidationResult,
  CreateContraVoucherInput,
  PostContraVoucherInput,
  UpdateContraVoucherInput,
} from "../entities";

import { ContraVoucherRepository } from "../repositories/contraVoucher.repository";

import {
  validateCancelContraVoucher,
  validateCreateContraVoucher,
  validatePostContraVoucher,
  validateUpdateContraVoucher,
} from "../validators/contraVoucher.validators";

type DecisionPipelineOutput = {
  plan: {
    mandatoryInstructions: Array<{
      action: string;
      payload: Record<string, unknown>;
    }>;
  };
};

export class ContraVoucherService extends BaseFinanceService {
  private readonly pipelineBuilder =
    new ContraVoucherPipelineBuilder();

  constructor(
    private readonly repository: ContraVoucherRepository,
  ) {
    super();
  }

  async create(params: {
    tenantId: string;
    financeTenantId: string;
    userId: string | null;
    input: CreateContraVoucherInput;
  }): Promise<ContraVoucher> {
    const input = validateCreateContraVoucher(params.input);

    ContraVoucherRules.validateCreate(input);

    const allocation = await new NumberSeriesService(
      this.repository.database as D1Database,
    ).allocateDefault({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: input.organizationId,
      financialYearId: input.financialYearId,
      documentType: "CONTRA",
      userId: params.userId,
    });

    return this.repository.create({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      userId: params.userId,
      voucherNumber: allocation.generatedNumber,
      input,
      now: this.now(),
    });
  }

  async update(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    id: string;
    userId: string | null;
    input: UpdateContraVoucherInput;
  }): Promise<ContraVoucher> {
    const input = validateUpdateContraVoucher(params.input);

    ContraVoucherRules.validateUpdate(input);

    return this.repository.update({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      id: params.id,
      input,
      userId: params.userId,
      now: this.now(),
    });
  }

  async validate(params: {
    tenantId:string;
    financeTenantId: string;
    organizationId: string;
    id: string;
    userId: string | null;
  }): Promise<ContraVoucher> {
    const voucher = await this.repository.getById({
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      id: params.id,
    });

    ContraVoucherRules.ensureDraft(voucher.status);

    const validation =
      this.calculateVoucherValidation(voucher);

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
  }): Promise<ContraVoucherValidationResult> {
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
    input: PostContraVoucherInput;
  }): Promise<FinanceVoucherExecutionResult<ContraVoucher>> {
    const input = validatePostContraVoucher(params.input);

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

    ContraVoucherRules.ensurePostable(voucher.status);

    const validation =
      this.calculateVoucherValidation(voucher);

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
        eventCode: "ACCOUNTING_CONTRA",
        voucherCode: "CONTRA",

        tenantId: voucher.tenantId,
        financeTenantId: voucher.financeTenantId,
        organizationId: voucher.organizationId,
        financialYearId: voucher.financialYearId,

        sourceModule: "contra-voucher-engine",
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
        "Contra Voucher decision execution failed.",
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
    tenantId:string;
    financeTenantId: string;
    organizationId: string;
    id: string;
    userId: string | null;
    input: CancelContraVoucherInput;
  }): Promise<ContraVoucher> {
    const input = validateCancelContraVoucher(params.input);

    const voucher = await this.repository.getById({
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      id: params.id,
    });

    ContraVoucherRules.ensureCancellable(voucher.status);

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
  }): Promise<ContraVoucher> {
    return this.repository.getById(params);
  }

  async list(params: {
    financeTenantId: string;
    organizationId: string;
    filters: ContraVoucherListFilter;
  }): Promise<ContraVoucherListItem[]> {
    return this.repository.list(params);
  }

  private calculateVoucherValidation(
    voucher: ContraVoucher,
  ): ContraVoucherValidationResult {
    return ContraVoucherRules.calculateValidation({
      fromAccountId: voucher.fromAccountId,
      toAccountId: voucher.toAccountId,
      amount: voucher.amount,
    });
  }
}