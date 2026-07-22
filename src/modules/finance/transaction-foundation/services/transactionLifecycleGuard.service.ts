import {
  BaseFinanceService,
} from "../../shared/base/BaseFinanceService";

import type {
  FinanceD1Database,
} from "../../shared/base/BaseFinanceRepository";

export type FinanceTransactionAction =
  | "POST"
  | "CANCEL"
  | "REVERSE";

export type FinanceTransactionReasonCategory =
  | "CANCELLATION"
  | "REVERSAL";

export interface TransactionActionContext {
  financeTenantId: string;
  organizationId: string;
  transactionType: string;
  documentId: string;
  actionType: FinanceTransactionAction;
  idempotencyKey?: string | null;
  reasonCodeId?: string | null;
  remarks?: string | null;
  userId?: string | null;
}

export interface ValidatedReasonCode {
  id: string;
  code: string;
  name: string;
  category: string;
  remarksRequired: boolean;
  approvalRequired: boolean;
  supportingDocumentRequired: boolean;
  accountingImpact: boolean;
  displayReason: string;
}

type ReasonCodeRow = {
  id: string;
  code: string;
  name: string;
  category: string;
  allowed_transaction_types_json: string | null;
  remarks_required: number;
  approval_required: number;
  supporting_document_required: number;
  accounting_impact: number;
};

type ActionRow = {
  id: string;
  status: "STARTED" | "COMPLETED" | "FAILED";
  result_reference: string | null;
};

