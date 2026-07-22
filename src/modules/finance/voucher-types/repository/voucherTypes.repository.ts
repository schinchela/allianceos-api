import type {
  CreateVoucherTypeDto,
  UpdateVoucherTypeDto,
  VoucherTypeRecord,
} from "../types/voucherTypes.types";

type D1 = D1Database;

function bool(value: unknown): boolean {
  return Number(value || 0) === 1;
}

function nullableNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  return Number(value);
}

function mapVoucherType(row: any): VoucherTypeRecord {
  return {
    id: row.id,

    tenantId: row.tenant_id,
    financeTenantId: row.finance_tenant_id,
    organizationId: row.organization_id,

    voucherCode: row.voucher_code,
    voucherName: row.voucher_name,
    shortName: row.short_name,

    transactionCategory: row.transaction_category,
    businessProcess: row.voucher_group,
    voucherOrigin: row.voucher_nature,
    voucherBehavior: row.voucher_behavior,
    postingDirection: row.posting_direction,
    postingMode: row.posting_mode,
    workflowType: row.workflow_type,
    sourceModule: row.module_source,
    voucherScope: row.voucher_scope,

    description: row.description,
    notes: row.notes,

    isSystem: bool(row.is_system),
    isActive: bool(row.is_active),

    allowManualNumbering: bool(row.allow_manual_numbering),
    autoNumberingEnabled: bool(row.auto_numbering_enabled),
    defaultNumberSeriesId: row.default_number_series_id,

    allowBackDate: bool(row.allow_back_date),
    backDateLimitDays: nullableNumber(row.back_date_limit_days),

    allowFutureDate: bool(row.allow_future_date),
    futureDateLimitDays: nullableNumber(row.future_date_limit_days),

    approvalRequired: bool(row.approval_required),
    approvalWorkflowCode: row.approval_workflow_code,

    reverseAllowed: bool(row.reverse_allowed),
    cancellationAllowed: bool(row.cancellation_allowed),
    editAfterPostingAllowed: bool(row.edit_after_posting_allowed),
    deleteBeforePostingAllowed: bool(row.delete_before_posting_allowed),

    narrationRequired: bool(row.narration_required),
    referenceRequired: bool(row.reference_required),

    chequeDetailsRequired: bool(row.cheque_details_required),
    bankAccountRequired: bool(row.bank_account_required),

    gstApplicable: bool(row.gst_applicable),
    tdsApplicable: bool(row.tds_applicable),
    tcsApplicable: bool(row.tcs_applicable),

    costCentreRequired: bool(row.cost_centre_required),
    projectRequired: bool(row.project_required),
    departmentRequired: bool(row.department_required),
    profitCentreRequired: bool(row.profit_centre_required),

    defaultStatus: row.default_status,

    postingRuleCode: row.posting_rule_code,
    postingRuleId: row.posting_rule_id,

    printTemplateCode: row.print_template_code,
    printTemplateId: row.print_template_id,

    sequenceNumber: Number(row.sequence_number || 0),
    color: row.color,
    icon: row.icon,

    status: row.status,

    createdAt: row.created_at,
    createdBy: row.created_by,
    updatedAt: row.updated_at,
    updatedBy: row.updated_by,
  };
}

export class VoucherTypesRepository {
  constructor(private readonly db: D1) {}

