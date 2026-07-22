import { LedgerRepository } from "../../ledger-engine/repositories/ledger.repository";
import { LedgerService } from "../../ledger-engine/services/ledger.service";
import { FinancePeriodCloseService } from "../../period-close-engine/services";
import { BaseFinanceService } from "../../shared/base/BaseFinanceService";

import { PostingEngineRules } from "../business-rules/posting.engine.rules";
import type {
  PostingLine,
  PostingRequest,
  PostingSourceEngine,
  PostingSourceType,
} from "../entities/posting.types";
import {
  serializePostingEventPayload,
  type PostingEventName,
} from "../events/posting.events";
import {
  PostingRepository,
  type CreatePostingLineRecord,
  type CreatePostingRequestRecord,
} from "../repositories/posting.repository";

export interface CreatePostingRequestInput {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  sourceEngine: PostingSourceEngine;
  sourceType: PostingSourceType;
  sourceId: string;
  postingDate: string;
  financialYearId: string;
  accountingPeriodId: string | null;
  referenceNumber: string | null;
  narration: string | null;
  lines: Array<{
    accountId: string;
    partyId: string | null;
    debit: number;
    credit: number;
    lineNarration: string | null;
    sourceLineId: string | null;
    sequenceNumber: number;
  }>;
  userId: string | null;
}

export class PostingService extends BaseFinanceService {
  constructor(private readonly repository: PostingRepository) {
    super();
  }

  private ledgerService(): LedgerService {
    return new LedgerService(new LedgerRepository(this.repository.database));
  }

  private periodCloseService(): FinancePeriodCloseService {
    return new FinancePeriodCloseService(this.repository.database);
  }

  async listRequests(
    tenantId: string,
    financeTenantId: string,
    organizationId: string,
  ): Promise<PostingRequest[]> {
    return this.repository.listRequests(tenantId, financeTenantId, organizationId);
  }

  async getRequest(
    tenantId: string,
    financeTenantId: string,
    organizationId: string,
    postingRequestId: string,
  ): Promise<{ request: PostingRequest; lines: PostingLine[] }> {
    const request = this.ensureFound(
      await this.repository.getRequestById(
        tenantId,
        financeTenantId,
        organizationId,
        postingRequestId,
      ),
      "Posting request not found.",
    );

    const lines = await this.repository.listLines(request.id);

    return { request, lines };
  }

  async createRequest(input: CreatePostingRequestInput): Promise<PostingRequest> {
    const existing = await this.repository.findRequestBySource(
      input.tenantId,
      input.financeTenantId,
      input.organizationId,
      input.sourceEngine,
      input.sourceType,
      input.sourceId,
    );

    if (existing) {
      this.conflict("Posting request already exists for this source.", {
        sourceEngine: input.sourceEngine,
        sourceType: input.sourceType,
        sourceId: input.sourceId,
        existingPostingRequestId: existing.id,
      });
    }

    const now = this.now();

    const requestRecord: CreatePostingRequestRecord = {
      id: this.createId("fp"),
      tenantId: input.tenantId,
      financeTenantId: input.financeTenantId,
      organizationId: input.organizationId,
      sourceEngine: input.sourceEngine,
      sourceType: input.sourceType,
      sourceId: input.sourceId,
      postingDate: input.postingDate,
      financialYearId: input.financialYearId,
      accountingPeriodId: input.accountingPeriodId,
      referenceNumber: this.optionalString(input.referenceNumber),
      narration: this.optionalString(input.narration),
      createdBy: input.userId,
      now,
    };

    await this.repository.createRequest(requestRecord);

    for (const line of input.lines) {
      const lineRecord: CreatePostingLineRecord = {
        id: this.createId("fpl"),
        postingRequestId: requestRecord.id,
        accountId: line.accountId,
        partyId: line.partyId,
        debit: Number(line.debit || 0),
        credit: Number(line.credit || 0),
        lineNarration: this.optionalString(line.lineNarration),
        sourceLineId: this.optionalString(line.sourceLineId),
        sequenceNumber: Number(line.sequenceNumber || 10),
        createdBy: input.userId,
        now,
      };

      await this.repository.createLine(lineRecord);
    }

    await this.recalculateTotals(requestRecord.id, input.userId);

    await this.recordEvent(
      requestRecord.id,
      "PostingRequestCreated",
      {
        sourceEngine: input.sourceEngine,
        sourceType: input.sourceType,
        sourceId: input.sourceId,
      },
      input.userId,
    );

    return this.ensureFound(
      await this.repository.getRequestById(
        input.tenantId,
        input.financeTenantId,
        input.organizationId,
        requestRecord.id,
      ),
      "Posting request not found after create.",
    );
  }

