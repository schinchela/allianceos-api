import { BaseFinanceService } from "../../shared/base/BaseFinanceService";
import { NumberSeriesService } from "../../number-series/services/numberSeries.service";
import { PostingRepository } from "../../posting-engine/repositories/posting.repository";
import { PostingService } from "../../posting-engine/services/posting.service";

import type {
  FinanceVoucherExecutionResult,
} from "../../voucher-framework";

import {
  financeVoucherPipelineService,
} from "../../voucher-framework";

import {
  JournalVoucherPipelineBuilder,
} from "../builders";

import { JournalVoucherRules } from "../business-rules/journalVoucher.rules";

import type {
  CancelJournalVoucherInput,
  CreateJournalVoucherInput,
  JournalVoucher,
  JournalVoucherListFilter,
  JournalVoucherListItem,
  JournalVoucherValidationResult,
  PostJournalVoucherInput,
  ReverseJournalVoucherInput,
  UpdateJournalVoucherInput,
} from "../entities";

import { JournalVoucherRepository } from "../repositories/journalVoucher.repository";

import {
  validateCancelJournalVoucher,
  validateCreateJournalVoucher,
  validatePostJournalVoucher,
  validateReverseJournalVoucher,
  validateUpdateJournalVoucher,
} from "../validators/journalVoucher.validators";

type DecisionPipelineOutput = {
  plan: {
    mandatoryInstructions: Array<{
      action: string;
      payload: Record<string, unknown>;
    }>;
  };
};

export class JournalVoucherService extends BaseFinanceService {
  private readonly pipelineBuilder =
    new JournalVoucherPipelineBuilder();

  constructor(
    private readonly repository: JournalVoucherRepository,
  ) {
    super();
  }

  async create(params: {
    tenantId: string;
    financeTenantId: string;
    userId: string | null;
    input: CreateJournalVoucherInput;
  }): Promise<JournalVoucher> {
    const input = validateCreateJournalVoucher(params.input);

    const totals =
      JournalVoucherRules.calculateValidation(input.lines);

    const allocation = await new NumberSeriesService(
      this.repository.database as D1Database,
    ).allocateDefault({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: input.organizationId,
      financialYearId: input.financialYearId,
      documentType: "JOURNAL",
      userId: params.userId,
    });

    return this.repository.create({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      userId: params.userId,
      voucherNumber: allocation.generatedNumber,
      input,
      totals,
      now: this.now(),
    });
  }

  async update(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    id: string;
    userId: string | null;
    input: UpdateJournalVoucherInput;
  }): Promise<JournalVoucher> {
    const input = validateUpdateJournalVoucher(params.input);

    const totals = input.lines
      ? JournalVoucherRules.calculateValidation(input.lines)
      : null;

    return this.repository.update({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      id: params.id,
      input,
      totals,
      userId: params.userId,
      now: this.now(),
    });
  }

  async validate(params: {
    financeTenantId: string;
    organizationId: string;
    id: string;
    userId: string | null;
  }): Promise<JournalVoucher> {
    const voucher = await this.repository.getById({
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      id: params.id,
    });

    JournalVoucherRules.ensureDraft(voucher.status);

    JournalVoucherRules.validateLines(
      voucher.lines.map((line) => ({
        accountId: line.accountId,
        lineType: line.lineType,
        amount: line.amount,
        narration: line.narration,
        partyId: line.partyId,
        costCenterId: line.costCenterId,
        projectId: line.projectId,
      })),
    );

    return this.repository.markValidated({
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
  }): Promise<JournalVoucherValidationResult> {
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
    input: PostJournalVoucherInput;
  }): Promise<FinanceVoucherExecutionResult<JournalVoucher>> {
    const input = validatePostJournalVoucher(params.input);

    const voucher = await this.repository.getById({
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      id: params.id,
    });

    if (voucher.status === "POSTED" && voucher.postingRequestId) {
  return {
    document: voucher,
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

    JournalVoucherRules.ensurePostable(voucher.status);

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
        eventCode: "ACCOUNTING_JOURNAL",
        voucherCode: "JOURNAL",

        tenantId: voucher.tenantId,
        financeTenantId: voucher.financeTenantId,
        organizationId: voucher.organizationId,
        financialYearId: voucher.financialYearId,

        sourceModule: "journal-voucher-engine",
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
        "Journal Voucher decision execution failed.",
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
    financeTenantId: string;
    organizationId: string;
    id: string;
    userId: string | null;
    input: CancelJournalVoucherInput;
  }): Promise<JournalVoucher> {
    const input = validateCancelJournalVoucher(params.input);

    const voucher = await this.repository.getById({
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      id: params.id,
    });

    JournalVoucherRules.ensureCancellable(voucher.status);

    return this.repository.cancel({
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      id: params.id,
      reason: input.reason,
      userId: params.userId,
      now: this.now(),
    });
  }

  async reverse(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    id: string;
    userId: string | null;
    input: ReverseJournalVoucherInput;
  }): Promise<JournalVoucher> {
    const input =
      validateReverseJournalVoucher(
        params.input,
      );

    const voucher =
      await this.repository.getById({
        financeTenantId:
          params.financeTenantId,
        organizationId:
          params.organizationId,
        id: params.id,
      });

    JournalVoucherRules
      .ensureReversible(
        voucher.status,
      );

    if (!voucher.postingRequestId) {
      throw new Error(
        "Posted journal voucher has no posting request.",
      );
    }

    const postingService =
      new PostingService(
        new PostingRepository(
          this.repository
            .database as D1Database,
        ),
      );

    await postingService.reverseRequest(
      params.tenantId,
      params.financeTenantId,
      params.organizationId,
      voucher.postingRequestId,
      input.reason,
      params.userId,
    );

    return this.repository
      .markReversed({
        financeTenantId:
          params.financeTenantId,
        organizationId:
          params.organizationId,
        id: params.id,
        reason:
          input.reason,
        userId:
          params.userId,
        now:
          this.now(),
      });
  }

  async get(params: {
    financeTenantId: string;
    organizationId: string;
    id: string;
  }): Promise<JournalVoucher> {
    return this.repository.getById(params);
  }

  async list(params: {
    financeTenantId: string;
    organizationId: string;
    filters: JournalVoucherListFilter;
  }): Promise<JournalVoucherListItem[]> {
    return this.repository.list(params);
  }

  private calculateVoucherValidation(
    voucher: JournalVoucher,
  ): JournalVoucherValidationResult {
    return JournalVoucherRules.calculateValidation(
      voucher.lines.map((line) => ({
        accountId: line.accountId,
        lineType: line.lineType,
        amount: line.amount,
        narration: line.narration,
        partyId: line.partyId,
        costCenterId: line.costCenterId,
        projectId: line.projectId,
      })),
    );
  }
}