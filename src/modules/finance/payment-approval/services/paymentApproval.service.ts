import { ApprovalEngineService } from "../../../administration/approval-engine/approvalEngine.service";
import type {
  FinanceD1Database,
} from "../../shared/base/BaseFinanceRepository";
import type {
  FinancePaymentApprovalConfig,
  FinancePaymentApprovalDecision,
  FinancePaymentApprovalStatus,
  FinancePaymentType,
  UpdateFinancePaymentApprovalConfigInput,
} from "../entities/paymentApproval.types";

type ConfigRow = {
  id: string;
  tenant_id: string;
  finance_tenant_id: string;
  organization_id: string;
  enabled: number;
  threshold_amount: number;
  currency_code: string;
  applicable_payment_types_json: string;
  approval_policy_code: string | null;
  effective_from: string | null;
  status: string;
  created_at: string;
  created_by: string | null;
  updated_at: string;
  updated_by: string | null;
  version: number;
};

function mapConfig(row: ConfigRow): FinancePaymentApprovalConfig {
  let applicablePaymentTypes: FinancePaymentType[] = [];

  try {
    const parsed = JSON.parse(
      row.applicable_payment_types_json || "[]",
    );

    if (Array.isArray(parsed)) {
      applicablePaymentTypes = parsed.filter(
        (value): value is FinancePaymentType =>
          value === "PAYMENT_VOUCHER" ||
          value === "PURCHASE_PAYMENT",
      );
    }
  } catch {
    applicablePaymentTypes = [];
  }

  return {
    id: row.id,
    tenantId: row.tenant_id,
    financeTenantId: row.finance_tenant_id,
    organizationId: row.organization_id,
    enabled: row.enabled === 1,
    thresholdAmount: Number(row.threshold_amount || 0),
    currencyCode: row.currency_code,
    applicablePaymentTypes,
    approvalPolicyCode: row.approval_policy_code,
    effectiveFrom: row.effective_from,
    status: row.status,
    createdAt: row.created_at,
    createdBy: row.created_by,
    updatedAt: row.updated_at,
    updatedBy: row.updated_by,
    version: Number(row.version || 1),
  };
}

export class FinancePaymentApprovalService {
  constructor(
    private readonly db: FinanceD1Database,
  ) {}

