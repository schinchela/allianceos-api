import {
  BaseFinanceRepository,
  type FinanceD1Database,
} from "../../../shared/base/BaseFinanceRepository";
import type {
  BankReconciliationContext,
  BankVoucherSuggestion,
} from "../../entities";
import type { BankSuggestionRuleResult } from "../entities";

interface BankVoucherSuggestionRow {
  id: string;
  tenant_id: string;
  finance_tenant_id: string;
  organization_id: string;
  session_id: string;
  statement_line_id: string;
  suggestion_type: BankVoucherSuggestion["suggestionType"];
  status: BankVoucherSuggestion["status"];
  confidence: number;
  reason: string;
  voucher_engine: string | null;
  voucher_payload_json: string | null;
  approval_required: number;
  approved_by: string | null;
  approved_at: string | null;
  rejected_by: string | null;
  rejected_at: string | null;
  rejection_reason: string | null;
  created_voucher_id: string | null;
  created_posting_request_id: string | null;
  error_message: string | null;
  created_at: string;
  updated_at: string;
}

function id(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, "")}`;
}

export class BankSuggestionRepository extends BaseFinanceRepository {
  constructor(db: FinanceD1Database) {
    super(db);
  }

  async persistBestSuggestions(params: {
    context: BankReconciliationContext;
    organizationId: string;
    sessionId: string;
    suggestions: Array<{
      statementLineId: string;
      bestSuggestion: BankSuggestionRuleResult | null;
    }>;
    now: string;
  }): Promise<void> {
    await this.run(
      `
      DELETE FROM finance_bank_voucher_suggestions
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND session_id = ?
        AND status IN ('DRAFT', 'READY', 'APPROVAL_REQUIRED')
      `,
      [
        params.context.tenantId,
        params.context.financeTenantId,
        params.organizationId,
        params.sessionId,
      ],
    );

    for (const item of params.suggestions) {
      if (!item.bestSuggestion) {
        continue;
      }

      const suggestionId = id("fbvs");
      const status = item.bestSuggestion.approvalRequired
        ? "APPROVAL_REQUIRED"
        : "READY";

      await this.run(
        `
        INSERT INTO finance_bank_voucher_suggestions (
          id,
          tenant_id,
          finance_tenant_id,
          organization_id,
          session_id,
          statement_line_id,
          suggestion_type,
          status,
          confidence,
          reason,
          voucher_engine,
          voucher_payload_json,
          approval_required,
          approved_by,
          approved_at,
          rejected_by,
          rejected_at,
          rejection_reason,
          created_voucher_id,
          created_posting_request_id,
          error_message,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, ?, ?)
        `,
        [
          suggestionId,
          params.context.tenantId,
          params.context.financeTenantId,
          params.organizationId,
          params.sessionId,
          item.statementLineId,
          item.bestSuggestion.suggestionType,
          status,
          item.bestSuggestion.confidence,
          item.bestSuggestion.reason,
          item.bestSuggestion.financeExecutionPlan?.engine ?? null,
          item.bestSuggestion.financeExecutionPlan
            ? JSON.stringify(item.bestSuggestion.financeExecutionPlan)
            : null,
          item.bestSuggestion.approvalRequired ? 1 : 0,
          params.now,
          params.now,
        ],
      );

      await this.run(
        `
        UPDATE finance_bank_statement_lines
        SET status = 'SUGGESTED',
            confidence = ?,
            updated_at = ?
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND id = ?
          AND status IN ('IMPORTED', 'PARTIALLY_MATCHED', 'EXCEPTION')
        `,
        [
          item.bestSuggestion.confidence,
          params.now,
          params.context.tenantId,
          params.context.financeTenantId,
          params.organizationId,
          item.statementLineId,
        ],
      );

      await this.insertEvent({
        context: params.context,
        organizationId: params.organizationId,
        sessionId: params.sessionId,
        statementLineId: item.statementLineId,
        suggestionId,
        eventType: "SUGGESTION_CREATED",
        fromStatus: "IMPORTED",
        toStatus: "SUGGESTED",
        message: item.bestSuggestion.reason,
        metadata: {
          suggestionType: item.bestSuggestion.suggestionType,
          confidence: item.bestSuggestion.confidence,
          executionEngine: item.bestSuggestion.financeExecutionPlan?.engine ?? null,
          executionAction: item.bestSuggestion.financeExecutionPlan?.action ?? null,
          approvalRequired: item.bestSuggestion.approvalRequired,
        },
        performedAt: params.now,
      });
    }

    await this.refreshSessionSuggestionStats(params);
  }

  async findSuggestionById(params: {
    context: BankReconciliationContext;
    organizationId: string;
    suggestionId: string;
  }): Promise<BankVoucherSuggestion | null> {
    const row = await this.first<BankVoucherSuggestionRow>(
      `
      SELECT *
      FROM finance_bank_voucher_suggestions
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND id = ?
      LIMIT 1
      `,
      [
        params.context.tenantId,
        params.context.financeTenantId,
        params.organizationId,
        params.suggestionId,
      ],
    );

    return row ? this.mapSuggestion(row) : null;
  }

  async approveSuggestion(params: {
    context: BankReconciliationContext;
    organizationId: string;
    suggestion: BankVoucherSuggestion;
    now: string;
    approvalNotes?: string | null;
  }): Promise<BankVoucherSuggestion> {
    await this.run(
      `
      UPDATE finance_bank_voucher_suggestions
      SET status = 'APPROVED',
          approved_by = ?,
          approved_at = ?,
          updated_at = ?
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND id = ?
      `,
      [
        params.context.userId,
        params.now,
        params.now,
        params.context.tenantId,
        params.context.financeTenantId,
        params.organizationId,
        params.suggestion.id,
      ],
    );

    await this.run(
      `
      UPDATE finance_bank_statement_lines
      SET status = 'APPROVED_FOR_VOUCHER',
          updated_at = ?
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND id = ?
      `,
      [
        params.now,
        params.context.tenantId,
        params.context.financeTenantId,
        params.organizationId,
        params.suggestion.statementLineId,
      ],
    );

    await this.insertEvent({
      context: params.context,
      organizationId: params.organizationId,
      sessionId: params.suggestion.sessionId,
      statementLineId: params.suggestion.statementLineId,
      suggestionId: params.suggestion.id,
      eventType: "SUGGESTION_APPROVED",
      fromStatus: params.suggestion.status,
      toStatus: "APPROVED",
      message: params.approvalNotes ?? "Bank voucher suggestion approved.",
      metadata: {
        suggestionType: params.suggestion.suggestionType,
        confidence: params.suggestion.confidence,
      },
      performedAt: params.now,
    });

    const updated = await this.findSuggestionById({
      context: params.context,
      organizationId: params.organizationId,
      suggestionId: params.suggestion.id,
    });

    if (!updated) {
      throw new Error("Bank voucher suggestion was approved but could not be loaded.");
    }

    return updated;
  }

  async rejectSuggestion(params: {
    context: BankReconciliationContext;
    organizationId: string;
    suggestion: BankVoucherSuggestion;
    rejectionReason: string;
    now: string;
  }): Promise<BankVoucherSuggestion> {
    await this.run(
      `
      UPDATE finance_bank_voucher_suggestions
      SET status = 'REJECTED',
          rejected_by = ?,
          rejected_at = ?,
          rejection_reason = ?,
          updated_at = ?
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND id = ?
      `,
      [
        params.context.userId,
        params.now,
        params.rejectionReason,
        params.now,
        params.context.tenantId,
        params.context.financeTenantId,
        params.organizationId,
        params.suggestion.id,
      ],
    );

    await this.run(
      `
      UPDATE finance_bank_statement_lines
      SET status = 'EXCEPTION',
          updated_at = ?
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND id = ?
      `,
      [
        params.now,
        params.context.tenantId,
        params.context.financeTenantId,
        params.organizationId,
        params.suggestion.statementLineId,
      ],
    );

    await this.insertEvent({
      context: params.context,
      organizationId: params.organizationId,
      sessionId: params.suggestion.sessionId,
      statementLineId: params.suggestion.statementLineId,
      suggestionId: params.suggestion.id,
      eventType: "SUGGESTION_REJECTED",
      fromStatus: params.suggestion.status,
      toStatus: "REJECTED",
      message: params.rejectionReason,
      metadata: {
        suggestionType: params.suggestion.suggestionType,
        confidence: params.suggestion.confidence,
      },
      performedAt: params.now,
    });

    const updated = await this.findSuggestionById({
      context: params.context,
      organizationId: params.organizationId,
      suggestionId: params.suggestion.id,
    });

    if (!updated) {
      throw new Error("Bank voucher suggestion was rejected but could not be loaded.");
    }

    return updated;
  }

    async markSuggestionExecuted(params: {
    context: BankReconciliationContext;
    organizationId: string;
    suggestion: BankVoucherSuggestion;
    success: boolean;
    createdVoucherId: string | null;
    createdPostingRequestId: string | null;
    message: string | null;
    now: string;
  }): Promise<BankVoucherSuggestion> {
    await this.run(
      `
      UPDATE finance_bank_voucher_suggestions
      SET status = ?,
          created_voucher_id = ?,
          created_posting_request_id = ?,
          error_message = ?,
          updated_at = ?
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND id = ?
      `,
      [
        params.success ? "EXECUTED" : "FAILED",
        params.createdVoucherId,
        params.createdPostingRequestId,
        params.success ? null : params.message,
        params.now,
        params.context.tenantId,
        params.context.financeTenantId,
        params.organizationId,
        params.suggestion.id,
      ],
    );

    await this.run(
      `
      UPDATE finance_bank_statement_lines
      SET status = ?,
          updated_at = ?
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND id = ?
      `,
      [
        params.success ? "VOUCHER_CREATED" : "EXCEPTION",
        params.now,
        params.context.tenantId,
        params.context.financeTenantId,
        params.organizationId,
        params.suggestion.statementLineId,
      ],
    );

    await this.insertEvent({
      context: params.context,
      organizationId: params.organizationId,
      sessionId: params.suggestion.sessionId,
      statementLineId: params.suggestion.statementLineId,
      suggestionId: params.suggestion.id,
      eventType: params.success ? "VOUCHER_CREATED" : "SESSION_FAILED",
      fromStatus: params.suggestion.status,
      toStatus: params.success ? "EXECUTED" : "FAILED",
      message: params.message,
      metadata: {
        suggestionType: params.suggestion.suggestionType,
        createdVoucherId: params.createdVoucherId,
        createdPostingRequestId: params.createdPostingRequestId,
      },
      performedAt: params.now,
    });

    const updated = await this.findSuggestionById({
      context: params.context,
      organizationId: params.organizationId,
      suggestionId: params.suggestion.id,
    });

    if (!updated) {
      throw new Error("Bank voucher suggestion execution result was saved but could not be loaded.");
    }

    return updated;
  }

  async listSuggestions(params: {
    context: BankReconciliationContext;
    organizationId: string;
    sessionId: string;
  }): Promise<BankVoucherSuggestion[]> {
    const rows = await this.all<BankVoucherSuggestionRow>(
      `
      SELECT *
      FROM finance_bank_voucher_suggestions
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND session_id = ?
      ORDER BY confidence DESC, created_at ASC
      `,
      [
        params.context.tenantId,
        params.context.financeTenantId,
        params.organizationId,
        params.sessionId,
      ],
    );

    return rows.map((row) => this.mapSuggestion(row));
  }

  private async refreshSessionSuggestionStats(params: {
    context: BankReconciliationContext;
    organizationId: string;
    sessionId: string;
    now: string;
  }): Promise<void> {
    await this.run(
      `
      UPDATE finance_bank_reconciliation_sessions
      SET status = CASE
            WHEN status IN ('CLOSED', 'VOID', 'FAILED') THEN status
            ELSE 'SUGGESTIONS_READY'
          END,
          suggested_line_count = (
            SELECT COUNT(*)
            FROM finance_bank_statement_lines
            WHERE tenant_id = ?
              AND finance_tenant_id = ?
              AND organization_id = ?
              AND session_id = ?
              AND status IN ('SUGGESTED', 'APPROVED_FOR_VOUCHER', 'VOUCHER_CREATED')
          ),
          updated_at = ?
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND id = ?
      `,
      [
        params.context.tenantId,
        params.context.financeTenantId,
        params.organizationId,
        params.sessionId,
        params.now,
        params.context.tenantId,
        params.context.financeTenantId,
        params.organizationId,
        params.sessionId,
      ],
    );
  }

  private async insertEvent(params: {
    context: BankReconciliationContext;
    organizationId: string;
    sessionId: string;
    statementLineId: string | null;
    suggestionId: string | null;
    eventType: string;
    fromStatus: string | null;
    toStatus: string | null;
    message: string | null;
    metadata: Record<string, unknown> | null;
    performedAt: string;
  }): Promise<void> {
    await this.run(
      `
      INSERT INTO finance_bank_reconciliation_events (
        id,
        tenant_id,
        finance_tenant_id,
        organization_id,
        session_id,
        statement_line_id,
        suggestion_id,
        event_type,
        from_status,
        to_status,
        message,
        metadata_json,
        performed_by,
        performed_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        id("fbre"),
        params.context.tenantId,
        params.context.financeTenantId,
        params.organizationId,
        params.sessionId,
        params.statementLineId,
        params.suggestionId,
        params.eventType,
        params.fromStatus,
        params.toStatus,
        params.message,
        params.metadata ? JSON.stringify(params.metadata) : null,
        params.context.userId,
        params.performedAt,
      ],
    );
  }

  private mapSuggestion(row: BankVoucherSuggestionRow): BankVoucherSuggestion {
    return {
      id: row.id,
      tenantId: row.tenant_id,
      financeTenantId: row.finance_tenant_id,
      organizationId: row.organization_id,
      sessionId: row.session_id,
      statementLineId: row.statement_line_id,
      suggestionType: row.suggestion_type,
      status: row.status,
      confidence: Number(row.confidence || 0),
      reason: row.reason,
      voucherEngine: row.voucher_engine,
      voucherPayloadJson: row.voucher_payload_json,
      approvalRequired: Number(row.approval_required || 0) === 1,
      approvedBy: row.approved_by,
      approvedAt: row.approved_at,
      rejectedBy: row.rejected_by,
      rejectedAt: row.rejected_at,
      rejectionReason: row.rejection_reason,
      createdVoucherId: row.created_voucher_id,
      createdPostingRequestId: row.created_posting_request_id,
      errorMessage: row.error_message,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }
}