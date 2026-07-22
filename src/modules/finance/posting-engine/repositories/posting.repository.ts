import {
  BaseFinanceRepository,
  type FinanceD1Database,
} from "../../shared/base/BaseFinanceRepository";

import type {
  PostingEvent,
  PostingLine,
  PostingRequest,
  PostingSourceEngine,
  PostingSourceType,
  PostingStatus,
  PostingTotals,
} from "../entities/posting.types";

type PostingRequestRow = {
  id: string;
  tenant_id: string;
  finance_tenant_id: string;
  organization_id: string;
  source_engine: PostingSourceEngine;
  source_type: PostingSourceType;
  source_id: string;
  posting_date: string;
  financial_year_id: string;
  accounting_period_id: string | null;
  reference_number: string | null;
  narration: string | null;
  status: PostingStatus;
  total_debit: number;
  total_credit: number;
  difference: number;
  failure_reason: string | null;
  validated_at: string | null;
  validated_by: string | null;
  posted_at: string | null;
  posted_by: string | null;
  reversed_at: string | null;
  reversed_by: string | null;
  reversal_reason: string | null;
  created_at: string;
  created_by: string | null;
  updated_at: string | null;
  updated_by: string | null;
  deleted_at: string | null;
  deleted_by: string | null;
  version: number;
};

type PostingLineRow = {
  id: string;
  posting_request_id: string;
  account_id: string;
  party_id: string | null;
  debit: number;
  credit: number;
  line_narration: string | null;
  source_line_id: string | null;
  sequence_number: number;
  created_at: string;
  created_by: string | null;
  updated_at: string | null;
  updated_by: string | null;
  version: number;
};

type PostingEventRow = {
  id: string;
  posting_request_id: string;
  event_name: string;
  event_payload: string | null;
  occurred_at: string;
  occurred_by: string | null;
};

export type CreatePostingRequestRecord = {
  id: string;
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
  createdBy: string | null;
  now: string;
};

export type CreatePostingLineRecord = {
  id: string;
  postingRequestId: string;
  accountId: string;
  partyId: string | null;
  debit: number;
  credit: number;
  lineNarration: string | null;
  sourceLineId: string | null;
  sequenceNumber: number;
  createdBy: string | null;
  now: string;
};

export type UpdatePostingLineRecord = {
  id: string;
  postingRequestId: string;
  partyId: string | null;
  debit: number;
  credit: number;
  lineNarration: string | null;
  sourceLineId: string | null;
  sequenceNumber: number;
  updatedBy: string | null;
  now: string;
};

export type CreatePostingEventRecord = {
  id: string;
  postingRequestId: string;
  eventName: string;
  eventPayload: string | null;
  occurredAt: string;
  occurredBy: string | null;
};

function mapRequest(row: PostingRequestRow): PostingRequest {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    financeTenantId: row.finance_tenant_id,
    organizationId: row.organization_id,
    sourceEngine: row.source_engine,
    sourceType: row.source_type,
    sourceId: row.source_id,
    postingDate: row.posting_date,
    financialYearId: row.financial_year_id,
    accountingPeriodId: row.accounting_period_id,
    referenceNumber: row.reference_number,
    narration: row.narration,
    status: row.status,
    totalDebit: Number(row.total_debit || 0),
    totalCredit: Number(row.total_credit || 0),
    difference: Number(row.difference || 0),
    failureReason: row.failure_reason,
    validatedAt: row.validated_at,
    validatedBy: row.validated_by,
    postedAt: row.posted_at,
    postedBy: row.posted_by,
    reversedAt: row.reversed_at,
    reversedBy: row.reversed_by,
    reversalReason: row.reversal_reason,
    createdAt: row.created_at,
    createdBy: row.created_by,
    updatedAt: row.updated_at,
    updatedBy: row.updated_by,
    deletedAt: row.deleted_at,
    deletedBy: row.deleted_by,
    version: Number(row.version || 1),
  };
}

function mapLine(row: PostingLineRow): PostingLine {
  return {
    id: row.id,
    postingRequestId: row.posting_request_id,
    accountId: row.account_id,
    partyId: row.party_id,
    debit: Number(row.debit || 0),
    credit: Number(row.credit || 0),
    lineNarration: row.line_narration,
    sourceLineId: row.source_line_id,
    sequenceNumber: Number(row.sequence_number || 10),
    createdAt: row.created_at,
    createdBy: row.created_by,
    updatedAt: row.updated_at,
    updatedBy: row.updated_by,
    version: Number(row.version || 1),
  };
}

function mapEvent(row: PostingEventRow): PostingEvent {
  return {
    id: row.id,
    postingRequestId: row.posting_request_id,
    eventName: row.event_name,
    eventPayload: row.event_payload,
    occurredAt: row.occurred_at,
    occurredBy: row.occurred_by,
  };
}

export class PostingRepository extends BaseFinanceRepository {
  constructor(db: FinanceD1Database) {
    super(db);
  }

