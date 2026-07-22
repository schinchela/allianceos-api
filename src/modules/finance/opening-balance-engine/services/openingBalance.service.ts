import { BaseFinanceService } from "../../shared/base/BaseFinanceService";

import type {
  FinanceVoucherExecutionResult,
} from "../../voucher-framework";

import {
  financeVoucherPipelineService,
} from "../../voucher-framework";

import {
  OpeningBalancePipelineBuilder,
} from "../builders";

import { ReferenceResolutionService, TransactionImpactPreviewService } from "../../transaction-foundation";

import { OpeningBalanceRules } from "../business-rules/OpeningBalanceRules";

import type {
  OpeningBalanceBatch,
  OpeningBalanceEvent,
  OpeningBalanceLine,
} from "../entities/openingBalance.types";

import {
  serializeOpeningBalanceEventPayload,
  type OpeningBalanceEventName,
} from "../events/openingBalance.events";

import {
  OpeningBalanceRepository,
  type CreateOpeningBalanceBatchRecord,
  type CreateOpeningBalanceLineRecord,
} from "../repositories/openingBalance.repository";

export interface CreateOpeningBalanceBatchInput {
  tenantId: string;
  organizationId: string;
  financialYearId: string;
  batchNumber?: string | null;
  openingDate?: string | null;
  remarks?: string | null;
  userId: string | null;
}

export interface UpdateOpeningBalanceBatchInput {
  tenantId: string;
  organizationId: string;
  batchId: string;
  openingDate?: string | null;
  remarks?: string | null;
  userId: string | null;
}

export interface CreateOpeningBalanceLineInput {
  tenantId: string;
  organizationId: string;
  batchId: string;
  accountId: string;
  partyId?: string | null;
  debit: number;
  credit: number;
  remarks?: string | null;
  userId: string | null;
}

export interface UpdateOpeningBalanceLineInput {
  tenantId: string;
  organizationId: string;
  batchId: string;
  lineId: string;
  accountId: string;
  partyId?: string | null;
  debit: number;
  credit: number;
  remarks?: string | null;
  userId: string | null;
}

export class OpeningBalanceService extends BaseFinanceService {
  private readonly pipelineBuilder =
    new OpeningBalancePipelineBuilder();

  constructor(
    private readonly repository: OpeningBalanceRepository,
  ) {
    super();
  }

  async listBatches(
    tenantId: string,
    organizationId: string,
  ): Promise<OpeningBalanceBatch[]> {
    return this.repository.listBatches(
      tenantId,
      organizationId,
    );
  }

  async getBatch(
    tenantId: string,
    organizationId: string,
    batchId: string,
  ): Promise<{
    batch: OpeningBalanceBatch;
    lines: OpeningBalanceLine[];
  }> {
    const batch = this.ensureFound(
      await this.repository.getBatchById(
        tenantId,
        organizationId,
        batchId,
      ),
      "Opening balance batch not found.",
    );

    const lines =
      await this.repository.listLines(batch.id);

    return { batch, lines };
  }


  async listEvents(
    tenantId: string,
    organizationId: string,
    batchId: string,
  ): Promise<OpeningBalanceEvent[]> {
    this.ensureFound(
      await this.repository.getBatchById(
        tenantId,
        organizationId,
        batchId,
      ),
      "Opening balance batch not found.",
    );

    return this.repository.listEvents(
      batchId,
    );
  }

  async createBatch(
    input: CreateOpeningBalanceBatchInput,
  ): Promise<OpeningBalanceBatch> {
    const existing =
      await this.repository.findBatchByFinancialYear(
        input.tenantId,
        input.organizationId,
        input.financialYearId,
      );

    if (existing && existing.status !== "CANCELLED") {
      this.conflict(
        "Opening balance batch already exists for this financial year.",
        {
          code: "DUPLICATE_BATCH",
          financialYearId: input.financialYearId,
          existingBatchId: existing.id,
        },
      );
    }

    const now = this.now();

    const record: CreateOpeningBalanceBatchRecord = {
      id: this.createId("fob"),
      tenantId: this.normalizeTenantCode(input.tenantId),
      organizationId: input.organizationId,
      financialYearId: input.financialYearId,
      batchNumber:
        input.batchNumber?.trim() ||
        `OB-${now.slice(0, 10).replace(/-/g, "")}`,
      openingDate: input.openingDate ?? null,
      remarks: this.optionalString(input.remarks ?? null),
      createdBy: input.userId,
      now,
    };

    await this.repository.createBatch(record);

    await this.recordEvent(
      record.id,
      "OpeningBalanceCreated",
      {
        financialYearId: record.financialYearId,
        batchNumber: record.batchNumber,
      },
      input.userId,
    );

    return this.ensureFound(
      await this.repository.getBatchById(
        record.tenantId,
        record.organizationId,
        record.id,
      ),
      "Opening balance batch not found after create.",
    );
  }

