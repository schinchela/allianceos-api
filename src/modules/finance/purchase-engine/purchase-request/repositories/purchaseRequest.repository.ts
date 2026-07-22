import { PurchaseRequestRules } from "../business-rules";
import type {
  ConvertPurchaseRequestInput,
  CreatePurchaseRequestInput,
  PurchaseRequest,
  PurchaseRequestHistoryEntry,
  PurchaseRequestLine,
  PurchaseRequestStatus,
  UpdatePurchaseRequestInput,
} from "../entities";

type D1Database = {
  prepare(query: string): {
    bind(...values: unknown[]): {
      first<T = unknown>(): Promise<T | null>;
      all<T = unknown>(): Promise<{ results: T[] }>;
      run(): Promise<unknown>;
    };
  };
};

function newId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, "")}`;
}

function numberYear(requestDate: string): string {
  return requestDate.slice(0, 4);
}

export class PurchaseRequestRepository {
  constructor(private readonly db: D1Database) {}

  async create(
    input: CreatePurchaseRequestInput
  ): Promise<PurchaseRequest> {
    const now = new Date().toISOString();
    const purchaseRequestId = newId("fpr");
    const requestNumber = await this.nextRequestNumber({
      tenantId: input.tenantId,
      financeTenantId: input.financeTenantId,
      organizationId: input.organizationId,
      financialYearId: input.financialYearId,
      requestDate: input.requestDate,
    });

    const totalEstimatedAmount =
      PurchaseRequestRules.calculateTotalEstimatedAmount(
        input.lines
      );

    await this.db
      .prepare(
        `
        INSERT INTO finance_purchase_requests (
          id,
          tenant_id,
          finance_tenant_id,
          organization_id,
          financial_year_id,
          request_number,
          request_date,
          required_by_date,
          requester_id,
          department_id,
          priority,
          purpose,
          preferred_vendor_id,
          status,
          total_estimated_amount,
          created_at,
          created_by,
          updated_at,
          updated_by
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `
      )
      .bind(
        purchaseRequestId,
        input.tenantId,
        input.financeTenantId,
        input.organizationId,
        input.financialYearId,
        requestNumber,
        input.requestDate,
        input.requiredByDate ?? null,
        input.requesterId ?? null,
        input.departmentId ?? null,
        input.priority ?? "NORMAL",
        input.purpose ?? null,
        input.preferredVendorId ?? null,
        "DRAFT",
        totalEstimatedAmount,
        now,
        input.createdBy ?? null,
        now,
        input.createdBy ?? null
      )
      .run();

    await this.replaceLines({
      tenantId: input.tenantId,
      financeTenantId: input.financeTenantId,
      organizationId: input.organizationId,
      purchaseRequestId,
      lines: input.lines,
      actedBy: input.createdBy ?? null,
      now,
    });

    await this.appendHistory({
      tenantId: input.tenantId,
      financeTenantId: input.financeTenantId,
      organizationId: input.organizationId,
      purchaseRequestId,
      fromStatus: null,
      toStatus: "DRAFT",
      action: "CREATE",
      remarks: null,
      payload: {
        requestNumber,
        totalEstimatedAmount,
      },
      createdBy: input.createdBy ?? null,
    });

    const created = await this.findById({
      tenantId: input.tenantId,
      financeTenantId: input.financeTenantId,
      organizationId: input.organizationId,
      purchaseRequestId,
    });

    if (!created) {
      throw new Error(
        "Purchase Request was created but could not be loaded."
      );
    }

    return created;
  }

  async updateDraft(
    input: UpdatePurchaseRequestInput
  ): Promise<PurchaseRequest> {
    const existing = await this.findById({
      tenantId: input.tenantId,
      financeTenantId: input.financeTenantId,
      organizationId: input.organizationId,
      purchaseRequestId: input.purchaseRequestId,
    });

    if (!existing) {
      throw new Error("Purchase Request not found.");
    }

    if (
      existing.status !== "DRAFT" &&
      existing.status !== "RETURNED"
    ) {
      throw new Error(
        `Purchase Request cannot be edited in ${existing.status} status.`
      );
    }

    const now = new Date().toISOString();
    const totalEstimatedAmount =
      PurchaseRequestRules.calculateTotalEstimatedAmount(
        input.lines
      );

    await this.db
      .prepare(
        `
        UPDATE finance_purchase_requests
        SET
          request_date = ?,
          required_by_date = ?,
          requester_id = ?,
          department_id = ?,
          priority = ?,
          purpose = ?,
          preferred_vendor_id = ?,
          total_estimated_amount = ?,
          updated_at = ?,
          updated_by = ?
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND id = ?
        `
      )
      .bind(
        input.requestDate,
        input.requiredByDate ?? null,
        input.requesterId ?? null,
        input.departmentId ?? null,
        input.priority,
        input.purpose ?? null,
        input.preferredVendorId ?? null,
        totalEstimatedAmount,
        now,
        input.updatedBy ?? null,
        input.tenantId,
        input.financeTenantId,
        input.organizationId,
        input.purchaseRequestId
      )
      .run();

    await this.db
      .prepare(
        `
        DELETE FROM finance_purchase_request_lines
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND purchase_request_id = ?
        `
      )
      .bind(
        input.tenantId,
        input.financeTenantId,
        input.organizationId,
        input.purchaseRequestId
      )
      .run();

    await this.replaceLines({
      tenantId: input.tenantId,
      financeTenantId: input.financeTenantId,
      organizationId: input.organizationId,
      purchaseRequestId: input.purchaseRequestId,
      lines: input.lines,
      actedBy: input.updatedBy ?? null,
      now,
    });

    await this.appendHistory({
      tenantId: input.tenantId,
      financeTenantId: input.financeTenantId,
      organizationId: input.organizationId,
      purchaseRequestId: input.purchaseRequestId,
      fromStatus: existing.status,
      toStatus: existing.status,
      action: "UPDATE",
      remarks: null,
      payload: {
        totalEstimatedAmount,
      },
      createdBy: input.updatedBy ?? null,
    });

    const updated = await this.findById({
      tenantId: input.tenantId,
      financeTenantId: input.financeTenantId,
      organizationId: input.organizationId,
      purchaseRequestId: input.purchaseRequestId,
    });

    if (!updated) {
      throw new Error(
        "Purchase Request was updated but could not be loaded."
      );
    }

    return updated;
  }

  async list(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    status?: PurchaseRequestStatus;
    limit?: number;
  }): Promise<PurchaseRequest[]> {
    const statusClause = params.status
      ? "AND status = ?"
      : "";

    const values: unknown[] = [
      params.tenantId,
      params.financeTenantId,
      params.organizationId,
    ];

    if (params.status) {
      values.push(params.status);
    }

    values.push(params.limit ?? 100);

    const result = await this.db
      .prepare(
        `
        SELECT
          id,
          tenant_id AS tenantId,
          finance_tenant_id AS financeTenantId,
          organization_id AS organizationId,
          financial_year_id AS financialYearId,
          request_number AS requestNumber,
          request_date AS requestDate,
          required_by_date AS requiredByDate,
          requester_id AS requesterId,
          department_id AS departmentId,
          priority,
          purpose,
          preferred_vendor_id AS preferredVendorId,
          status,
          total_estimated_amount AS totalEstimatedAmount,
          converted_purchase_order_id AS convertedPurchaseOrderId,
          submitted_at AS submittedAt,
          submitted_by AS submittedBy,
          approved_at AS approvedAt,
          approved_by AS approvedBy,
          rejected_at AS rejectedAt,
          rejected_by AS rejectedBy,
          rejection_reason AS rejectionReason,
          returned_at AS returnedAt,
          returned_by AS returnedBy,
          return_reason AS returnReason,
          cancelled_at AS cancelledAt,
          cancelled_by AS cancelledBy,
          cancellation_reason AS cancellationReason,
          converted_at AS convertedAt,
          converted_by AS convertedBy,
          created_at AS createdAt,
          created_by AS createdBy,
          updated_at AS updatedAt,
          updated_by AS updatedBy
        FROM finance_purchase_requests
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          ${statusClause}
        ORDER BY request_date DESC, created_at DESC
        LIMIT ?
        `
      )
      .bind(...values)
      .all<PurchaseRequest>();

    return result.results;
  }

  async findById(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    purchaseRequestId: string;
  }): Promise<PurchaseRequest | null> {
    const row = await this.db
      .prepare(
        `
        SELECT
          id,
          tenant_id AS tenantId,
          finance_tenant_id AS financeTenantId,
          organization_id AS organizationId,
          financial_year_id AS financialYearId,
          request_number AS requestNumber,
          request_date AS requestDate,
          required_by_date AS requiredByDate,
          requester_id AS requesterId,
          department_id AS departmentId,
          priority,
          purpose,
          preferred_vendor_id AS preferredVendorId,
          status,
          total_estimated_amount AS totalEstimatedAmount,
          converted_purchase_order_id AS convertedPurchaseOrderId,
          submitted_at AS submittedAt,
          submitted_by AS submittedBy,
          approved_at AS approvedAt,
          approved_by AS approvedBy,
          rejected_at AS rejectedAt,
          rejected_by AS rejectedBy,
          rejection_reason AS rejectionReason,
          returned_at AS returnedAt,
          returned_by AS returnedBy,
          return_reason AS returnReason,
          cancelled_at AS cancelledAt,
          cancelled_by AS cancelledBy,
          cancellation_reason AS cancellationReason,
          converted_at AS convertedAt,
          converted_by AS convertedBy,
          created_at AS createdAt,
          created_by AS createdBy,
          updated_at AS updatedAt,
          updated_by AS updatedBy
        FROM finance_purchase_requests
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
        params.purchaseRequestId
      )
      .first<PurchaseRequest>();

    if (!row) {
      return null;
    }

    return {
      ...row,
      lines: await this.findLines(params),
      history: await this.findHistory(params),
    };
  }

  async updateStatus(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    purchaseRequestId: string;
    fromStatus: PurchaseRequestStatus;
    toStatus: PurchaseRequestStatus;
    action: string;
    remarks?: string | null;
    actedBy?: string | null;
  }): Promise<PurchaseRequest> {
    const now = new Date().toISOString();

    const lifecycleFields = this.lifecycleFields({
      status: params.toStatus,
      now,
      actedBy: params.actedBy ?? null,
      remarks: params.remarks ?? null,
    });

    await this.db
      .prepare(
        `
        UPDATE finance_purchase_requests
        SET
          status = ?,
          submitted_at = COALESCE(?, submitted_at),
          submitted_by = COALESCE(?, submitted_by),
          approved_at = COALESCE(?, approved_at),
          approved_by = COALESCE(?, approved_by),
          rejected_at = COALESCE(?, rejected_at),
          rejected_by = COALESCE(?, rejected_by),
          rejection_reason = COALESCE(?, rejection_reason),
          returned_at = COALESCE(?, returned_at),
          returned_by = COALESCE(?, returned_by),
          return_reason = COALESCE(?, return_reason),
          cancelled_at = COALESCE(?, cancelled_at),
          cancelled_by = COALESCE(?, cancelled_by),
          cancellation_reason = COALESCE(?, cancellation_reason),
          updated_at = ?,
          updated_by = ?
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND id = ?
        `
      )
      .bind(
        params.toStatus,
        lifecycleFields.submittedAt,
        lifecycleFields.submittedBy,
        lifecycleFields.approvedAt,
        lifecycleFields.approvedBy,
        lifecycleFields.rejectedAt,
        lifecycleFields.rejectedBy,
        lifecycleFields.rejectionReason,
        lifecycleFields.returnedAt,
        lifecycleFields.returnedBy,
        lifecycleFields.returnReason,
        lifecycleFields.cancelledAt,
        lifecycleFields.cancelledBy,
        lifecycleFields.cancellationReason,
        now,
        params.actedBy ?? null,
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.purchaseRequestId
      )
      .run();

    await this.appendHistory({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      purchaseRequestId: params.purchaseRequestId,
      fromStatus: params.fromStatus,
      toStatus: params.toStatus,
      action: params.action,
      remarks: params.remarks ?? null,
      payload: null,
      createdBy: params.actedBy ?? null,
    });

    const updated = await this.findById({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      purchaseRequestId: params.purchaseRequestId,
    });

    if (!updated) {
      throw new Error(
        "Purchase Request was transitioned but could not be loaded."
      );
    }

    return updated;
  }

  async convertToPurchaseOrder(
    input: ConvertPurchaseRequestInput
  ): Promise<{
    purchaseRequest: PurchaseRequest;
    purchaseOrderId: string;
  }> {
    const request = await this.findById({
      tenantId: input.tenantId,
      financeTenantId: input.financeTenantId,
      organizationId: input.organizationId,
      purchaseRequestId: input.purchaseRequestId,
    });

    if (!request) {
      throw new Error("Purchase Request not found.");
    }

    if (request.status !== "APPROVED") {
      throw new Error(
        "Only an approved Purchase Request can be converted."
      );
    }

    if (request.convertedPurchaseOrderId) {
      throw new Error(
        "Purchase Request has already been converted to a Purchase Order."
      );
    }

    const vendorId =
      input.vendorId ??
      request.preferredVendorId;

    if (!vendorId) {
      throw new Error(
        "vendorId is required to convert this Purchase Request."
      );
    }

    const requestLines =
      request.lines ?? [];

    if (requestLines.length === 0) {
      throw new Error(
        "Purchase Request has no lines to convert."
      );
    }

    const now = new Date().toISOString();
    const purchaseOrderId = newId("fpo");

    const totalAmount =
      requestLines.reduce(
        (sum, line) =>
          sum +
          line.remainingQty *
            line.estimatedRate,
        0
      );

    await this.db
      .prepare(
        `
        INSERT INTO finance_purchase_orders (
          id,
          tenant_id,
          finance_tenant_id,
          organization_id,
          financial_year_id,
          purchase_order_number,
          purchase_order_date,
          vendor_id,
          status,
          total_amount,
          created_at,
          created_by,
          source_purchase_request_id
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `
      )
      .bind(
        purchaseOrderId,
        input.tenantId,
        input.financeTenantId,
        input.organizationId,
        request.financialYearId,
        null,
        input.purchaseOrderDate,
        vendorId,
        "DRAFT",
        totalAmount,
        now,
        input.convertedBy ?? null,
        request.id
      )
      .run();

    let lineNumber = 0;

    for (const line of requestLines) {
      if (line.remainingQty <= 0) {
        continue;
      }

      lineNumber += 1;
      const amount =
        line.remainingQty *
        line.estimatedRate;

      await this.db
        .prepare(
          `
          INSERT INTO finance_purchase_order_lines (
            id,
            tenant_id,
            finance_tenant_id,
            organization_id,
            purchase_order_id,
            line_number,
            item_type,
            description,
            quantity,
            received_qty,
            remaining_qty,
            rate,
            amount,
            created_at,
            created_by,
            source_purchase_request_line_id
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `
        )
        .bind(
          newId("fpol"),
          input.tenantId,
          input.financeTenantId,
          input.organizationId,
          purchaseOrderId,
          lineNumber,
          line.itemType,
          line.description,
          line.remainingQty,
          0,
          line.remainingQty,
          line.estimatedRate,
          amount,
          now,
          input.convertedBy ?? null,
          line.id
        )
        .run();

      await this.db
        .prepare(
          `
          UPDATE finance_purchase_request_lines
          SET
            ordered_qty = quantity,
            remaining_qty = 0,
            updated_at = ?,
            updated_by = ?
          WHERE tenant_id = ?
            AND finance_tenant_id = ?
            AND organization_id = ?
            AND purchase_request_id = ?
            AND id = ?
          `
        )
        .bind(
          now,
          input.convertedBy ?? null,
          input.tenantId,
          input.financeTenantId,
          input.organizationId,
          request.id,
          line.id
        )
        .run();
    }

    await this.db
      .prepare(
        `
        UPDATE finance_purchase_requests
        SET
          status = 'CONVERTED_TO_ORDER',
          converted_purchase_order_id = ?,
          converted_at = ?,
          converted_by = ?,
          updated_at = ?,
          updated_by = ?
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND id = ?
          AND status = 'APPROVED'
          AND converted_purchase_order_id IS NULL
        `
      )
      .bind(
        purchaseOrderId,
        now,
        input.convertedBy ?? null,
        now,
        input.convertedBy ?? null,
        input.tenantId,
        input.financeTenantId,
        input.organizationId,
        request.id
      )
      .run();

    await this.appendHistory({
      tenantId: input.tenantId,
      financeTenantId: input.financeTenantId,
      organizationId: input.organizationId,
      purchaseRequestId: request.id,
      fromStatus: "APPROVED",
      toStatus: "CONVERTED_TO_ORDER",
      action: "CONVERT_TO_PURCHASE_ORDER",
      remarks: null,
      payload: {
        purchaseOrderId,
        vendorId,
      },
      createdBy: input.convertedBy ?? null,
    });

    const converted = await this.findById({
      tenantId: input.tenantId,
      financeTenantId: input.financeTenantId,
      organizationId: input.organizationId,
      purchaseRequestId: request.id,
    });

    if (!converted) {
      throw new Error(
        "Purchase Request was converted but could not be loaded."
      );
    }

    return {
      purchaseRequest: converted,
      purchaseOrderId,
    };
  }

  private async findLines(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    purchaseRequestId: string;
  }): Promise<PurchaseRequestLine[]> {
    const result = await this.db
      .prepare(
        `
        SELECT
          id,
          tenant_id AS tenantId,
          finance_tenant_id AS financeTenantId,
          organization_id AS organizationId,
          purchase_request_id AS purchaseRequestId,
          line_number AS lineNumber,
          item_type AS itemType,
          description,
          quantity,
          ordered_qty AS orderedQty,
          remaining_qty AS remainingQty,
          estimated_rate AS estimatedRate,
          estimated_amount AS estimatedAmount,
          required_by_date AS requiredByDate,
          preferred_vendor_id AS preferredVendorId,
          notes,
          created_at AS createdAt,
          created_by AS createdBy,
          updated_at AS updatedAt,
          updated_by AS updatedBy
        FROM finance_purchase_request_lines
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND purchase_request_id = ?
        ORDER BY line_number ASC
        `
      )
      .bind(
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.purchaseRequestId
      )
      .all<PurchaseRequestLine>();

    return result.results;
  }

  private async findHistory(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    purchaseRequestId: string;
  }): Promise<PurchaseRequestHistoryEntry[]> {
    const result = await this.db
      .prepare(
        `
        SELECT
          id,
          tenant_id AS tenantId,
          finance_tenant_id AS financeTenantId,
          organization_id AS organizationId,
          purchase_request_id AS purchaseRequestId,
          from_status AS fromStatus,
          to_status AS toStatus,
          action,
          remarks,
          payload_json AS payloadJson,
          created_at AS createdAt,
          created_by AS createdBy
        FROM finance_purchase_request_history
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND purchase_request_id = ?
        ORDER BY created_at ASC
        `
      )
      .bind(
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.purchaseRequestId
      )
      .all<
        PurchaseRequestHistoryEntry & {
          payloadJson?: string | null;
        }
      >();

    return result.results.map((row) => {
      const {
        payloadJson,
        ...entry
      } = row;

      return {
        ...entry,
        payload:
          payloadJson
            ? JSON.parse(payloadJson)
            : null,
      };
    });
  }

  private async replaceLines(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    purchaseRequestId: string;
    lines: CreatePurchaseRequestInput["lines"];
    actedBy?: string | null;
    now: string;
  }): Promise<void> {
    for (
      let index = 0;
      index < params.lines.length;
      index += 1
    ) {
      const line = params.lines[index];
      const estimatedAmount =
        PurchaseRequestRules.calculateLineEstimatedAmount(
          line.quantity,
          line.estimatedRate
        );

      await this.db
        .prepare(
          `
          INSERT INTO finance_purchase_request_lines (
            id,
            tenant_id,
            finance_tenant_id,
            organization_id,
            purchase_request_id,
            line_number,
            item_type,
            description,
            quantity,
            ordered_qty,
            remaining_qty,
            estimated_rate,
            estimated_amount,
            required_by_date,
            preferred_vendor_id,
            notes,
            created_at,
            created_by,
            updated_at,
            updated_by
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `
        )
        .bind(
          newId("fprl"),
          params.tenantId,
          params.financeTenantId,
          params.organizationId,
          params.purchaseRequestId,
          index + 1,
          line.itemType,
          line.description.trim(),
          line.quantity,
          0,
          line.quantity,
          line.estimatedRate,
          estimatedAmount,
          line.requiredByDate ?? null,
          line.preferredVendorId ?? null,
          line.notes ?? null,
          params.now,
          params.actedBy ?? null,
          params.now,
          params.actedBy ?? null
        )
        .run();
    }
  }

  private async appendHistory(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    purchaseRequestId: string;
    fromStatus?: PurchaseRequestStatus | null;
    toStatus: PurchaseRequestStatus;
    action: string;
    remarks?: string | null;
    payload?: Record<string, unknown> | null;
    createdBy?: string | null;
  }): Promise<void> {
    await this.db
      .prepare(
        `
        INSERT INTO finance_purchase_request_history (
          id,
          tenant_id,
          finance_tenant_id,
          organization_id,
          purchase_request_id,
          from_status,
          to_status,
          action,
          remarks,
          payload_json,
          created_at,
          created_by
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `
      )
      .bind(
        newId("fprh"),
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.purchaseRequestId,
        params.fromStatus ?? null,
        params.toStatus,
        params.action,
        params.remarks ?? null,
        params.payload
          ? JSON.stringify(params.payload)
          : null,
        new Date().toISOString(),
        params.createdBy ?? null
      )
      .run();
  }

  private async nextRequestNumber(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId: string;
    requestDate: string;
  }): Promise<string> {
    const now = new Date().toISOString();

    const row = await this.db
      .prepare(
        `
        INSERT INTO finance_purchase_request_number_sequences (
          tenant_id,
          finance_tenant_id,
          organization_id,
          financial_year_id,
          next_number,
          updated_at
        )
        VALUES (?, ?, ?, ?, 2, ?)
        ON CONFLICT (
          tenant_id,
          finance_tenant_id,
          organization_id,
          financial_year_id
        )
        DO UPDATE SET
          next_number =
            finance_purchase_request_number_sequences.next_number + 1,
          updated_at = excluded.updated_at
        RETURNING next_number - 1 AS sequenceNumber
        `
      )
      .bind(
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.financialYearId,
        now
      )
      .first<{
        sequenceNumber: number;
      }>();

    if (!row) {
      throw new Error(
        "Unable to allocate Purchase Request number."
      );
    }

    return `PR-${numberYear(
      params.requestDate
    )}-${String(
      row.sequenceNumber
    ).padStart(6, "0")}`;
  }

  private lifecycleFields(params: {
    status: PurchaseRequestStatus;
    now: string;
    actedBy?: string | null;
    remarks?: string | null;
  }) {
    return {
      submittedAt:
        params.status === "SUBMITTED"
          ? params.now
          : null,
      submittedBy:
        params.status === "SUBMITTED"
          ? params.actedBy ?? null
          : null,
      approvedAt:
        params.status === "APPROVED"
          ? params.now
          : null,
      approvedBy:
        params.status === "APPROVED"
          ? params.actedBy ?? null
          : null,
      rejectedAt:
        params.status === "REJECTED"
          ? params.now
          : null,
      rejectedBy:
        params.status === "REJECTED"
          ? params.actedBy ?? null
          : null,
      rejectionReason:
        params.status === "REJECTED"
          ? params.remarks ?? null
          : null,
      returnedAt:
        params.status === "RETURNED"
          ? params.now
          : null,
      returnedBy:
        params.status === "RETURNED"
          ? params.actedBy ?? null
          : null,
      returnReason:
        params.status === "RETURNED"
          ? params.remarks ?? null
          : null,
      cancelledAt:
        params.status === "CANCELLED"
          ? params.now
          : null,
      cancelledBy:
        params.status === "CANCELLED"
          ? params.actedBy ?? null
          : null,
      cancellationReason:
        params.status === "CANCELLED"
          ? params.remarks ?? null
          : null,
    };
  }
}
