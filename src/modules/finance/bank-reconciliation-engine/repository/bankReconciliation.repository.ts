import {
  BaseFinanceRepository,
  type FinanceD1Database,
} from "../../shared/base/BaseFinanceRepository";
import type {
  BankReconciliationContext,
  BankReconciliationEvent,
  BankReconciliationEventType,
  BankReconciliationMatch,
  BankReconciliationSession,
  BankReconciliationSessionListFilters,
  BankStatementLine,
  CreateBankReconciliationSessionInput,
  ImportParsedBankStatementInput,
} from "../entities";

interface BankReconciliationSessionRow {
  id: string;
  tenant_id: string;
  finance_tenant_id: string;
  organization_id: string;
  financial_year_id: string;
  bank_account_id: string;
  status: BankReconciliationSession["status"];
  provider_code: string | null;
  provider_version: string | null;
  document_id: string | null;
  statement_from_date: string | null;
  statement_to_date: string | null;
  opening_balance: number | null;
  closing_balance: number | null;
  imported_line_count: number;
  matched_line_count: number;
  suggested_line_count: number;
  reconciled_line_count: number;
  exception_line_count: number;
  metadata_json: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  closed_by: string | null;
  closed_at: string | null;
}

interface BankStatementLineRow {
  id: string;
  tenant_id: string;
  finance_tenant_id: string;
  organization_id: string;
  session_id: string;
  bank_account_id: string;
  transaction_date: string;
  value_date: string | null;
  description: string;
  reference_number: string | null;
  cheque_number: string | null;
  direction: BankStatementLine["direction"];
  amount: number;
  running_balance: number | null;
  raw_text: string | null;
  status: BankStatementLine["status"];
  confidence: number | null;
  metadata_json: string | null;
  created_at: string;
  updated_at: string;
}

interface BankReconciliationMatchRow {
  id: string;
  tenant_id: string;
  finance_tenant_id: string;
  organization_id: string;
  session_id: string;
  statement_line_id: string;
  ledger_entry_id: string | null;
  posting_request_id: string | null;
  match_status: BankReconciliationMatch["matchStatus"];
  match_score: number;
  match_reason: string | null;
  matched_by: string | null;
  matched_at: string | null;
  created_at: string;
  updated_at: string;
}

interface BankReconciliationEventRow {
  id: string;
  tenant_id: string;
  finance_tenant_id: string;
  organization_id: string;
  session_id: string;
  statement_line_id: string | null;
  suggestion_id: string | null;
  event_type: BankReconciliationEventType;
  from_status: string | null;
  to_status: string | null;
  message: string | null;
  metadata_json: string | null;
  performed_by: string | null;
  performed_at: string;
}

export interface CreateBankReconciliationMatchRecord {
  statementLineId: string;
  ledgerEntryId: string | null;
  postingRequestId: string | null;
  matchStatus: BankReconciliationMatch["matchStatus"];
  matchScore: number;
  matchReason: string | null;
}