  async getConfig(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
  }): Promise<FinancePaymentApprovalConfig | null> {
    const row = await this.db
      .prepare(
        `
        SELECT *
        FROM finance_payment_approval_configs
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND status = 'ACTIVE'
        LIMIT 1
        `,
      )
      .bind(
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
      )
      .first<ConfigRow>();

    return row ? mapConfig(row) : null;
  }

  async saveConfig(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    userId: string | null;
    input: UpdateFinancePaymentApprovalConfigInput;
  }): Promise<FinancePaymentApprovalConfig> {
    const thresholdAmount = Number(
      params.input.thresholdAmount,
    );

    if (
      !Number.isFinite(thresholdAmount) ||
      thresholdAmount < 0
    ) {
      throw new Error(
        "Payment approval threshold must be zero or greater.",
      );
    }

    const currencyCode = String(
      params.input.currencyCode || "",
    )
      .trim()
      .toUpperCase();

    if (!currencyCode) {
      throw new Error("Currency code is required.");
    }

    const paymentTypes = Array.from(
      new Set(params.input.applicablePaymentTypes),
    ).filter(
      (value): value is FinancePaymentType =>
        value === "PAYMENT_VOUCHER" ||
        value === "PURCHASE_PAYMENT",
    );

    if (
      params.input.enabled &&
      paymentTypes.length === 0
    ) {
      throw new Error(
        "Select at least one applicable payment type.",
      );
    }

    const current = await this.getConfig(params);
    const id = current?.id || crypto.randomUUID();

    await this.db
      .prepare(
        `
        INSERT INTO finance_payment_approval_configs (
          id,
          tenant_id,
          finance_tenant_id,
          organization_id,
          enabled,
          threshold_amount,
          currency_code,
          applicable_payment_types_json,
          approval_policy_code,
          effective_from,
          status,
          created_at,
          created_by,
          updated_at,
          updated_by,
          version
        )
        VALUES (
          ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE',
          datetime('now'), ?, datetime('now'), ?, 1
        )
        ON CONFLICT(finance_tenant_id, organization_id)
        DO UPDATE SET
          enabled = excluded.enabled,
          threshold_amount = excluded.threshold_amount,
          currency_code = excluded.currency_code,
          applicable_payment_types_json =
            excluded.applicable_payment_types_json,
          approval_policy_code =
            excluded.approval_policy_code,
          effective_from = excluded.effective_from,
          status = 'ACTIVE',
          updated_at = datetime('now'),
          updated_by = excluded.updated_by,
          version =
            finance_payment_approval_configs.version + 1
        `,
      )
      .bind(
        id,
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.input.enabled ? 1 : 0,
        thresholdAmount,
        currencyCode,
        JSON.stringify(paymentTypes),
        params.input.approvalPolicyCode?.trim() || null,
        params.input.effectiveFrom || null,
        params.userId,
        params.userId,
      )
      .run();

    const saved = await this.getConfig(params);

    if (!saved) {
      throw new Error(
        "Payment approval configuration was not saved.",
      );
    }

    return saved;
  }

  async getDecision(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    paymentType: FinancePaymentType;
    paymentId: string;
    amount: number;
    currencyCode: string;
  }): Promise<FinancePaymentApprovalDecision> {
    const config = await this.getConfig(params);

    if (
      !config ||
      !config.enabled ||
      !config.applicablePaymentTypes.includes(
        params.paymentType,
      ) ||
      params.amount <= config.thresholdAmount
    ) {
      return {
        required: false,
        status: "NOT_REQUIRED",
        approvalRequestId: null,
        thresholdAmount:
          config?.thresholdAmount ?? null,
        amount: params.amount,
        currencyCode: params.currencyCode,
        message:
          "Payment approval is not required for this transaction.",
      };
    }

    const link = await this.db
      .prepare(
        `
        SELECT
          l.approval_request_id,
          r.status
        FROM finance_payment_approval_links l
        LEFT JOIN approval_engine_requests r
          ON r.id = l.approval_request_id
         AND r.association_id = l.tenant_id
        WHERE l.tenant_id = ?
          AND l.finance_tenant_id = ?
          AND l.organization_id = ?
          AND l.payment_type = ?
          AND l.payment_id = ?
        LIMIT 1
        `,
      )
      .bind(
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.paymentType,
        params.paymentId,
      )
      .first<{
        approval_request_id: string;
        status: FinancePaymentApprovalStatus | null;
      }>();

    return {
      required: true,
      status:
        link?.status === "APPROVED" ||
        link?.status === "REJECTED" ||
        link?.status === "IN_PROGRESS"
          ? link.status
          : "PENDING",
      approvalRequestId:
        link?.approval_request_id || null,
      thresholdAmount: config.thresholdAmount,
      amount: params.amount,
      currencyCode: params.currencyCode,
      message: link
        ? "Payment approval request already exists."
        : "Payment exceeds the configured approval threshold.",
    };
  }

  async submit(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    paymentType: FinancePaymentType;
    paymentId: string;
    amount: number;
    currencyCode: string;
    title: string;
    description?: string | null;
    userId: string | null;
  }): Promise<FinancePaymentApprovalDecision> {
    const existingDecision = await this.getDecision(params);

    if (!existingDecision.required) {
      return existingDecision;
    }

    if (existingDecision.approvalRequestId) {
      return existingDecision;
    }

    const config = await this.getConfig(params);

    if (!config) {
      throw new Error(
        "Payment approval configuration was not found.",
      );
    }

    const approval = await new ApprovalEngineService(
      this.db,
    ).createRequestFromPolicy(params.tenantId, {
      module_key: "FINANCE",
      entity_type: "FINANCE_PAYMENT",
      entity_id: params.paymentId,
      policy_code:
        config.approvalPolicyCode || undefined,
      title: params.title,
      description:
        params.description ||
        `${params.paymentType} payment approval`,
      requested_by: params.userId,
      priority: "NORMAL",
      source_payload_json: JSON.stringify({
        financeTenantId: params.financeTenantId,
        organizationId: params.organizationId,
        paymentType: params.paymentType,
        paymentId: params.paymentId,
        amount: params.amount,
        currencyCode: params.currencyCode,
        thresholdAmount: config.thresholdAmount,
      }),
    });

    await this.db
      .prepare(
        `
        INSERT INTO finance_payment_approval_links (
          id,
          tenant_id,
          finance_tenant_id,
          organization_id,
          payment_type,
          payment_id,
          amount,
          currency_code,
          approval_request_id,
          status,
          created_at,
          created_by,
          updated_at,
          updated_by
        )
        VALUES (
          ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING',
          datetime('now'), ?, datetime('now'), ?
        )
        `,
      )
      .bind(
        crypto.randomUUID(),
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.paymentType,
        params.paymentId,
        params.amount,
        params.currencyCode,
        approval.id,
        params.userId,
        params.userId,
      )
      .run();

    return {
      required: true,
      status: "PENDING",
      approvalRequestId: approval.id,
      thresholdAmount: config.thresholdAmount,
      amount: params.amount,
      currencyCode: params.currencyCode,
      message:
        "Payment has been submitted to the Approval Center.",
    };
  }

  async assertApprovedOrCreate(
    params: Parameters<
      FinancePaymentApprovalService["submit"]
    >[0],
  ): Promise<FinancePaymentApprovalDecision> {
    const decision = await this.submit(params);

    if (!decision.required) {
      return decision;
    }

    if (decision.status === "APPROVED") {
      return decision;
    }

    if (decision.status === "REJECTED") {
      throw new Error(
        `Payment approval was rejected. Approval request: ${decision.approvalRequestId}.`,
      );
    }

    throw new Error(
      `Payment is awaiting approval in the Administration Approval Center. Approval request: ${decision.approvalRequestId}.`,
    );
  }
}