  async updateBatch(
    input: UpdateOpeningBalanceBatchInput,
  ): Promise<OpeningBalanceBatch> {
    const batch = this.ensureFound(
      await this.repository.getBatchById(
        input.tenantId,
        input.organizationId,
        input.batchId,
      ),
      "Opening balance batch not found.",
    );

    const decision =
      OpeningBalanceRules.canEditBatch(batch);

    if (!decision.allowed) {
      this.conflict(decision.reason, decision);
    }

    await this.repository.updateBatch({
      id: input.batchId,
      tenantId: input.tenantId,
      organizationId: input.organizationId,
      openingDate: input.openingDate ?? batch.openingDate,
      remarks: this.optionalString(input.remarks ?? null),
      updatedBy: input.userId,
      now: this.now(),
    });

    await this.recordEvent(
      input.batchId,
      "OpeningBalanceUpdated",
      {
        remarks: input.remarks ?? null,
      },
      input.userId,
    );

    return this.ensureFound(
      await this.repository.getBatchById(
        input.tenantId,
        input.organizationId,
        input.batchId,
      ),
      "Opening balance batch not found after update.",
    );
  }

  async deleteDraftBatch(
    tenantId: string,
    organizationId: string,
    batchId: string,
    userId: string | null,
  ): Promise<void> {
    const batch = this.ensureFound(
      await this.repository.getBatchById(
        tenantId,
        organizationId,
        batchId,
      ),
      "Opening balance batch not found.",
    );

    const decision =
      OpeningBalanceRules.canDeleteBatch(batch);

    if (!decision.allowed) {
      this.conflict(decision.reason, decision);
    }

    await this.repository.deleteDraftBatch(
      tenantId,
      organizationId,
      batchId,
      userId,
      this.now(),
    );

    await this.recordEvent(
      batchId,
      "OpeningBalanceCancelled",
      {
        reason: "Draft batch deleted.",
      },
      userId,
    );
  }

  async addLine(
    input: CreateOpeningBalanceLineInput,
  ): Promise<OpeningBalanceLine[]> {
    const batch = this.ensureFound(
      await this.repository.getBatchById(
        input.tenantId,
        input.organizationId,
        input.batchId,
      ),
      "Opening balance batch not found.",
    );

    const editDecision =
      OpeningBalanceRules.canEditBatch(batch);

    if (!editDecision.allowed) {
      this.conflict(editDecision.reason, editDecision);
    }

    const amountDecision =
      OpeningBalanceRules.validateLineAmount({
        debit: input.debit,
        credit: input.credit,
      });

    if (!amountDecision.allowed) {
      this.validation({
        amount: amountDecision.reason,
      });
    }

    const references = new ReferenceResolutionService(this.repository.database);
    await references.resolveAccount(input.tenantId, input.organizationId, input.accountId, { postingAllowed: true });
    if (input.partyId) await references.resolveParty(input.tenantId, input.organizationId, input.partyId);

    const now = this.now();

    const record: CreateOpeningBalanceLineRecord = {
      id: this.createId("fobl"),
      batchId: input.batchId,
      accountId: input.accountId,
      partyId: input.partyId ?? null,
      debit: Number(input.debit || 0),
      credit: Number(input.credit || 0),
      remarks: this.optionalString(input.remarks ?? null),
      createdBy: input.userId,
      now,
    };

    await this.repository.createLine(record);

    await this.recalculateTotals(
      input.tenantId,
      input.organizationId,
      input.batchId,
      input.userId,
    );

    await this.recordEvent(
      input.batchId,
      "OpeningBalanceLineAdded",
      {
        lineId: record.id,
        accountId: record.accountId,
        debit: record.debit,
        credit: record.credit,
      },
      input.userId,
    );

    return this.repository.listLines(input.batchId);
  }

