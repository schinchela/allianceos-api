import { BaseFinanceService } from "../../shared/base/BaseFinanceService";

import type {
  FinanceVoucherExecutionResult,
} from "../../voucher-framework";

import {
  financeVoucherPipelineService,
} from "../../voucher-framework";

import {
  DebitNotePipelineBuilder,
} from "../builders";

import { DebitNoteRules } from "../business-rules/debitNote.rules";

import type {
  CancelDebitNoteInput,
  CreateDebitNoteInput,
  DebitNote,
  DebitNoteListFilter,
  DebitNoteListItem,
  DebitNoteValidationResult,
  PostDebitNoteInput,
  UpdateDebitNoteInput,
} from "../entities";

import { DebitNoteRepository } from "../repositories/debitNote.repository";

import {
  validateCancelDebitNote,
  validateCreateDebitNote,
  validatePostDebitNote,
  validateUpdateDebitNote,
} from "../validators/debitNote.validators";

type DecisionPipelineOutput = {
  plan: {
    mandatoryInstructions: Array<{
      action: string;
      payload: Record<string, unknown>;
    }>;
  };
};

export class DebitNoteService extends BaseFinanceService {
  private readonly pipelineBuilder =
    new DebitNotePipelineBuilder();

  constructor(
    private readonly repository: DebitNoteRepository,
  ) {
    super();
  }

  async create(params: {
    tenantId: string;
    financeTenantId: string;
    userId: string | null;
    input: CreateDebitNoteInput;
  }): Promise<DebitNote> {
    const input = validateCreateDebitNote(params.input);

    DebitNoteRules.validateCreate(input);

    const validation =
      DebitNoteRules.calculateValidation(input.lines);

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
    input: UpdateDebitNoteInput;
  }): Promise<DebitNote> {
    const input = validateUpdateDebitNote(params.input);

    DebitNoteRules.validateUpdate(input);

    const validation = input.lines
      ? DebitNoteRules.calculateValidation(input.lines)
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
  }): Promise<DebitNote> {
    const note = await this.repository.getById({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      id: params.id,
    });

    DebitNoteRules.ensureDraft(note.status);

    const validation =
      this.calculateNoteValidation(note);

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
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    id: string;
  }): Promise<DebitNoteValidationResult> {
    const note = await this.repository.getById({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      id: params.id,
    });

    return this.calculateNoteValidation(note);
  }

  async post(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    id: string;
    userId: string | null;
    input: PostDebitNoteInput;
  }): Promise<FinanceVoucherExecutionResult<DebitNote>> {
    const input = validatePostDebitNote(params.input);

    const note = await this.repository.getById({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      id: params.id,
    });

    if (note.status === "POSTED" && note.postingRequestId) {
  return {
    document: note,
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
        postingRequestId: note.postingRequestId,
      },
    } as any,
  };
}
    DebitNoteRules.ensurePostable(note.status);

    const validation =
      this.calculateNoteValidation(note);

    if (!validation.isValid) {
      throw new Error(validation.errors.join("; "));
    }

    const pipelinePayloads =
      this.pipelineBuilder.buildPipelinePayloads(
        note,
        input,
        params.userId,
      );

    const frameworkExecution =
      await financeVoucherPipelineService.execute({
        eventCode: "ACCOUNTING_DEBIT_NOTE",
        voucherCode: "DEBIT_NOTE",

        tenantId: note.tenantId,
        financeTenantId: note.financeTenantId,
        organizationId: note.organizationId,
        financialYearId: note.financialYearId,

        sourceModule: "debit-note-engine",
        sourceDocumentId: note.id,
        sourceDocumentNumber:
          note.debitNoteNumber ?? undefined,
        sourceDocumentDate: note.debitNoteDate,

        pipelinePayloads,

        metadata: {
          frameworkMode: "EXECUTE",
          userId: params.userId ?? "system",
          db: this.repository.database,

          onPostingCreated: async (
            postingRequestId: string,
          ) => {
            await this.repository.markPosted({
              tenantId: note.tenantId,
              financeTenantId: note.financeTenantId,
              organizationId: note.organizationId,
              id: note.id,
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
              note,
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
        "Debit Note decision execution failed.",
      );
    }

    const updatedNote = await this.repository.getById({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      id: params.id,
    });

    return {
      document: updatedNote,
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
    input: CancelDebitNoteInput;
  }): Promise<DebitNote> {
    const input = validateCancelDebitNote(params.input);

    const note = await this.repository.getById({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      id: params.id,
    });

    DebitNoteRules.ensureCancellable(note.status);

    return this.repository.cancel({
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      tenantId: params.tenantId,
      id: params.id,
      reason: input.reason,
      userId: params.userId,
      now: this.now(),
    });
  }

  async get(params: {
    tenantId:string;
    financeTenantId: string;
    organizationId: string;
    id: string;
  }): Promise<DebitNote> {
    return this.repository.getById(params);
  }

  async list(params: {
    financeTenantId: string;
    organizationId: string;
    filters: DebitNoteListFilter;
  }): Promise<DebitNoteListItem[]> {
    return this.repository.list(params);
  }

  private calculateNoteValidation(
    note: DebitNote,
  ): DebitNoteValidationResult {
    return DebitNoteRules.calculateValidation(
      note.lines.map((line) => ({
        creditAccountId: line.creditAccountId,
        amount: line.amount,
        taxProfileId: line.taxProfileId ?? undefined,
        taxAmount: line.taxAmount,
        grossAmount: line.grossAmount,
        narration: line.narration ?? undefined,
        partyId: line.partyId ?? undefined,
        costCenterId: line.costCenterId ?? undefined,
        projectId: line.projectId ?? undefined,
      })),
    );
  }
}