  async createRequest(record: CreatePostingRequestRecord): Promise<void> {
    await this.run(
      `
      INSERT INTO finance_posting_requests (
        id,
        tenant_id,
        finance_tenant_id,
        organization_id,
        source_engine,
        source_type,
        source_id,
        posting_date,
        financial_year_id,
        accounting_period_id,
        reference_number,
        narration,
        status,
        total_debit,
        total_credit,
        difference,
        created_at,
        created_by,
        updated_at,
        updated_by
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'DRAFT', 0, 0, 0, ?, ?, ?, ?)
      `,
      [
        record.id,
        record.tenantId,
        record.financeTenantId,
        record.organizationId,
        record.sourceEngine,
        record.sourceType,
        record.sourceId,
        record.postingDate,
        record.financialYearId,
        record.accountingPeriodId,
        record.referenceNumber,
        record.narration,
        record.now,
        record.createdBy,
        record.now,
        record.createdBy,
      ],
    );
  }

  async getRequestById(
    tenantId: string,
    financeTenantId: string,
    organizationId: string,
    postingRequestId: string,
  ): Promise<PostingRequest | null> {
    const row = await this.first<PostingRequestRow>(
      `
      SELECT *
      FROM finance_posting_requests
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND id = ?
        AND deleted_at IS NULL
      LIMIT 1
      `,
      [tenantId, financeTenantId, organizationId, postingRequestId],
    );

    return row ? mapRequest(row) : null;
  }

  async findRequestBySource(
    tenantId: string,
    financeTenantId: string,
    organizationId: string,
    sourceEngine: PostingSourceEngine,
    sourceType: PostingSourceType,
    sourceId: string,
  ): Promise<PostingRequest | null> {
    const row = await this.first<PostingRequestRow>(
      `
      SELECT *
      FROM finance_posting_requests
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND source_engine = ?
        AND source_type = ?
        AND source_id = ?
        AND deleted_at IS NULL
      LIMIT 1
      `,
      [
        tenantId,
        financeTenantId,
        organizationId,
        sourceEngine,
        sourceType,
        sourceId,
      ],
    );

    return row ? mapRequest(row) : null;
  }

  async listRequests(
    tenantId: string,
    financeTenantId: string,
    organizationId: string,
  ): Promise<PostingRequest[]> {
    const rows = await this.all<PostingRequestRow>(
      `
      SELECT *
      FROM finance_posting_requests
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND deleted_at IS NULL
      ORDER BY created_at DESC
      `,
      [tenantId, financeTenantId, organizationId],
    );

    return rows.map(mapRequest);
  }