  async updateLine(
    input: UpdateOpeningBalanceLineInput,
  ): Promise<OpeningBalanceLine[]> {
    const batch = this.ensureFound(
      await this.repository.getBatchById(
        input.tenantId,
        input.organizationId,
        input.batchId,
      ),
      "Opening balance batch not found.",
    );

    const editDecision =
      OpeningBalanceRules.canEditBatch(batch);

    if (!editDecision.allowed) {
      this.conflict(editDecision.reason, editDecision);
    }

    const amountDecision =
      OpeningBalanceRules.validateLineAmount({
        debit: input.debit,
        credit: input.credit,
      });

    if (!amountDecision.allowed) {
      this.validation({
        amount: amountDecision.reason,
      });
    }

    const references = new ReferenceResolutionService(this.repository.database);
    await references.resolveAccount(input.tenantId, input.organizationId, input.accountId, { postingAllowed: true });
    if (input.partyId) await references.resolveParty(input.tenantId, input.organizationId, input.partyId);

    await this.repository.updateLine({
      id: input.lineId,
      batchId: input.batchId,
      accountId: input.accountId,
      partyId: input.partyId ?? null,
      debit: Number(input.debit || 0),
      credit: Number(input.credit || 0),
      remarks: this.optionalString(input.remarks ?? null),
      updatedBy: input.userId,
      now: this.now(),
    });

    await this.recalculateTotals(
      input.tenantId,
      input.organizationId,
      input.batchId,
      input.userId,
    );

    await this.recordEvent(
      input.batchId,
      "OpeningBalanceLineUpdated",
      {
        lineId: input.lineId,
        debit: input.debit,
        credit: input.credit,
      },
      input.userId,
    );

    return this.repository.listLines(input.batchId);
  }

  async deleteLine(
    tenantId: string,
    organizationId: string,
    batchId: string,
    lineId: string,
    userId: string | null,
  ): Promise<OpeningBalanceLine[]> {
    const batch = this.ensureFound(
      await this.repository.getBatchById(
        tenantId,
        organizationId,
        batchId,
      ),
      "Opening balance batch not found.",
    );

    const editDecision =
      OpeningBalanceRules.canEditBatch(batch);

    if (!editDecision.allowed) {
      this.conflict(editDecision.reason, editDecision);
    }

    await this.repository.deleteLine(
      batchId,
      lineId,
    );

    await this.recalculateTotals(
      tenantId,
      organizationId,
      batchId,
      userId,
    );

    await this.recordEvent(
      batchId,
      "OpeningBalanceLineDeleted",
      { lineId },
      userId,
    );

    return this.repository.listLines(batchId);
  }

  async validateBatch(
    tenantId: string,
    organizationId: string,
    batchId: string,
    userId: string | null,
  ): Promise<OpeningBalanceBatch> {
    const batch = this.ensureFound(
      await this.repository.getBatchById(
        tenantId,
        organizationId,
        batchId,
      ),
      "Opening balance batch not found.",
    );

    const canValidate =
      OpeningBalanceRules.canValidateBatch(batch);

    if (!canValidate.allowed) {
      this.conflict(canValidate.reason, canValidate);
    }

    const summary =
      await this.recalculateTotals(
        tenantId,
        organizationId,
        batchId,
        userId,
      );

    const totalsDecision =
      OpeningBalanceRules.validateBatchTotals(
        summary.totalDebit,
        summary.totalCredit,
      );

    if (!totalsDecision.allowed) {
      this.conflict(
        totalsDecision.reason,
        totalsDecision,
      );
    }

    await this.repository.markValidated(
  tenantId,
  organizationId,
  batchId,
  userId,
  this.now(),
);

    await this.recordEvent(
      batchId,
      "OpeningBalanceValidated",
      {
        totalDebit: summary.totalDebit,
        totalCredit: summary.totalCredit,
        difference: summary.difference,
        lineCount: summary.lineCount,
      },
      userId,
    );

    return this.ensureFound(
      await this.repository.getBatchById(
        tenantId,
        organizationId,
        batchId,
      ),
      "Opening balance batch not found after validation.",
    );
  }

