import { ObligationRepository } from "../obligation-engine/repositories/obligation.repository";

type Database = D1Database;

type NoteKind = "CREDIT_NOTE" | "DEBIT_NOTE";
type OriginalDocumentType = "SALES_INVOICE" | "PURCHASE_INVOICE";

type ExecuteInput = {
  originalDocumentType: OriginalDocumentType;
  originalDocumentId: string;
  obligationId?: string | null;
  adjustmentReasonCodeId?: string | null;
  taxProfileSnapshot?: unknown;
};

type ExecutionContext = {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  userId: string | null;
};

type NoteRow = {
  id: string;
  status: string;
  party_id: string | null;
  total_amount: number;
  posting_request_id: string | null;
  note_number: string | null;
  note_date: string;
  obligation_id: string | null;
};

type DocumentRow = {
  id: string;
  party_id: string | null;
  total_amount: number;
  document_number: string | null;
  document_date: string;
  status: string;
};

export class NoteAdjustmentExecutionService {
  constructor(private readonly db: Database) {}

  async execute(
    kind: NoteKind,
    noteId: string,
    context: ExecutionContext,
    input: ExecuteInput,
  ) {
    const note = await this.getNote(kind, noteId, context);
    if (note.status !== "POSTED") {
      throw new Error("Only posted credit/debit notes can execute an adjustment.");
    }
    if (!note.posting_request_id) {
      throw new Error("Posted note has no posting request.");
    }

    const existing = await this.db.prepare(
      `SELECT * FROM finance_note_adjustment_executions
       WHERE finance_tenant_id = ? AND organization_id = ?
         AND note_kind = ? AND note_id = ? AND status = 'EXECUTED'`,
    ).bind(
      context.financeTenantId,
      context.organizationId,
      kind,
      noteId,
    ).first<Record<string, unknown>>();

    if (existing) {
      return { execution: existing, idempotent: true };
    }

    const original = await this.getOriginalDocument(
      input.originalDocumentType,
      input.originalDocumentId,
      context,
    );

    if (original.status !== "POSTED") {
      throw new Error("The original invoice must be posted before adjustment.");
    }
    if (note.party_id && original.party_id && note.party_id !== original.party_id) {
      throw new Error("Credit/debit note party does not match the original invoice party.");
    }

    const alreadyAdjusted = await this.getAlreadyAdjusted(
      input.originalDocumentType,
      input.originalDocumentId,
      context,
    );
    const adjustmentAmount = Number(note.total_amount);
    if (alreadyAdjusted + adjustmentAmount > Number(original.total_amount) + 0.005) {
      throw new Error("Adjustment exceeds the remaining value of the original invoice.");
    }

    const reduction =
      (kind === "CREDIT_NOTE" && input.originalDocumentType === "SALES_INVOICE") ||
      (kind === "DEBIT_NOTE" && input.originalDocumentType === "PURCHASE_INVOICE");

    let obligation = null;
    if (input.obligationId && reduction) {
      const repository = new ObligationRepository(this.db as any);
      obligation = await repository.applySettlement({
        financeTenantId: context.financeTenantId,
        organizationId: context.organizationId,
        obligationId: input.obligationId,
        settledAmountDelta: adjustmentAmount,
        userId: context.userId,
        now: new Date().toISOString(),
      });
    }

    const executionId = `fnae_${crypto.randomUUID().replace(/-/g, "")}`;
    const now = new Date().toISOString();
    const snapshot = input.taxProfileSnapshot === undefined
      ? await this.buildTaxSnapshot(kind, noteId, context)
      : JSON.stringify(input.taxProfileSnapshot);

    await this.db.prepare(
      `INSERT INTO finance_note_adjustment_executions (
        id, tenant_id, finance_tenant_id, organization_id,
        note_kind, note_id, original_document_type, original_document_id,
        original_document_number, original_document_date, party_id,
        adjustment_amount, obligation_id, obligation_effect,
        posting_request_id, tax_profile_snapshot, status,
        executed_at, executed_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'EXECUTED', ?, ?)`,
    ).bind(
      executionId,
      context.tenantId,
      context.financeTenantId,
      context.organizationId,
      kind,
      noteId,
      input.originalDocumentType,
      input.originalDocumentId,
      original.document_number,
      original.document_date,
      note.party_id,
      adjustmentAmount,
      input.obligationId ?? null,
      reduction ? "REDUCE" : "INCREASE",
      note.posting_request_id,
      snapshot,
      now,
      context.userId,
    ).run();

    const table = kind === "CREDIT_NOTE" ? "finance_credit_notes" : "finance_debit_notes";
    await this.db.prepare(
      `UPDATE ${table}
       SET original_document_type = ?, original_document_id = ?,
           original_document_number = ?, original_document_date = ?,
           adjustment_reason_code_id = ?, tax_profile_snapshot = ?,
           obligation_id = ?, version = version + 1,
           updated_at = ?, updated_by = ?
       WHERE finance_tenant_id = ? AND organization_id = ? AND id = ?`,
    ).bind(
      input.originalDocumentType,
      input.originalDocumentId,
      original.document_number,
      original.document_date,
      input.adjustmentReasonCodeId ?? null,
      snapshot,
      input.obligationId ?? null,
      now,
      context.userId,
      context.financeTenantId,
      context.organizationId,
      noteId,
    ).run();

    return {
      execution: {
        id: executionId,
        noteKind: kind,
        noteId,
        originalDocumentType: input.originalDocumentType,
        originalDocumentId: input.originalDocumentId,
        adjustmentAmount,
        obligationEffect: reduction ? "REDUCE" : "INCREASE",
        status: "EXECUTED",
        executedAt: now,
      },
      obligation,
      idempotent: false,
    };
  }

