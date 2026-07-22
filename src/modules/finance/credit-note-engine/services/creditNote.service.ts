import { BaseFinanceService } from "../../shared/base/BaseFinanceService";

import type {
  FinanceVoucherExecutionResult,
} from "../../voucher-framework";

import {
  financeVoucherPipelineService,
} from "../../voucher-framework";

import {
  CreditNotePipelineBuilder,
} from "../builders";

import { CreditNoteRules } from "../business-rules/creditNote.rules";

import type {
  CancelCreditNoteInput,
  CreateCreditNoteInput,
  CreditNote,
  CreditNoteListFilter,
  CreditNoteListItem,
  CreditNoteValidationResult,
  PostCreditNoteInput,
  UpdateCreditNoteInput,
} from "../entities";

import { CreditNoteRepository } from "../repositories/creditNote.repository";

import {
  validateCancelCreditNote,
  validateCreateCreditNote,
  validatePostCreditNote,
  validateUpdateCreditNote,
} from "../validators/creditNote.validators";

type DecisionPipelineOutput = {
  plan: {
    mandatoryInstructions: Array<{
      action: string;
      payload: Record<string, unknown>;
    }>;
  };
};

export class CreditNoteService extends BaseFinanceService {
  private readonly pipelineBuilder =
    new CreditNotePipelineBuilder();

  constructor(
    private readonly repository: CreditNoteRepository,
  ) {
    super();
  }

  async create(params: {
    tenantId: string;
    financeTenantId: string;
    userId: string | null;
    input: CreateCreditNoteInput;
  }): Promise<CreditNote> {
    const input = validateCreateCreditNote(params.input);

    CreditNoteRules.validateCreate(input);

    const validation =
      CreditNoteRules.calculateValidation(input.lines);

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
    input: UpdateCreditNoteInput;
  }): Promise<CreditNote> {
    const input = validateUpdateCreditNote(params.input);

    CreditNoteRules.validateUpdate(input);

    const validation = input.lines
      ? CreditNoteRules.calculateValidation(input.lines)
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
}): Promise<CreditNote> {
    const note = await this.repository.getById({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      id: params.id,
    });

   CreditNoteRules.ensureDraft(note.status);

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
  }): Promise<CreditNoteValidationResult> {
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
    input: PostCreditNoteInput;
  }): Promise<FinanceVoucherExecutionResult<CreditNote>> {
    const input = validatePostCreditNote(params.input);

    const note = await this.repository.getById({
    tenantId: params.tenantId,
    financeTenantId: params.financeTenantId,
    organizationId: params.organizationId,
    id: params.id,
});

if (
    note.status === "POSTED" &&
    note.postingRequestId
) {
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
                postingRequestId:
                    note.postingRequestId,
            },
        } as any,
    };
}
    CreditNoteRules.ensurePostable(note.status);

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
        eventCode: "ACCOUNTING_CREDIT_NOTE",
        voucherCode: "CREDIT_NOTE",

        tenantId: note.tenantId,
        financeTenantId: note.financeTenantId,
        organizationId: note.organizationId,
        financialYearId: note.financialYearId,

        sourceModule: "credit-note-engine",
        sourceDocumentId: note.id,
        sourceDocumentNumber:
          note.creditNoteNumber ?? undefined,
        sourceDocumentDate: note.creditNoteDate,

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
        "Credit Note decision execution failed.",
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
    input: CancelCreditNoteInput;
  }): Promise<CreditNote> {
    const input = validateCancelCreditNote(params.input);

    const note = await this.repository.getById({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      id: params.id,
    });

    CreditNoteRules.ensureCancellable(note.status);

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
    tenantId:string;
    financeTenantId: string;
    organizationId: string;
    id: string;
  }): Promise<CreditNote> {
    return this.repository.getById(params);
  }

  async list(params: {
    financeTenantId: string;
    organizationId: string;
    filters: CreditNoteListFilter;
  }): Promise<CreditNoteListItem[]> {
    return this.repository.list(params);
  }

  private calculateNoteValidation(
    note: CreditNote,
  ): CreditNoteValidationResult {
    return CreditNoteRules.calculateValidation(
      note.lines.map((line) => ({
        debitAccountId: line.debitAccountId,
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