  async postBatch(
    tenantId: string,
    financeTenantId: string,
    organizationId: string,
    batchId: string,
    userId: string | null,
  ): Promise<FinanceVoucherExecutionResult<OpeningBalanceBatch>> {
    const batch = this.ensureFound(
      await this.repository.getBatchById(
        tenantId,
        organizationId,
        batchId,
      ),
      "Opening balance batch not found.",
    );

    const decision =
      OpeningBalanceRules.canPostBatch(batch);

    if (!decision.allowed) {
      this.conflict(decision.reason, decision);
    }

    const financialYear = this.ensureFound(
      await this.repository.getFinancialYear(tenantId, financeTenantId, organizationId, batch.financialYearId),
      "Financial year was not found.",
    );
    if (financialYear.status !== "OPEN" || Number(financialYear.is_locked) === 1) {
      this.conflict("Opening balances cannot be posted to a closed or locked financial year.");
    }
    const postingDate = batch.openingDate ?? financialYear.start_date;
    if (postingDate < financialYear.start_date || postingDate > financialYear.end_date) {
      this.validation({ openingDate: "Must fall within the selected financial year." });
    }
    batch.openingDate = postingDate;

    const lines =
      await this.repository.listLines(batch.id);

    const pipelinePayloads =
      this.pipelineBuilder.buildPipelinePayloads(
        batch,
        lines,
        financeTenantId,
        userId,
      );

    const frameworkExecution =
      await financeVoucherPipelineService.execute({
        eventCode: "OPENING_BALANCE",
        voucherCode: "OPENING_BALANCE",

        tenantId: batch.tenantId,
        financeTenantId,
        organizationId: batch.organizationId,
        financialYearId: batch.financialYearId,

        sourceModule: "opening-balance-engine",
        sourceDocumentId: batch.id,
        sourceDocumentNumber:
          batch.batchNumber ?? undefined,
        sourceDocumentDate: batch.openingDate ?? batch.createdAt.slice(0, 10),

        pipelinePayloads,

        metadata: {
          frameworkMode: "EXECUTE",
          userId: userId ?? "system",
          db: this.repository.database,

          buildReportingInput: ({
            postingRequestId,
          }: {
            postingRequestId: string;
            taxDetermination: unknown;
            reportingPayload: unknown;
          }) =>
            this.pipelineBuilder.buildReportingPosting(
              batch,
              postingRequestId,
              userId,
            ),
        },
      });

    if (!frameworkExecution.success) {
      throw new Error(
        "Opening Balance framework execution failed.",
      );
    }

    await this.repository.markPosted(
  tenantId,
  organizationId,
  batchId,
  userId,
  this.now(),
);

    const postingRequestId =
      frameworkExecution.pipelineResults.posting
        ?.output?.postingRequestId as string | undefined;

    await this.recordEvent(
      batchId,
      "OpeningBalancePosted",
      {
        postingRequestId:
          postingRequestId ?? null,
        frameworkSuccess:
          frameworkExecution.success,
      },
      userId,
    );

    const updatedBatch = this.ensureFound(
      await this.repository.getBatchById(
        tenantId,
        organizationId,
        batchId,
      ),
      "Opening balance batch not found after posting.",
    );

    return {
      document: updatedBatch,
      frameworkExecution,
      metadata: {
        postingRequestId:
          postingRequestId ?? null,
      },
    };
  }

  async previewBatch(tenantId:string, organizationId:string, batchId:string) {
    const { batch, lines } = await this.getBatch(tenantId, organizationId, batchId);
    return new TransactionImpactPreviewService(this.repository.database).preview(tenantId, organizationId, {
      documentType: "OPENING_BALANCE", currencyCode: "INR", grossAmount: batch.totalDebit, netAmount: batch.totalDebit,
      ledgerLines: lines.map((line) => ({ accountId: line.accountId, partyId: line.partyId, debitAmount: line.debit, creditAmount: line.credit, narration: line.remarks, source: "MANUAL_SELECTION", sourceLabel: "Selected from Chart of Accounts" })),
      partyMovements: lines.filter((line) => Boolean(line.partyId)).map((line) => ({ partyId: line.partyId as string, movementAmount: line.debit - line.credit })),
    });
  }

  private async recalculateTotals(
  tenantId: string,
  organizationId: string,
  batchId: string,
  userId: string | null,
) {
    const summary =
      await this.repository.calculateTotals(batchId);

    await this.repository.updateBatchTotals(
  tenantId,
  organizationId,
  batchId,
  summary.totalDebit,
  summary.totalCredit,
  summary.difference,
  userId,
  this.now(),
);

    return summary;
  }

  private async recordEvent(
    batchId: string,
    eventName: OpeningBalanceEventName,
    payload: Record<string, unknown>,
    userId: string | null,
  ): Promise<void> {
    await this.repository.createEvent({
      id: this.createId("fevt"),
      batchId,
      eventName,
      eventPayload:
        serializeOpeningBalanceEventPayload(payload),
      occurredAt: this.now(),
      occurredBy: userId,
    });
  }
}