  async reverse(kind: NoteKind, noteId: string, context: ExecutionContext, reason: string) {
    const execution = await this.db.prepare(
      `SELECT id, obligation_id, obligation_effect, adjustment_amount
       FROM finance_note_adjustment_executions
       WHERE finance_tenant_id = ? AND organization_id = ?
         AND note_kind = ? AND note_id = ? AND status = 'EXECUTED'`,
    ).bind(context.financeTenantId, context.organizationId, kind, noteId)
      .first<{ id: string; obligation_id: string | null; obligation_effect: string; adjustment_amount: number }>();

    if (!execution) {
      throw new Error("Executed adjustment not found or already reversed.");
    }

    let obligation = null;
    if (execution.obligation_id && execution.obligation_effect === "REDUCE") {
      obligation = await new ObligationRepository(this.db as any).reverseSettlement({
        financeTenantId: context.financeTenantId,
        organizationId: context.organizationId,
        obligationId: execution.obligation_id,
        settledAmountDelta: Number(execution.adjustment_amount),
        userId: context.userId,
        now: new Date().toISOString(),
      });
    }

    const now = new Date().toISOString();
    await this.db.prepare(
      `UPDATE finance_note_adjustment_executions
       SET status = 'REVERSED', reversed_at = ?, reversed_by = ?, reversal_reason = ?
       WHERE id = ? AND status = 'EXECUTED'`,
    ).bind(now, context.userId, reason, execution.id).run();

    return { executionId: execution.id, status: "REVERSED", obligation };
  }

  private async getNote(kind: NoteKind, noteId: string, context: ExecutionContext): Promise<NoteRow> {
    const table = kind === "CREDIT_NOTE" ? "finance_credit_notes" : "finance_debit_notes";
    const numberColumn = kind === "CREDIT_NOTE" ? "credit_note_number" : "debit_note_number";
    const dateColumn = kind === "CREDIT_NOTE" ? "credit_note_date" : "debit_note_date";
    const row = await this.db.prepare(
      `SELECT id, status, party_id, total_amount, posting_request_id,
              ${numberColumn} AS note_number, ${dateColumn} AS note_date, obligation_id
       FROM ${table}
       WHERE tenant_id = ? AND finance_tenant_id = ? AND organization_id = ? AND id = ?`,
    ).bind(context.tenantId, context.financeTenantId, context.organizationId, noteId).first<NoteRow>();
    if (!row) throw new Error("Credit/debit note not found.");
    return row;
  }

  private async getOriginalDocument(type: OriginalDocumentType, id: string, context: ExecutionContext): Promise<DocumentRow> {
    const sales = type === "SALES_INVOICE";
    const table = sales ? "finance_sales_invoices" : "finance_purchase_invoices";
    const partyColumn = sales ? "customer_id" : "vendor_id";
    const numberColumn = "invoice_number";
    const dateColumn = "invoice_date";
    const row = await this.db.prepare(
      `SELECT id, ${partyColumn} AS party_id, total_amount,
              ${numberColumn} AS document_number, ${dateColumn} AS document_date, status
       FROM ${table}
       WHERE tenant_id = ? AND finance_tenant_id = ? AND organization_id = ? AND id = ?`,
    ).bind(context.tenantId, context.financeTenantId, context.organizationId, id).first<DocumentRow>();
    if (!row) throw new Error("Original invoice not found.");
    return row;
  }

  private async getAlreadyAdjusted(type: OriginalDocumentType, id: string, context: ExecutionContext): Promise<number> {
    const row = await this.db.prepare(
      `SELECT COALESCE(SUM(adjustment_amount), 0) AS amount
       FROM finance_note_adjustment_executions
       WHERE finance_tenant_id = ? AND organization_id = ?
         AND original_document_type = ? AND original_document_id = ?
         AND status = 'EXECUTED'`,
    ).bind(context.financeTenantId, context.organizationId, type, id)
      .first<{ amount: number }>();
    return Number(row?.amount ?? 0);
  }

  private async buildTaxSnapshot(kind: NoteKind, noteId: string, context: ExecutionContext): Promise<string> {
    const table = kind === "CREDIT_NOTE" ? "finance_credit_note_lines" : "finance_debit_note_lines";
    const foreignKey = kind === "CREDIT_NOTE" ? "credit_note_id" : "debit_note_id";
    const rows = await this.db.prepare(
      `SELECT line_number, tax_profile_id, tax_amount, gross_amount
       FROM ${table}
       WHERE finance_tenant_id = ? AND organization_id = ? AND ${foreignKey} = ?
       ORDER BY line_number`,
    ).bind(context.financeTenantId, context.organizationId, noteId)
      .all<Record<string, unknown>>();
    return JSON.stringify({ source: "NOTE_LINES", lines: rows.results ?? [] });
  }
}