function id(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, "")}`;
}

export class BankReconciliationRepository extends BaseFinanceRepository {
  constructor(db: FinanceD1Database) {
    super(db);
  }

  async createSession(params: {
    context: BankReconciliationContext;
    input: CreateBankReconciliationSessionInput;
    now: string;
  }): Promise<BankReconciliationSession> {
    const sessionId = id("fbrs");

    await this.run(
      `
      INSERT INTO finance_bank_reconciliation_sessions (
        id,
        tenant_id,
        finance_tenant_id,
        organization_id,
        financial_year_id,
        bank_account_id,
        status,
        provider_code,
        provider_version,
        document_id,
        statement_from_date,
        statement_to_date,
        opening_balance,
        closing_balance,
        imported_line_count,
        matched_line_count,
        suggested_line_count,
        reconciled_line_count,
        exception_line_count,
        metadata_json,
        created_by,
        created_at,
        updated_at,
        closed_by,
        closed_at
      )
      VALUES (?, ?, ?, ?, ?, ?, 'DRAFT', ?, NULL, ?, NULL, NULL, NULL, NULL, 0, 0, 0, 0, 0, ?, ?, ?, ?, NULL, NULL)
      `,
      [
        sessionId,
        params.context.tenantId,
        params.context.financeTenantId,
        params.input.organizationId,
        params.input.financialYearId,
        params.input.bankAccountId,
        params.input.providerCode ?? null,
        params.input.documentId ?? null,
        params.input.metadata ? JSON.stringify(params.input.metadata) : null,
        params.context.userId,
        params.now,
        params.now,
      ],
    );

    await this.createEvent({
      context: params.context,
      organizationId: params.input.organizationId,
      sessionId,
      statementLineId: null,
      suggestionId: null,
      eventType: "SESSION_CREATED",
      fromStatus: null,
      toStatus: "DRAFT",
      message: "Bank reconciliation session created.",
      metadata: {
        bankAccountId: params.input.bankAccountId,
        financialYearId: params.input.financialYearId,
      },
      performedAt: params.now,
    });

    const session = await this.findSessionById({
      context: params.context,
      organizationId: params.input.organizationId,
      sessionId,
    });

    if (!session) {
      throw new Error("Bank reconciliation session was created but could not be loaded.");
    }

    return session;
  }

  async listSessions(params: {
    context: BankReconciliationContext;
    filters: BankReconciliationSessionListFilters;
  }): Promise<BankReconciliationSession[]> {
    const where = [
      "tenant_id = ?",
      "finance_tenant_id = ?",
      "organization_id = ?",
    ];

    const bindings: Array<string | number | null> = [
      params.context.tenantId,
      params.context.financeTenantId,
      params.filters.organizationId,
    ];

    if (params.filters.financialYearId) {
      where.push("financial_year_id = ?");
      bindings.push(params.filters.financialYearId);
    }

    if (params.filters.bankAccountId) {
      where.push("bank_account_id = ?");
      bindings.push(params.filters.bankAccountId);
    }

    if (params.filters.status) {
      where.push("status = ?");
      bindings.push(params.filters.status);
    }

    const rows = await this.all<BankReconciliationSessionRow>(
      `
      SELECT *
      FROM finance_bank_reconciliation_sessions
      WHERE ${where.join(" AND ")}
      ORDER BY created_at DESC
      `,
      bindings,
    );

    return rows.map((row) => this.mapSession(row));
  }

  async findSessionById(params: {
    context: BankReconciliationContext;
    organizationId: string;
    sessionId: string;
  }): Promise<BankReconciliationSession | null> {
    const row = await this.first<BankReconciliationSessionRow>(
      `
      SELECT *
      FROM finance_bank_reconciliation_sessions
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
        params.sessionId,
      ],
    );

    return row ? this.mapSession(row) : null;
  }

  async importParsedStatement(params: {
    context: BankReconciliationContext;
    input: ImportParsedBankStatementInput;
    session: BankReconciliationSession;
    now: string;
  }): Promise<BankReconciliationSession> {
    await this.run(
      `
      UPDATE finance_bank_reconciliation_sessions
      SET status = 'PARSED',
          provider_code = ?,
          provider_version = ?,
          statement_from_date = ?,
          statement_to_date = ?,
          opening_balance = ?,
          closing_balance = ?,
          imported_line_count = ?,
          metadata_json = ?,
          updated_at = ?
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND id = ?
      `,
      [
        params.input.statement.providerCode,
        params.input.statement.providerVersion,
        params.input.statement.statementFromDate,
        params.input.statement.statementToDate,
        params.input.statement.openingBalance,
        params.input.statement.closingBalance,
        params.input.statement.lines.length,
        params.input.statement.metadata
          ? JSON.stringify(params.input.statement.metadata)
          : params.session.metadataJson,
        params.now,
        params.context.tenantId,
        params.context.financeTenantId,
        params.input.organizationId,
        params.session.id,
      ],
    );

    for (const line of params.input.statement.lines) {
      await this.run(
        `
        INSERT INTO finance_bank_statement_lines (
          id,
          tenant_id,
          finance_tenant_id,
          organization_id,
          session_id,
          bank_account_id,
          transaction_date,
          value_date,
          description,
          reference_number,
          cheque_number,
          direction,
          amount,
          running_balance,
          raw_text,
          status,
          confidence,
          metadata_json,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'IMPORTED', ?, ?, ?, ?)
        `,
        [
          id("fbsl"),
          params.context.tenantId,
          params.context.financeTenantId,
          params.input.organizationId,
          params.session.id,
          params.session.bankAccountId,
          line.transactionDate,
          line.valueDate,
          line.description,
          line.referenceNumber,
          line.chequeNumber,
          line.direction,
          line.amount,
          line.runningBalance,
          line.rawText,
          params.input.statement.confidence,
          line.metadata ? JSON.stringify(line.metadata) : null,
          params.now,
          params.now,
        ],
      );
    }

    await this.createEvent({
      context: params.context,
      organizationId: params.input.organizationId,
      sessionId: params.session.id,
      statementLineId: null,
      suggestionId: null,
      eventType: "STATEMENT_IMPORTED",
      fromStatus: params.session.status,
      toStatus: "PARSED",
      message: "Bank statement imported and parsed.",
      metadata: {
        providerCode: params.input.statement.providerCode,
        providerVersion: params.input.statement.providerVersion,
        importedLineCount: params.input.statement.lines.length,
      },
      performedAt: params.now,
    });

    const updated = await this.findSessionById({
      context: params.context,
      organizationId: params.input.organizationId,
      sessionId: params.session.id,
    });

    if (!updated) {
      throw new Error("Bank reconciliation session was imported but could not be loaded.");
    }

    return updated;
  }

  async persistMatchResults(params: {
    context: BankReconciliationContext;
    organizationId: string;
    sessionId: string;
    records: CreateBankReconciliationMatchRecord[];
    now: string;
  }): Promise<void> {
    await this.run(
      `
      DELETE FROM finance_bank_reconciliation_matches
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND session_id = ?
      `,
      [
        params.context.tenantId,
        params.context.financeTenantId,
        params.organizationId,
        params.sessionId,
      ],
    );

    for (const record of params.records) {
      await this.run(
        `
        INSERT INTO finance_bank_reconciliation_matches (
          id,
          tenant_id,
          finance_tenant_id,
          organization_id,
          session_id,
          statement_line_id,
          ledger_entry_id,
          posting_request_id,
          match_status,
          match_score,
          match_reason,
          matched_by,
          matched_at,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        [
          id("fbrm"),
          params.context.tenantId,
          params.context.financeTenantId,
          params.organizationId,
          params.sessionId,
          record.statementLineId,
          record.ledgerEntryId,
          record.postingRequestId,
          record.matchStatus,
          record.matchScore,
          record.matchReason,
          record.matchStatus === "AUTO_MATCHED" ? params.context.userId : null,
          record.matchStatus === "AUTO_MATCHED" ? params.now : null,
          params.now,
          params.now,
        ],
      );

      await this.run(
        `
        UPDATE finance_bank_statement_lines
        SET status = ?,
            confidence = ?,
            updated_at = ?
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND id = ?
        `,
        [
          record.matchStatus === "AUTO_MATCHED" ? "MATCHED" : "IMPORTED",
          record.matchScore,
          params.now,
          params.context.tenantId,
          params.context.financeTenantId,
          params.organizationId,
          record.statementLineId,
        ],
      );

      if (record.matchStatus === "AUTO_MATCHED") {
        await this.createEvent({
          context: params.context,
          organizationId: params.organizationId,
          sessionId: params.sessionId,
          statementLineId: record.statementLineId,
          suggestionId: null,
          eventType: "LINE_AUTO_MATCHED",
          fromStatus: "IMPORTED",
          toStatus: "MATCHED",
          message: record.matchReason,
          metadata: {
            ledgerEntryId: record.ledgerEntryId,
            postingRequestId: record.postingRequestId,
            matchScore: record.matchScore,
          },
          performedAt: params.now,
        });
      }
    }

    await this.refreshSessionStats({
      context: params.context,
      organizationId: params.organizationId,
      sessionId: params.sessionId,
      now: params.now,
    });
  }

  async refreshSessionStats(params: {
    context: BankReconciliationContext;
    organizationId: string;
    sessionId: string;
    now: string;
  }): Promise<void> {
    await this.run(
      `
      UPDATE finance_bank_reconciliation_sessions
      SET
      status = CASE
      WHEN status IN ('CLOSED', 'VOID', 'FAILED') THEN status
      WHEN imported_line_count > 0
       AND imported_line_count = (
          SELECT COUNT(*)
          FROM finance_bank_statement_lines
          WHERE tenant_id = ?
            AND finance_tenant_id = ?
            AND organization_id = ?
            AND session_id = ?
            AND status = 'RECONCILED'
       )
      THEN 'COMPLETED'
      ELSE 'MATCHING'
    END,
          matched_line_count = (
            SELECT COUNT(*)
            FROM finance_bank_statement_lines
            WHERE tenant_id = ?
              AND finance_tenant_id = ?
              AND organization_id = ?
              AND session_id = ?
              AND status = 'MATCHED'
          ),
          suggested_line_count = (
            SELECT COUNT(*)
            FROM finance_bank_statement_lines
            WHERE tenant_id = ?
              AND finance_tenant_id = ?
              AND organization_id = ?
              AND session_id = ?
              AND status = 'SUGGESTED'
          ),
          reconciled_line_count = (
            SELECT COUNT(*)
            FROM finance_bank_statement_lines
            WHERE tenant_id = ?
              AND finance_tenant_id = ?
              AND organization_id = ?
              AND session_id = ?
              AND status = 'RECONCILED'
          ),
          exception_line_count = (
            SELECT COUNT(*)
            FROM finance_bank_statement_lines
            WHERE tenant_id = ?
              AND finance_tenant_id = ?
              AND organization_id = ?
              AND session_id = ?
              AND status = 'EXCEPTION'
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
        params.context.tenantId,
        params.context.financeTenantId,
        params.organizationId,
        params.sessionId,
        params.context.tenantId,
        params.context.financeTenantId,
        params.organizationId,
        params.sessionId,
        params.context.tenantId,
        params.context.financeTenantId,
        params.organizationId,
        params.sessionId,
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

  async reconcileStatementLine(params: {
    context: BankReconciliationContext;
    organizationId: string;
    sessionId: string;
    statementLineId: string;
    now: string;
  }): Promise<void> {
    const line = await this.first<BankStatementLineRow>(
      `
      SELECT *
      FROM finance_bank_statement_lines
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND session_id = ?
        AND id = ?
      LIMIT 1
      `,
      [
        params.context.tenantId,
        params.context.financeTenantId,
        params.organizationId,
        params.sessionId,
        params.statementLineId,
      ],
    );

    if (!line) {
      throw new Error("Bank statement line was not found.");
    }

    if (line.status === "RECONCILED") {
      return;
    }

    await this.run(
      `
      UPDATE finance_bank_statement_lines
      SET status = 'RECONCILED',
          updated_at = ?
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND session_id = ?
        AND id = ?
      `,
      [
        params.now,
        params.context.tenantId,
        params.context.financeTenantId,
        params.organizationId,
        params.sessionId,
        params.statementLineId,
      ],
    );

    await this.run(
      `
      UPDATE finance_bank_reconciliation_matches
      SET match_status = 'RECONCILED',
          updated_at = ?
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND session_id = ?
        AND statement_line_id = ?
        AND match_status IN ('AUTO_MATCHED', 'MANUAL_MATCHED')
      `,
      [
        params.now,
        params.context.tenantId,
        params.context.financeTenantId,
        params.organizationId,
        params.sessionId,
        params.statementLineId,
      ],
    );

    await this.run(
      `
      UPDATE finance_bank_voucher_suggestions
      SET status = 'RECONCILED',
          updated_at = ?
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND session_id = ?
        AND statement_line_id = ?
        AND status = 'EXECUTED'
      `,
      [
        params.now,
        params.context.tenantId,
        params.context.financeTenantId,
        params.organizationId,
        params.sessionId,
        params.statementLineId,
      ],
    );

    await this.createEvent({
      context: params.context,
      organizationId: params.organizationId,
      sessionId: params.sessionId,
      statementLineId: params.statementLineId,
      suggestionId: null,
      eventType: "LINE_RECONCILED",
      fromStatus: line.status,
      toStatus: "RECONCILED",
      message: "Bank statement line reconciled.",
      metadata: null,
      performedAt: params.now,
    });

    await this.refreshSessionStats({
      context: params.context,
      organizationId: params.organizationId,
      sessionId: params.sessionId,
      now: params.now,
    });
  }

  async reconcileEligibleSessionLines(params: {
    context: BankReconciliationContext;
    organizationId: string;
    sessionId: string;
    now: string;
  }): Promise<{ reconciledCount: number }> {
    const rows = await this.all<{ id: string }>(
      `
      SELECT id
      FROM finance_bank_statement_lines
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND session_id = ?
        AND status IN ('MATCHED', 'VOUCHER_CREATED')
      ORDER BY transaction_date ASC, created_at ASC
      `,
      [
        params.context.tenantId,
        params.context.financeTenantId,
        params.organizationId,
        params.sessionId,
      ],
    );

    for (const row of rows) {
  await this.reconcileStatementLine({
    ...params,
    statementLineId: row.id,
  });
}

await this.refreshSessionStats({
  context: params.context,
  organizationId: params.organizationId,
  sessionId: params.sessionId,
  now: params.now,
});

return {
  reconciledCount: rows.length,
};
  }

  async listStatementLines(params: {
    context: BankReconciliationContext;
    organizationId: string;
    sessionId: string;
  }): Promise<BankStatementLine[]> {
    const rows = await this.all<BankStatementLineRow>(
      `
      SELECT *
      FROM finance_bank_statement_lines
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND session_id = ?
      ORDER BY transaction_date ASC, created_at ASC, id ASC
      `,
      [
        params.context.tenantId,
        params.context.financeTenantId,
        params.organizationId,
        params.sessionId,
      ],
    );

    return rows.map((row) => this.mapLine(row));
  }

  async listMatches(params: {
    context: BankReconciliationContext;
    organizationId: string;
    sessionId: string;
  }): Promise<BankReconciliationMatch[]> {
    const rows = await this.all<BankReconciliationMatchRow>(
      `
      SELECT *
      FROM finance_bank_reconciliation_matches
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND session_id = ?
      ORDER BY match_score DESC, created_at ASC
      `,
      [
        params.context.tenantId,
        params.context.financeTenantId,
        params.organizationId,
        params.sessionId,
      ],
    );

    return rows.map((row) => this.mapMatch(row));
  }

  async listEvents(params: {
    context: BankReconciliationContext;
    organizationId: string;
    sessionId: string;
  }): Promise<BankReconciliationEvent[]> {
    const rows = await this.all<BankReconciliationEventRow>(
      `
      SELECT *
      FROM finance_bank_reconciliation_events
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND session_id = ?
      ORDER BY performed_at ASC, id ASC
      `,
      [
        params.context.tenantId,
        params.context.financeTenantId,
        params.organizationId,
        params.sessionId,
      ],
    );

    return rows.map((row) => this.mapEvent(row));
  }

  private async createEvent(params: {
    context: BankReconciliationContext;
    organizationId: string;
    sessionId: string;
    statementLineId: string | null;
    suggestionId: string | null;
    eventType: BankReconciliationEventType;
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

  private mapSession(row: BankReconciliationSessionRow): BankReconciliationSession {
    return {
      id: row.id,
      tenantId: row.tenant_id,
      financeTenantId: row.finance_tenant_id,
      organizationId: row.organization_id,
      financialYearId: row.financial_year_id,
      bankAccountId: row.bank_account_id,
      status: row.status,
      providerCode: row.provider_code,
      providerVersion: row.provider_version,
      documentId: row.document_id,
      statementFromDate: row.statement_from_date,
      statementToDate: row.statement_to_date,
      openingBalance:
        row.opening_balance === null ? null : Number(row.opening_balance),
      closingBalance:
        row.closing_balance === null ? null : Number(row.closing_balance),
      importedLineCount: Number(row.imported_line_count || 0),
      matchedLineCount: Number(row.matched_line_count || 0),
      suggestedLineCount: Number(row.suggested_line_count || 0),
      reconciledLineCount: Number(row.reconciled_line_count || 0),
      exceptionLineCount: Number(row.exception_line_count || 0),
      metadataJson: row.metadata_json,
      createdBy: row.created_by,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      closedBy: row.closed_by,
      closedAt: row.closed_at,
    };
  }

  private mapLine(row: BankStatementLineRow): BankStatementLine {
    return {
      id: row.id,
      tenantId: row.tenant_id,
      financeTenantId: row.finance_tenant_id,
      organizationId: row.organization_id,
      sessionId: row.session_id,
      bankAccountId: row.bank_account_id,
      transactionDate: row.transaction_date,
      valueDate: row.value_date,
      description: row.description,
      referenceNumber: row.reference_number,
      chequeNumber: row.cheque_number,
      direction: row.direction,
      amount: Number(row.amount || 0),
      runningBalance:
        row.running_balance === null ? null : Number(row.running_balance),
      rawText: row.raw_text,
      status: row.status,
      confidence: row.confidence === null ? null : Number(row.confidence),
      metadataJson: row.metadata_json,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  private mapMatch(row: BankReconciliationMatchRow): BankReconciliationMatch {
    return {
      id: row.id,
      tenantId: row.tenant_id,
      financeTenantId: row.finance_tenant_id,
      organizationId: row.organization_id,
      sessionId: row.session_id,
      statementLineId: row.statement_line_id,
      ledgerEntryId: row.ledger_entry_id,
      postingRequestId: row.posting_request_id,
      matchStatus: row.match_status,
      matchScore: Number(row.match_score || 0),
      matchReason: row.match_reason,
      matchedBy: row.matched_by,
      matchedAt: row.matched_at,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  private mapEvent(row: BankReconciliationEventRow): BankReconciliationEvent {
    return {
      id: row.id,
      tenantId: row.tenant_id,
      financeTenantId: row.finance_tenant_id,
      organizationId: row.organization_id,
      sessionId: row.session_id,
      statementLineId: row.statement_line_id,
      suggestionId: row.suggestion_id,
      eventType: row.event_type,
      fromStatus: row.from_status,
      toStatus: row.to_status,
      message: row.message,
      metadataJson: row.metadata_json,
      performedBy: row.performed_by,
      performedAt: row.performed_at,
    };
  }
}