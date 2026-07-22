import type {
  CreateSalesReceiptInput,
  SalesReceipt,
  SalesReceiptLine,
  SalesReceiptStatus,
} from "../entities";
import { SalesReceiptRules } from "../business-rules";

type D1Database = {
  prepare(query: string): {
    bind(...values: unknown[]): {
      first<T = unknown>(): Promise<T | null>;
      all<T = unknown>(): Promise<{ results: T[] }>;
      run(): Promise<unknown>;
    };
  };
};

type ObligationSnapshot = {
  id: string;
  sourceDocumentType: string;
  sourceDocumentId: string;
  originalAmount: number;
  outstandingAmount: number;
};

function newId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, "")}`;
}

export class SalesReceiptRepository {
  constructor(private readonly db: D1Database) {}

  async create(input: CreateSalesReceiptInput): Promise<SalesReceipt> {
    const now = new Date().toISOString();
    const receiptId = newId("fsr");
    const totalAmount = SalesReceiptRules.calculateTotal(input);

    await this.db
      .prepare(
        `
        INSERT INTO finance_sales_receipts (
          id, tenant_id, finance_tenant_id, organization_id,
          financial_year_id, receipt_number, receipt_date,
          customer_id, bank_account_id, payment_mode,
          reference_number, narration, status, total_amount,
          posting_request_id, posted_at, posted_by,
          cancelled_at, cancelled_by, cancellation_reason,
          created_at, created_by
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `
      )
      .bind(
        receiptId,
        input.tenantId,
        input.financeTenantId,
        input.organizationId,
        input.financialYearId,
        null,
        input.receiptDate,
        input.customerId,
        input.bankAccountId,
        input.paymentMode,
        input.referenceNumber ?? null,
        input.narration ?? null,
        "DRAFT",
        totalAmount,
        null,
        null,
        null,
        null,
        null,
        null,
        now,
        input.createdBy ?? null
      )
      .run();

    for (const line of input.lines) {
      const obligation = await this.getObligationSnapshot({
        financeTenantId: input.financeTenantId,
        organizationId: input.organizationId,
        obligationId: line.obligationId,
      });

      if (!obligation) {
        throw new Error(`Obligation ${line.obligationId} not found.`);
      }

      if (line.receiptAmount > obligation.outstandingAmount) {
        throw new Error(
          `Receipt amount exceeds outstanding amount for obligation ${line.obligationId}.`
        );
      }

      await this.db
        .prepare(
          `
          INSERT INTO finance_sales_receipt_lines (
            id, tenant_id, finance_tenant_id, organization_id,
            sales_receipt_id, obligation_id, source_document_type,
            source_document_id, original_amount, outstanding_before,
            receipt_amount, outstanding_after, created_at, created_by
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `
        )
        .bind(
          newId("fsrl"),
          input.tenantId,
          input.financeTenantId,
          input.organizationId,
          receiptId,
          line.obligationId,
          obligation.sourceDocumentType,
          obligation.sourceDocumentId,
          obligation.originalAmount,
          obligation.outstandingAmount,
          line.receiptAmount,
          obligation.outstandingAmount - line.receiptAmount,
          now,
          input.createdBy ?? null
        )
        .run();
    }

    await this.recordEvent({
      tenantId: input.tenantId,
      financeTenantId: input.financeTenantId,
      organizationId: input.organizationId,
      salesReceiptId: receiptId,
      eventType: "SALES_RECEIPT_CREATED",
      eventPayload: JSON.stringify({ totalAmount }),
      createdBy: input.createdBy ?? null,
    });

    const created = await this.findById({
      tenantId: input.tenantId,
      financeTenantId: input.financeTenantId,
      organizationId: input.organizationId,
      salesReceiptId: receiptId,
    });

    if (!created) {
      throw new Error("Sales receipt was created but could not be loaded.");
    }

    return created;
  }

  async findById(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    salesReceiptId: string;
  }): Promise<SalesReceipt | null> {
    const row = await this.db
      .prepare(
        `
        SELECT
          id,
          tenant_id AS tenantId,
          finance_tenant_id AS financeTenantId,
          organization_id AS organizationId,
          financial_year_id AS financialYearId,
          receipt_number AS receiptNumber,
          receipt_date AS receiptDate,
          customer_id AS customerId,
          bank_account_id AS bankAccountId,
          payment_mode AS paymentMode,
          reference_number AS referenceNumber,
          narration,
          status,
          total_amount AS totalAmount,
          posting_request_id AS postingRequestId,
          posted_at AS postedAt,
          posted_by AS postedBy,
          cancelled_at AS cancelledAt,
          cancelled_by AS cancelledBy,
          cancellation_reason AS cancellationReason,
          created_at AS createdAt,
          created_by AS createdBy,
          updated_at AS updatedAt,
          updated_by AS updatedBy
        FROM finance_sales_receipts
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND id = ?
        `
      )
      .bind(
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.salesReceiptId
      )
      .first<SalesReceipt>();

    if (!row) return null;

    return {
      ...row,
      lines: await this.findLines(params),
    };
  }

  async findLines(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    salesReceiptId: string;
  }): Promise<SalesReceiptLine[]> {
    const result = await this.db
      .prepare(
        `
        SELECT
          id,
          tenant_id AS tenantId,
          finance_tenant_id AS financeTenantId,
          organization_id AS organizationId,
          sales_receipt_id AS salesReceiptId,
          obligation_id AS obligationId,
          source_document_type AS sourceDocumentType,
          source_document_id AS sourceDocumentId,
          original_amount AS originalAmount,
          outstanding_before AS outstandingBefore,
          receipt_amount AS receiptAmount,
          outstanding_after AS outstandingAfter,
          created_at AS createdAt,
          created_by AS createdBy
        FROM finance_sales_receipt_lines
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND sales_receipt_id = ?
        ORDER BY created_at ASC
        `
      )
      .bind(
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.salesReceiptId
      )
      .all<SalesReceiptLine>();

    return result.results;
  }

  async list(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    limit?: number;
  }): Promise<SalesReceipt[]> {
    const result = await this.db
      .prepare(
        `
        SELECT
          id,
          tenant_id AS tenantId,
          finance_tenant_id AS financeTenantId,
          organization_id AS organizationId,
          financial_year_id AS financialYearId,
          receipt_number AS receiptNumber,
          receipt_date AS receiptDate,
          customer_id AS customerId,
          bank_account_id AS bankAccountId,
          payment_mode AS paymentMode,
          reference_number AS referenceNumber,
          narration,
          status,
          total_amount AS totalAmount,
          posting_request_id AS postingRequestId,
          posted_at AS postedAt,
          posted_by AS postedBy,
          created_at AS createdAt,
          created_by AS createdBy
        FROM finance_sales_receipts
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
        ORDER BY created_at DESC
        LIMIT ?
        `
      )
      .bind(
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.limit ?? 50
      )
      .all<SalesReceipt>();

    return result.results;
  }

  async updateStatus(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    salesReceiptId: string;
    status: SalesReceiptStatus;
    updatedBy?: string | null;
    cancellationReason?: string | null;
  }): Promise<SalesReceipt> {
    const now = new Date().toISOString();

    if (params.status === "POSTED") {
      await this.db
        .prepare(
          `
          UPDATE finance_sales_receipts
          SET status = ?,
              posted_at = ?,
              posted_by = ?,
              updated_at = ?,
              updated_by = ?
          WHERE id = ?
            AND tenant_id = ?
            AND finance_tenant_id = ?
            AND organization_id = ?
          `
        )
        .bind(
          params.status,
          now,
          params.updatedBy ?? null,
          now,
          params.updatedBy ?? null,
          params.salesReceiptId,
          params.tenantId,
          params.financeTenantId,
          params.organizationId
        )
        .run();
    }

    if (params.status === "CANCELLED") {
      await this.db
        .prepare(
          `
          UPDATE finance_sales_receipts
          SET status = ?,
              cancelled_at = ?,
              cancelled_by = ?,
              cancellation_reason = ?,
              updated_at = ?,
              updated_by = ?
          WHERE id = ?
            AND tenant_id = ?
            AND finance_tenant_id = ?
            AND organization_id = ?
          `
        )
        .bind(
          params.status,
          now,
          params.updatedBy ?? null,
          params.cancellationReason ?? null,
          now,
          params.updatedBy ?? null,
          params.salesReceiptId,
          params.tenantId,
          params.financeTenantId,
          params.organizationId
        )
        .run();
    }

    const updated = await this.findById(params);

    if (!updated) {
      throw new Error("Sales receipt not found after status update.");
    }

    return updated;
  }

  async updatePostingRequest(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    salesReceiptId: string;
    postingRequestId: string;
    updatedBy?: string | null;
  }): Promise<void> {
    await this.db
      .prepare(
        `
        UPDATE finance_sales_receipts
        SET posting_request_id = ?,
            updated_at = ?,
            updated_by = ?
        WHERE id = ?
          AND tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
        `
      )
      .bind(
        params.postingRequestId,
        new Date().toISOString(),
        params.updatedBy ?? null,
        params.salesReceiptId,
        params.tenantId,
        params.financeTenantId,
        params.organizationId
      )
      .run();
  }

  async recordEvent(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    salesReceiptId: string;
    eventType: string;
    eventPayload?: string | null;
    createdBy?: string | null;
  }): Promise<void> {
    await this.db
      .prepare(
        `
        INSERT INTO finance_sales_receipt_events (
          id, tenant_id, finance_tenant_id, organization_id,
          sales_receipt_id, event_type, event_payload,
          created_at, created_by
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `
      )
      .bind(
        newId("fsre"),
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.salesReceiptId,
        params.eventType,
        params.eventPayload ?? null,
        new Date().toISOString(),
        params.createdBy ?? null
      )
      .run();
  }

  private async getObligationSnapshot(params: {
    financeTenantId: string;
    organizationId: string;
    obligationId: string;
  }): Promise<ObligationSnapshot | null> {
    const row = await this.db
      .prepare(
        `
        SELECT
          id,
          source_document_type AS sourceDocumentType,
          source_document_id AS sourceDocumentId,
          original_amount AS originalAmount,
          outstanding_amount AS outstandingAmount
        FROM obligations
        WHERE finance_tenant_id = ?
          AND organization_id = ?
          AND id = ?
        `
      )
      .bind(
        params.financeTenantId,
        params.organizationId,
        params.obligationId
      )
      .first<ObligationSnapshot>();

    return row;
  }
}