  async listVoucherTypes(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    status?: string;
  }): Promise<VoucherTypeRecord[]> {
    const hasStatus = !!params.status;

    const sql = hasStatus
      ? `
        SELECT *
        FROM finance_voucher_types
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND status = ?
        ORDER BY sequence_number ASC, voucher_name ASC
        `
      : `
        SELECT *
        FROM finance_voucher_types
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
        ORDER BY sequence_number ASC, voucher_name ASC
        `;

    const statement = this.db.prepare(sql);

    const result = hasStatus
      ? await statement
          .bind(
            params.tenantId,
            params.financeTenantId,
            params.organizationId,
            params.status,
          )
          .all<any>()
      : await statement
          .bind(params.tenantId, params.financeTenantId, params.organizationId)
          .all<any>();

    return (result.results ?? []).map(mapVoucherType);
  }

  async getVoucherType(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    voucherTypeId: string;
  }): Promise<VoucherTypeRecord | null> {
    const row = await this.db
      .prepare(
        `
        SELECT *
        FROM finance_voucher_types
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND id = ?
        LIMIT 1
        `,
      )
      .bind(
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.voucherTypeId,
      )
      .first<any>();

    return row ? mapVoucherType(row) : null;
  }

  async existsByCode(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    voucherCode: string;
    excludeId?: string;
  }): Promise<boolean> {
    const row = await this.db
      .prepare(
        `
        SELECT id
        FROM finance_voucher_types
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND voucher_code = ?
          AND (? IS NULL OR id <> ?)
        LIMIT 1
        `,
      )
      .bind(
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.voucherCode,
        params.excludeId || null,
        params.excludeId || null,
      )
      .first<{ id: string }>();

    return !!row;
  }

  async existsByName(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    voucherName: string;
    excludeId?: string;
  }): Promise<boolean> {
    const row = await this.db
      .prepare(
        `
        SELECT id
        FROM finance_voucher_types
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND LOWER(voucher_name) = LOWER(?)
          AND (? IS NULL OR id <> ?)
        LIMIT 1
        `,
      )
      .bind(
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.voucherName,
        params.excludeId || null,
        params.excludeId || null,
      )
      .first<{ id: string }>();

    return !!row;
  }

  async createVoucherType(params: {
    tenantId: string;
    financeTenantId: string;
    userId: string;
    dto: CreateVoucherTypeDto;
  }): Promise<string> {
    const id = crypto.randomUUID();

    await this.db
      .prepare(
        `
        INSERT INTO finance_voucher_types (
          id,
          tenant_id,
          finance_tenant_id,
          organization_id,
          voucher_code,
          voucher_name,
          short_name,
          transaction_category,
          voucher_group,
          voucher_nature,
          module_source,
          voucher_behavior,
          posting_direction,
          posting_mode,
          workflow_type,
          voucher_scope,
          description,
          notes,
          is_system,
          is_active,
          allow_manual_numbering,
          auto_numbering_enabled,
          default_number_series_id,
          allow_back_date,
          back_date_limit_days,
          allow_future_date,
          future_date_limit_days,
          approval_required,
          approval_workflow_code,
          reverse_allowed,
          cancellation_allowed,
          edit_after_posting_allowed,
          delete_before_posting_allowed,
          narration_required,
          reference_required,
          cheque_details_required,
          bank_account_required,
          gst_applicable,
          tds_applicable,
          tcs_applicable,
          cost_centre_required,
          project_required,
          department_required,
          profit_centre_required,
          default_status,
          posting_rule_code,
          posting_rule_id,
          print_template_code,
          print_template_id,
          sequence_number,
          color,
          icon,
          status,
          created_at,
          created_by,
          updated_at,
          updated_by
        )
        VALUES (
          ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
          CURRENT_TIMESTAMP,
          ?,
          CURRENT_TIMESTAMP,
          ?
        )
        `,
      )
      .bind(
        id,
        params.tenantId,
        params.financeTenantId,
        params.dto.organizationId,
        params.dto.voucherCode,
        params.dto.voucherName,
        params.dto.shortName ?? null,
        params.dto.transactionCategory,
        params.dto.businessProcess,
        params.dto.voucherOrigin,
        params.dto.sourceModule || "FINANCE",
        params.dto.voucherBehavior || "GENERAL",
        params.dto.postingDirection || "BOTH",
        params.dto.postingMode || "MANUAL",
        params.dto.workflowType || "NONE",
        params.dto.voucherScope || "ORGANIZATION",
        params.dto.description ?? null,
        params.dto.notes ?? null,
        params.dto.isSystem ? 1 : 0,
        params.dto.isActive === false ? 0 : 1,
        params.dto.allowManualNumbering ? 1 : 0,
        params.dto.autoNumberingEnabled === false ? 0 : 1,
        params.dto.defaultNumberSeriesId ?? null,
        params.dto.allowBackDate === false ? 0 : 1,
        params.dto.backDateLimitDays ?? null,
        params.dto.allowFutureDate ? 1 : 0,
        params.dto.futureDateLimitDays ?? null,
        params.dto.approvalRequired ? 1 : 0,
        params.dto.approvalWorkflowCode ?? null,
        params.dto.reverseAllowed === false ? 0 : 1,
        params.dto.cancellationAllowed === false ? 0 : 1,
        params.dto.editAfterPostingAllowed ? 1 : 0,
        params.dto.deleteBeforePostingAllowed === false ? 0 : 1,
        params.dto.narrationRequired ? 1 : 0,
        params.dto.referenceRequired ? 1 : 0,
        params.dto.chequeDetailsRequired ? 1 : 0,
        params.dto.bankAccountRequired ? 1 : 0,
        params.dto.gstApplicable ? 1 : 0,
        params.dto.tdsApplicable ? 1 : 0,
        params.dto.tcsApplicable ? 1 : 0,
        params.dto.costCentreRequired ? 1 : 0,
        params.dto.projectRequired ? 1 : 0,
        params.dto.departmentRequired ? 1 : 0,
        params.dto.profitCentreRequired ? 1 : 0,
        params.dto.defaultStatus || "DRAFT",
        params.dto.postingRuleCode ?? null,
        params.dto.postingRuleId ?? null,
        params.dto.printTemplateCode ?? null,
        params.dto.printTemplateId ?? null,
        params.dto.sequenceNumber ?? 0,
        params.dto.color ?? null,
        params.dto.icon ?? null,
        params.dto.status || "ACTIVE",
        params.userId,
        params.userId,
      )
      .run();

    return id;
  }
    async updateVoucherType(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    voucherTypeId: string;
    userId: string;
    dto: UpdateVoucherTypeDto;
  }): Promise<VoucherTypeRecord | null> {
    const existing = await this.getVoucherType(params);

    if (!existing) {
      return null;
    }

    await this.db
      .prepare(
        `
        UPDATE finance_voucher_types
        SET
          voucher_code = ?,
          voucher_name = ?,
          short_name = ?,
          transaction_category = ?,
          voucher_group = ?,
          voucher_nature = ?,
          module_source = ?,
          voucher_behavior = ?,
          posting_direction = ?,
          posting_mode = ?,
          workflow_type = ?,
          voucher_scope = ?,
          description = ?,
          notes = ?,
          is_system = ?,
          is_active = ?,
          allow_manual_numbering = ?,
          auto_numbering_enabled = ?,
          default_number_series_id = ?,
          allow_back_date = ?,
          back_date_limit_days = ?,
          allow_future_date = ?,
          future_date_limit_days = ?,
          approval_required = ?,
          approval_workflow_code = ?,
          reverse_allowed = ?,
          cancellation_allowed = ?,
          edit_after_posting_allowed = ?,
          delete_before_posting_allowed = ?,
          narration_required = ?,
          reference_required = ?,
          cheque_details_required = ?,
          bank_account_required = ?,
          gst_applicable = ?,
          tds_applicable = ?,
          tcs_applicable = ?,
          cost_centre_required = ?,
          project_required = ?,
          department_required = ?,
          profit_centre_required = ?,
          default_status = ?,
          posting_rule_code = ?,
          posting_rule_id = ?,
          print_template_code = ?,
          print_template_id = ?,
          sequence_number = ?,
          color = ?,
          icon = ?,
          status = ?,
          updated_at = CURRENT_TIMESTAMP,
          updated_by = ?
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND id = ?
        `,
      )
      .bind(
        params.dto.voucherCode ?? existing.voucherCode,
        params.dto.voucherName ?? existing.voucherName,
        params.dto.shortName === undefined
          ? existing.shortName
          : params.dto.shortName,

        params.dto.transactionCategory ?? existing.transactionCategory,
        params.dto.businessProcess ?? existing.businessProcess,
        params.dto.voucherOrigin ?? existing.voucherOrigin,
        params.dto.sourceModule ?? existing.sourceModule,
        params.dto.voucherBehavior ?? existing.voucherBehavior,
        params.dto.postingDirection ?? existing.postingDirection,
        params.dto.postingMode ?? existing.postingMode,
        params.dto.workflowType ?? existing.workflowType,
        params.dto.voucherScope ?? existing.voucherScope,

        params.dto.description === undefined
          ? existing.description
          : params.dto.description,
        params.dto.notes === undefined ? existing.notes : params.dto.notes,

        params.dto.isSystem === undefined
          ? existing.isSystem
            ? 1
            : 0
          : params.dto.isSystem
            ? 1
            : 0,

        params.dto.isActive === undefined
          ? existing.isActive
            ? 1
            : 0
          : params.dto.isActive
            ? 1
            : 0,

        params.dto.allowManualNumbering === undefined
          ? existing.allowManualNumbering
            ? 1
            : 0
          : params.dto.allowManualNumbering
            ? 1
            : 0,

        params.dto.autoNumberingEnabled === undefined
          ? existing.autoNumberingEnabled
            ? 1
            : 0
          : params.dto.autoNumberingEnabled
            ? 1
            : 0,

        params.dto.defaultNumberSeriesId === undefined
          ? existing.defaultNumberSeriesId
          : params.dto.defaultNumberSeriesId,

        params.dto.allowBackDate === undefined
          ? existing.allowBackDate
            ? 1
            : 0
          : params.dto.allowBackDate
            ? 1
            : 0,

        params.dto.backDateLimitDays === undefined
          ? existing.backDateLimitDays
          : params.dto.backDateLimitDays,

        params.dto.allowFutureDate === undefined
          ? existing.allowFutureDate
            ? 1
            : 0
          : params.dto.allowFutureDate
            ? 1
            : 0,

        params.dto.futureDateLimitDays === undefined
          ? existing.futureDateLimitDays
          : params.dto.futureDateLimitDays,

        params.dto.approvalRequired === undefined
          ? existing.approvalRequired
            ? 1
            : 0
          : params.dto.approvalRequired
            ? 1
            : 0,

        params.dto.approvalWorkflowCode === undefined
          ? existing.approvalWorkflowCode
          : params.dto.approvalWorkflowCode,

        params.dto.reverseAllowed === undefined
          ? existing.reverseAllowed
            ? 1
            : 0
          : params.dto.reverseAllowed
            ? 1
            : 0,

        params.dto.cancellationAllowed === undefined
          ? existing.cancellationAllowed
            ? 1
            : 0
          : params.dto.cancellationAllowed
            ? 1
            : 0,

        params.dto.editAfterPostingAllowed === undefined
          ? existing.editAfterPostingAllowed
            ? 1
            : 0
          : params.dto.editAfterPostingAllowed
            ? 1
            : 0,

        params.dto.deleteBeforePostingAllowed === undefined
          ? existing.deleteBeforePostingAllowed
            ? 1
            : 0
          : params.dto.deleteBeforePostingAllowed
            ? 1
            : 0,

        params.dto.narrationRequired === undefined
          ? existing.narrationRequired
            ? 1
            : 0
          : params.dto.narrationRequired
            ? 1
            : 0,

        params.dto.referenceRequired === undefined
          ? existing.referenceRequired
            ? 1
            : 0
          : params.dto.referenceRequired
            ? 1
            : 0,

        params.dto.chequeDetailsRequired === undefined
          ? existing.chequeDetailsRequired
            ? 1
            : 0
          : params.dto.chequeDetailsRequired
            ? 1
            : 0,

        params.dto.bankAccountRequired === undefined
          ? existing.bankAccountRequired
            ? 1
            : 0
          : params.dto.bankAccountRequired
            ? 1
            : 0,

        params.dto.gstApplicable === undefined
          ? existing.gstApplicable
            ? 1
            : 0
          : params.dto.gstApplicable
            ? 1
            : 0,

        params.dto.tdsApplicable === undefined
          ? existing.tdsApplicable
            ? 1
            : 0
          : params.dto.tdsApplicable
            ? 1
            : 0,

        params.dto.tcsApplicable === undefined
          ? existing.tcsApplicable
            ? 1
            : 0
          : params.dto.tcsApplicable
            ? 1
            : 0,

        params.dto.costCentreRequired === undefined
          ? existing.costCentreRequired
            ? 1
            : 0
          : params.dto.costCentreRequired
            ? 1
            : 0,

        params.dto.projectRequired === undefined
          ? existing.projectRequired
            ? 1
            : 0
          : params.dto.projectRequired
            ? 1
            : 0,

        params.dto.departmentRequired === undefined
          ? existing.departmentRequired
            ? 1
            : 0
          : params.dto.departmentRequired
            ? 1
            : 0,

        params.dto.profitCentreRequired === undefined
          ? existing.profitCentreRequired
            ? 1
            : 0
          : params.dto.profitCentreRequired
            ? 1
            : 0,

        params.dto.defaultStatus ?? existing.defaultStatus,

        params.dto.postingRuleCode === undefined
          ? existing.postingRuleCode
          : params.dto.postingRuleCode,

        params.dto.postingRuleId === undefined
          ? existing.postingRuleId
          : params.dto.postingRuleId,

        params.dto.printTemplateCode === undefined
          ? existing.printTemplateCode
          : params.dto.printTemplateCode,

        params.dto.printTemplateId === undefined
          ? existing.printTemplateId
          : params.dto.printTemplateId,

        params.dto.sequenceNumber ?? existing.sequenceNumber,

        params.dto.color === undefined ? existing.color : params.dto.color,
        params.dto.icon === undefined ? existing.icon : params.dto.icon,

        params.dto.status ?? existing.status,

        params.userId,
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.voucherTypeId,
      )
      .run();

    return this.getVoucherType(params);
  }

  async deleteVoucherType(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    voucherTypeId: string;
  }): Promise<void> {
    await this.db
      .prepare(
        `
        DELETE FROM finance_voucher_types
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND id = ?
        `,
      )
      .bind(
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.voucherTypeId,
      )
      .run();
  }

  async activateVoucherType(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    voucherTypeId: string;
    userId: string;
  }): Promise<VoucherTypeRecord | null> {
    return this.setStatus({
      ...params,
      status: "ACTIVE",
      isActive: 1,
    });
  }

  async deactivateVoucherType(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    voucherTypeId: string;
    userId: string;
  }): Promise<VoucherTypeRecord | null> {
    return this.setStatus({
      ...params,
      status: "INACTIVE",
      isActive: 0,
    });
  }

  async archiveVoucherType(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    voucherTypeId: string;
    userId: string;
  }): Promise<VoucherTypeRecord | null> {
    return this.setStatus({
      ...params,
      status: "ARCHIVED",
      isActive: 0,
    });
  }

  private async setStatus(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    voucherTypeId: string;
    userId: string;
    status: string;
    isActive: number;
  }): Promise<VoucherTypeRecord | null> {
    await this.db
      .prepare(
        `
        UPDATE finance_voucher_types
        SET
          status = ?,
          is_active = ?,
          updated_at = CURRENT_TIMESTAMP,
          updated_by = ?
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND id = ?
        `,
      )
      .bind(
        params.status,
        params.isActive,
        params.userId,
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.voucherTypeId,
      )
      .run();

    return this.getVoucherType(params);
  }
}