export class TransactionLifecycleGuardService
  extends BaseFinanceService {
  public constructor(
    private readonly db: FinanceD1Database,
  ) {
    super();
  }

  public assertExpectedVersion(
    currentVersion: number,
    expectedVersion: unknown,
  ): void {
    if (
      expectedVersion === undefined ||
      expectedVersion === null ||
      expectedVersion === ""
    ) {
      return;
    }

    const normalized =
      Number(expectedVersion);

    if (
      !Number.isInteger(normalized) ||
      normalized < 1
    ) {
      this.validation({
        expectedVersion:
          "Must be a positive integer.",
      });
    }

    if (normalized !== currentVersion) {
      this.conflict(
        "Transaction version conflict.",
        {
          expectedVersion: normalized,
          currentVersion,
        },
      );
    }
  }

  public async validateReasonCode(
    financeTenantId: string,
    organizationId: string,
    reasonCodeId: unknown,
    transactionType: string,
    requiredCategory:
      FinanceTransactionReasonCategory,
    remarks: unknown,
  ): Promise<ValidatedReasonCode> {
    if (
      typeof reasonCodeId !== "string" ||
      !reasonCodeId.trim()
    ) {
      this.validation({
        reasonCodeId:
          "Select a Reason Code.",
      });
    }

    const row =
      await this.db
        .prepare(
          `
          SELECT
            id,
            code,
            name,
            category,
            allowed_transaction_types_json,
            remarks_required,
            approval_required,
            supporting_document_required,
            accounting_impact
          FROM finance_reason_codes
          WHERE id = ?
            AND finance_tenant_id = ?
            AND organization_id = ?
            AND status = 'ACTIVE'
            AND deleted_at IS NULL
            AND (
              effective_from IS NULL
              OR effective_from <= date('now')
            )
            AND (
              effective_to IS NULL
              OR effective_to >= date('now')
            )
          LIMIT 1
          `,
        )
        .bind(
          reasonCodeId.trim(),
          financeTenantId,
          organizationId,
        )
        .first<ReasonCodeRow>();

    if (!row) {
      this.notFound(
        "Reason Code was not found or is not active.",
      );
    }

    if (row.category !== requiredCategory) {
      this.validation({
        reasonCodeId:
          `Reason Code must belong to ${requiredCategory}.`,
      });
    }

    let allowedTransactionTypes:
      string[] = [];

    if (row.allowed_transaction_types_json) {
      try {
        const parsed =
          JSON.parse(
            row.allowed_transaction_types_json,
          ) as unknown;

        if (Array.isArray(parsed)) {
          allowedTransactionTypes =
            parsed.filter(
              (value): value is string =>
                typeof value === "string",
            );
        }
      } catch {
        allowedTransactionTypes = [];
      }
    }

    if (
      allowedTransactionTypes.length > 0 &&
      !allowedTransactionTypes.includes(
        transactionType,
      ) &&
      !allowedTransactionTypes.includes("OTHER")
    ) {
      this.validation({
        reasonCodeId:
          `Reason Code is not permitted for ${transactionType}.`,
      });
    }

    const normalizedRemarks =
      typeof remarks === "string"
        ? remarks.trim()
        : "";

    if (
      Number(row.remarks_required) === 1 &&
      !normalizedRemarks
    ) {
      this.validation({
        remarks:
          "Remarks are required for the selected Reason Code.",
      });
    }

    return {
      id: row.id,
      code: row.code,
      name: row.name,
      category: row.category,
      remarksRequired:
        Number(row.remarks_required) === 1,
      approvalRequired:
        Number(row.approval_required) === 1,
      supportingDocumentRequired:
        Number(
          row.supporting_document_required,
        ) === 1,
      accountingImpact:
        Number(row.accounting_impact) === 1,
      displayReason:
        normalizedRemarks
          ? `${row.code} · ${row.name} — ${normalizedRemarks}`
          : `${row.code} · ${row.name}`,
    };
  }

  public async beginAction(
    context: TransactionActionContext,
  ): Promise<{
    actionId: string;
    idempotencyKey: string;
    replay: boolean;
    status:
      | "STARTED"
      | "COMPLETED"
      | "FAILED";
    resultReference: string | null;
  }> {
    const idempotencyKey =
      context.idempotencyKey?.trim() ||
      [
        context.transactionType,
        context.documentId,
        context.actionType,
      ].join(":");

    const existing =
      await this.db
        .prepare(
          `
          SELECT
            id,
            status,
            result_reference
          FROM finance_transaction_action_registry
          WHERE finance_tenant_id = ?
            AND organization_id = ?
            AND idempotency_key = ?
          LIMIT 1
          `,
        )
        .bind(
          context.financeTenantId,
          context.organizationId,
          idempotencyKey,
        )
        .first<ActionRow>();

    if (existing) {
      return {
        actionId: existing.id,
        idempotencyKey,
        replay: true,
        status: existing.status,
        resultReference:
          existing.result_reference,
      };
    }

    const actionId =
      `ftxa_${crypto
        .randomUUID()
        .replaceAll("-", "")}`;

    await this.db
      .prepare(
        `
        INSERT INTO finance_transaction_action_registry (
          id,
          finance_tenant_id,
          organization_id,
          transaction_type,
          document_id,
          action_type,
          idempotency_key,
          reason_code_id,
          remarks,
          status,
          started_at,
          started_by
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'STARTED', ?, ?)
        `,
      )
      .bind(
        actionId,
        context.financeTenantId,
        context.organizationId,
        context.transactionType,
        context.documentId,
        context.actionType,
        idempotencyKey,
        context.reasonCodeId ?? null,
        context.remarks ?? null,
        this.now(),
        context.userId ?? null,
      )
      .run();

    return {
      actionId,
      idempotencyKey,
      replay: false,
      status: "STARTED",
      resultReference: null,
    };
  }

  public async completeAction(
    actionId: string,
    resultReference: string | null,
    userId: string | null,
  ): Promise<void> {
    await this.db
      .prepare(
        `
        UPDATE finance_transaction_action_registry
        SET
          status = 'COMPLETED',
          result_reference = ?,
          completed_at = ?,
          completed_by = ?,
          failure_message = NULL
        WHERE id = ?
        `,
      )
      .bind(
        resultReference,
        this.now(),
        userId,
        actionId,
      )
      .run();
  }

  public async failAction(
    actionId: string,
    message: string,
    userId: string | null,
  ): Promise<void> {
    await this.db
      .prepare(
        `
        UPDATE finance_transaction_action_registry
        SET
          status = 'FAILED',
          failure_message = ?,
          completed_at = ?,
          completed_by = ?
        WHERE id = ?
        `,
      )
      .bind(
        message,
        this.now(),
        userId,
        actionId,
      )
      .run();
  }
}