  async createLine(record: CreatePostingLineRecord): Promise<void> {
    await this.run(
      `
      INSERT INTO finance_posting_lines (
        id,
        posting_request_id,
        account_id,
        party_id,
        debit,
        credit,
        line_narration,
        source_line_id,
        sequence_number,
        created_at,
        created_by,
        updated_at,
        updated_by
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        record.id,
        record.postingRequestId,
        record.accountId,
        record.partyId,
        record.debit,
        record.credit,
        record.lineNarration,
        record.sourceLineId,
        record.sequenceNumber,
        record.now,
        record.createdBy,
        record.now,
        record.createdBy,
      ],
    );
  }

  async updateLine(record: UpdatePostingLineRecord): Promise<void> {
    await this.run(
      `
      UPDATE finance_posting_lines
      SET
        party_id = ?,
        debit = ?,
        credit = ?,
        line_narration = ?,
        source_line_id = ?,
        sequence_number = ?,
        updated_at = ?,
        updated_by = ?,
        version = version + 1
      WHERE id = ?
        AND posting_request_id = ?
      `,
      [
        record.partyId,
        record.debit,
        record.credit,
        record.lineNarration,
        record.sourceLineId,
        record.sequenceNumber,
        record.now,
        record.updatedBy,
        record.id,
        record.postingRequestId,
      ],
    );
  }

  async deleteLine(postingRequestId: string, lineId: string): Promise<void> {
    await this.run(
      `
      DELETE FROM finance_posting_lines
      WHERE posting_request_id = ?
        AND id = ?
      `,
      [postingRequestId, lineId],
    );
  }

  async listLines(postingRequestId: string): Promise<PostingLine[]> {
    const rows = await this.all<PostingLineRow>(
      `
      SELECT *
      FROM finance_posting_lines
      WHERE posting_request_id = ?
      ORDER BY sequence_number ASC, created_at ASC
      `,
      [postingRequestId],
    );

    return rows.map(mapLine);
  }

  async calculateTotals(postingRequestId: string): Promise<PostingTotals> {
    const row = await this.first<{
      total_debit: number;
      total_credit: number;
    }>(
      `
      SELECT
        COALESCE(SUM(debit), 0) AS total_debit,
        COALESCE(SUM(credit), 0) AS total_credit
      FROM finance_posting_lines
      WHERE posting_request_id = ?
      `,
      [postingRequestId],
    );

    const totalDebit = Number(row?.total_debit || 0);
    const totalCredit = Number(row?.total_credit || 0);

    return {
      totalDebit,
      totalCredit,
      difference: totalDebit - totalCredit,
    };
  }

  async updateTotals(
    postingRequestId: string,
    totalDebit: number,
    totalCredit: number,
    difference: number,
    userId: string | null,
    now: string,
  ): Promise<void> {
    await this.run(
      `
      UPDATE finance_posting_requests
      SET
        total_debit = ?,
        total_credit = ?,
        difference = ?,
        updated_at = ?,
        updated_by = ?,
        version = version + 1
      WHERE id = ?
        AND deleted_at IS NULL
      `,
      [totalDebit, totalCredit, difference, now, userId, postingRequestId],
    );
  }

  async markValidated(
  tenantId: string,
  financeTenantId: string,
  organizationId: string,
  postingRequestId: string,
  userId: string | null,
  now: string,
): Promise<void> {
  await this.run(
    `
    UPDATE finance_posting_requests
    SET
      status = 'VALIDATED',
      failure_reason = NULL,
      validated_at = ?,
      validated_by = ?,
      updated_at = ?,
      updated_by = ?,
      version = version + 1
    WHERE tenant_id = ?
      AND finance_tenant_id = ?
      AND organization_id = ?
      AND id = ?
      AND deleted_at IS NULL
    `,
    [
      now,
      userId,
      now,
      userId,
      tenantId,
      financeTenantId,
      organizationId,
      postingRequestId,
    ],
  );
}

  async markFailed(
  tenantId: string,
  financeTenantId: string,
  organizationId: string,
  postingRequestId: string,
  failureReason: string,
  userId: string | null,
  now: string,
): Promise<void> {
  await this.run(
    `
    UPDATE finance_posting_requests
    SET
      status = 'FAILED',
      failure_reason = ?,
      updated_at = ?,
      updated_by = ?,
      version = version + 1
    WHERE tenant_id = ?
      AND finance_tenant_id = ?
      AND organization_id = ?
      AND id = ?
      AND deleted_at IS NULL
    `,
    [
      failureReason,
      now,
      userId,
      tenantId,
      financeTenantId,
      organizationId,
      postingRequestId,
    ],
  );
}

  async markPosted(
  tenantId: string,
  financeTenantId: string,
  organizationId: string,
  postingRequestId: string,
  userId: string | null,
  now: string,
): Promise<void> {
  await this.run(
    `
    UPDATE finance_posting_requests
    SET
      status = 'POSTED',
      posted_at = ?,
      posted_by = ?,
      updated_at = ?,
      updated_by = ?,
      version = version + 1
    WHERE tenant_id = ?
      AND finance_tenant_id = ?
      AND organization_id = ?
      AND id = ?
      AND deleted_at IS NULL
    `,
    [
      now,
      userId,
      now,
      userId,
      tenantId,
      financeTenantId,
      organizationId,
      postingRequestId,
    ],
  );
}


  async markReversed(
  tenantId: string,
  financeTenantId: string,
  organizationId: string,
  postingRequestId: string,
  reversalReason: string,
  userId: string | null,
  now: string,
): Promise<void> {
  await this.run(
    `
    UPDATE finance_posting_requests
    SET
      status = 'REVERSED',
      reversed_at = ?,
      reversed_by = ?,
      reversal_reason = ?,
      updated_at = ?,
      updated_by = ?,
      version = version + 1
    WHERE tenant_id = ?
      AND finance_tenant_id = ?
      AND organization_id = ?
      AND id = ?
      AND deleted_at IS NULL
    `,
    [
      now,
      userId,
      reversalReason,
      now,
      userId,
      tenantId,
      financeTenantId,
      organizationId,
      postingRequestId,
    ],
  );
}

  async softDeleteRequest(
    tenantId: string,
    financeTenantId: string,
    organizationId: string,
    postingRequestId: string,
    userId: string | null,
    now: string,
  ): Promise<void> {
    await this.run(
      `
      UPDATE finance_posting_requests
      SET
        deleted_at = ?,
        deleted_by = ?,
        updated_at = ?,
        updated_by = ?,
        version = version + 1
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND id = ?
        AND status IN ('DRAFT', 'FAILED')
        AND deleted_at IS NULL
      `,
      [
        now,
        userId,
        now,
        userId,
        tenantId,
        financeTenantId,
        organizationId,
        postingRequestId,
      ],
    );
  }

  async createEvent(record: CreatePostingEventRecord): Promise<void> {
    await this.run(
      `
      INSERT INTO finance_posting_events (
        id,
        posting_request_id,
        event_name,
        event_payload,
        occurred_at,
        occurred_by
      )
      VALUES (?, ?, ?, ?, ?, ?)
      `,
      [
        record.id,
        record.postingRequestId,
        record.eventName,
        record.eventPayload,
        record.occurredAt,
        record.occurredBy,
      ],
    );
  }

  async listEvents(postingRequestId: string): Promise<PostingEvent[]> {
    const rows = await this.all<PostingEventRow>(
      `
      SELECT *
      FROM finance_posting_events
      WHERE posting_request_id = ?
      ORDER BY occurred_at DESC
      `,
      [postingRequestId],
    );

    return rows.map(mapEvent);
  }
}