  async validateRequest(
    tenantId: string,
    financeTenantId: string,
    organizationId: string,
    postingRequestId: string,
    userId: string | null,
  ): Promise<PostingRequest> {
    const { request, lines } = await this.getRequest(
      tenantId,
      financeTenantId,
      organizationId,
      postingRequestId,
    );

    const summary = await this.recalculateTotals(postingRequestId, userId);
    const validation = PostingEngineRules.validateLines(lines);

    if (!validation.valid) {
      await this.repository.markFailed(
        tenantId,
        financeTenantId,
        organizationId,
        postingRequestId,
        validation.errors.join("; "),
        userId,
        this.now(),
      );

      await this.recordEvent(
        postingRequestId,
        "PostingFailed",
        {
          errors: validation.errors,
          warnings: validation.warnings,
          summary,
        },
        userId,
      );

      this.conflict("Posting request validation failed.", {
        errors: validation.errors,
        warnings: validation.warnings,
      });
    }

    if (!PostingEngineRules.canValidate(request)) {
      this.conflict("Posting request cannot be validated in its current status.", {
        status: request.status,
      });
    }

    await this.repository.markValidated(
      tenantId,
      financeTenantId,
      organizationId,
      postingRequestId,
      userId,
      this.now(),
    );

    await this.recordEvent(
      postingRequestId,
      "PostingValidated",
      {
        summary,
        warnings: validation.warnings,
      },
      userId,
    );

    return this.ensureFound(
      await this.repository.getRequestById(
        tenantId,
        financeTenantId,
        organizationId,
        postingRequestId,
      ),
      "Posting request not found after validation.",
    );
  }

  async postRequest(
    tenantId: string,
    financeTenantId: string,
    organizationId: string,
    postingRequestId: string,
    userId: string | null,
  ): Promise<PostingRequest> {
    const { request, lines } = await this.getRequest(
      tenantId,
      financeTenantId,
      organizationId,
      postingRequestId,
    );

    const periodLockCheck = await this.periodCloseService().checkDate({
      context: {
        tenantId,
        financeTenantId,
        userId,
      },
      input: {
        organizationId,
        financialYearId: request.financialYearId,
        postingDate: request.postingDate,
      },
    });

    if (periodLockCheck.locked) {
      this.conflict(
        periodLockCheck.message ??
          "Posting date falls inside a locked finance period.",
        {
          postingDate: request.postingDate,
          financialYearId: request.financialYearId,
          periodLockId: periodLockCheck.lock?.id ?? null,
          periodCode: periodLockCheck.lock?.periodCode ?? null,
        },
      );
    }

    const validation = PostingEngineRules.validateLines(lines);

    if (!validation.valid) {
      this.conflict("Posting request is not valid.", {
        errors: validation.errors,
      });
    }

    if (!PostingEngineRules.canPost(request)) {
      this.conflict("Posting request must be validated before posting.", {
        status: request.status,
      });
    }

    await this.ledgerService().createFromPosting({
      tenantId: request.tenantId,
      financeTenantId: request.financeTenantId,
      organizationId: request.organizationId,
      postingRequestId: request.id,
      financialYearId: request.financialYearId,
      accountingPeriodId: request.accountingPeriodId,
      postingDate: request.postingDate,
      referenceNumber: request.referenceNumber,
      narration: request.narration,
      userId,
      lines: lines.map((line) => ({
        accountId: line.accountId,
        partyId: line.partyId,
        debit: line.debit,
        credit: line.credit,
        lineNarration: line.lineNarration,
      })),
    });

    await this.repository.markPosted(
      tenantId,
      financeTenantId,
      organizationId,
      postingRequestId,
      userId,
      this.now(),
    );

    await this.recordEvent(
      postingRequestId,
      "PostingPosted",
      {
        note: "Ledger entries created successfully.",
      },
      userId,
    );

    return this.ensureFound(
      await this.repository.getRequestById(
        tenantId,
        financeTenantId,
        organizationId,
        postingRequestId,
      ),
      "Posting request not found after posting.",
    );
  }

  async reverseRequest(
    tenantId: string,
    financeTenantId: string,
    organizationId: string,
    postingRequestId: string,
    reversalReason: string,
    userId: string | null,
  ): Promise<PostingRequest> {
    const { request } = await this.getRequest(
      tenantId,
      financeTenantId,
      organizationId,
      postingRequestId,
    );

    if (!PostingEngineRules.canReverse(request)) {
      this.conflict("Only posted requests can be reversed.", {
        status: request.status,
      });
    }

    await this.ledgerService().reversePosting({
      tenantId,
      financeTenantId,
      organizationId,
      postingRequestId,
      reversalReason,
      userId,
    });

    await this.repository.markReversed(
      tenantId,
      financeTenantId,
      organizationId,
      postingRequestId,
      reversalReason,
      userId,
      this.now(),
    );

    await this.recordEvent(
      postingRequestId,
      "PostingReversed",
      {
        reversalReason,
        note: "Ledger reversal entries created successfully.",
      },
      userId,
    );

    return this.ensureFound(
      await this.repository.getRequestById(
        tenantId,
        financeTenantId,
        organizationId,
        postingRequestId,
      ),
      "Posting request not found after reversal.",
    );
  }

  private async recalculateTotals(
    postingRequestId: string,
    userId: string | null,
  ) {
    const totals = await this.repository.calculateTotals(postingRequestId);

    await this.repository.updateTotals(
      postingRequestId,
      totals.totalDebit,
      totals.totalCredit,
      totals.difference,
      userId,
      this.now(),
    );

    return totals;
  }

  private async recordEvent(
    postingRequestId: string,
    eventName: PostingEventName,
    payload: Record<string, unknown>,
    userId: string | null,
  ) {
    await this.repository.createEvent({
      id: this.createId("fevt"),
      postingRequestId,
      eventName,
      eventPayload: serializePostingEventPayload(payload),
      occurredAt: this.now(),
      occurredBy: userId,
    });
  }
}