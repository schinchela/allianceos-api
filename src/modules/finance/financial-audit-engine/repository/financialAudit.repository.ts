import {
  BaseFinanceRepository,
  type FinanceD1Database,
} from "../../shared/base/BaseFinanceRepository";
import type {
  CreateFinancialAuditEngagementInput,
  FinancialAuditEngagement,
  FinancialAuditEngagementListFilters,
  FinancialAuditEngagementVoucher,
  FinancialAuditEvent,
  FinancialAuditEventType,
  FinancialAuditException,
  FinancialAuditExceptionSeverity,
  FinancialAuditExceptionStatus,
  FinancialAuditOpinion,
  FinancialAuditReview,
  FinancialAuditVoucherReviewStatus,
  RaiseFinancialAuditExceptionInput,
} from "../entities";

interface FinancialAuditEngagementRow {
  id: string;
  tenant_id: string;
  finance_tenant_id: string;
  organization_id: string;
  financial_year_id: string;
  audit_type: FinancialAuditEngagement["auditType"];
  title: string;
  description: string | null;
  status: FinancialAuditEngagement["status"];
  population_source: FinancialAuditEngagement["populationSource"];
  source_engine: string | null;
  source_type: string | null;
  from_date: string | null;
  to_date: string | null;
  sampling_config_json: string;
  materiality_config_json: string | null;
  close_config_json: string;
  total_population_count: number;
  required_sample_count: number;
  selected_sample_count: number;
  audited_sample_count: number;
  exception_count: number;
  open_exception_count: number;
  final_opinion: FinancialAuditOpinion | null;
  final_conclusion: string | null;
  opened_at: string | null;
  closed_at: string | null;
  closed_by: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

interface FinancialAuditEngagementVoucherRow {
  id: string;
  tenant_id: string;
  finance_tenant_id: string;
  organization_id: string;
  engagement_id: string;
  source_engine: string;
  source_type: string;
  source_id: string;
  voucher_number: string | null;
  voucher_date: string | null;
  party_id: string | null;
  account_id: string | null;
  amount: number;
  currency_code: string | null;
  posting_request_id: string | null;
  ledger_entry_count: number;
  voucher_version_id: string | null;
  voucher_version_number: number | null;
  risk_level: FinancialAuditEngagementVoucher["riskLevel"];
  risk_reason: string | null;
  review_status: FinancialAuditVoucherReviewStatus;
  selected_by: string | null;
  selected_at: string;
  reviewed_by: string | null;
  reviewed_at: string | null;
  audited_by: string | null;
  audited_at: string | null;
  latest_known_voucher_version_id: string | null;
  latest_known_voucher_version_number: number | null;
  requires_re_review: number;
  created_at: string;
  updated_at: string;
}

interface FinancialAuditReviewRow {
  id: string;
  tenant_id: string;
  finance_tenant_id: string;
  organization_id: string;
  engagement_id: string;
  engagement_voucher_id: string;
  source_engine: string;
  source_type: string;
  source_id: string;
  voucher_version_id: string | null;
  voucher_version_number: number | null;
  review_status: FinancialAuditVoucherReviewStatus;
  review_notes: string | null;
  tick_marks_json: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

interface FinancialAuditExceptionRow {
  id: string;
  tenant_id: string;
  finance_tenant_id: string;
  organization_id: string;
  engagement_id: string;
  engagement_voucher_id: string;
  review_id: string | null;
  severity: FinancialAuditExceptionSeverity;
  status: FinancialAuditExceptionStatus;
  title: string;
  description: string;
  requested_correction: string | null;
  management_response: string | null;
  management_responded_by: string | null;
  management_responded_at: string | null;
  auditor_conclusion: string | null;
  closed_by: string | null;
  closed_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

interface FinancialAuditEventRow {
  id: string;
  tenant_id: string;
  finance_tenant_id: string;
  organization_id: string;
  engagement_id: string;
  engagement_voucher_id: string | null;
  exception_id: string | null;
  event_type: FinancialAuditEventType;
  from_status: string | null;
  to_status: string | null;
  message: string | null;
  metadata_json: string | null;
  performed_by: string | null;
  performed_at: string;
}

export interface CreateFinancialAuditEngagementVoucherRecord {
  id: string;
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  engagementId: string;
  sourceEngine: string;
  sourceType: string;
  sourceId: string;
  voucherNumber: string | null;
  voucherDate: string | null;
  partyId: string | null;
  accountId: string | null;
  amount: number;
  currencyCode: string | null;
  postingRequestId: string | null;
  ledgerEntryCount: number;
  voucherVersionId: string | null;
  voucherVersionNumber: number | null;
  riskLevel: FinancialAuditEngagementVoucher["riskLevel"];
  riskReason: string | null;
  selectedBy: string | null;
  selectedAt: string;
  now: string;
}

function id(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, "")}`;
}

export class FinancialAuditRepository extends BaseFinanceRepository {
  constructor(db: FinanceD1Database) {
    super(db);
  }

  async createEngagement(params: {
    tenantId: string;
    financeTenantId: string;
    userId: string | null;
    input: CreateFinancialAuditEngagementInput;
    totalPopulationCount: number;
    requiredSampleCount: number;
    now: string;
  }): Promise<FinancialAuditEngagement> {
    const engagementId = id("fae");

    await this.run(
      `
      INSERT INTO finance_audit_engagements (
        id,
        tenant_id,
        finance_tenant_id,
        organization_id,
        financial_year_id,
        audit_type,
        title,
        description,
        status,
        population_source,
        source_engine,
        source_type,
        from_date,
        to_date,
        sampling_config_json,
        materiality_config_json,
        close_config_json,
        total_population_count,
        required_sample_count,
        selected_sample_count,
        audited_sample_count,
        exception_count,
        open_exception_count,
        final_opinion,
        final_conclusion,
        opened_at,
        closed_at,
        closed_by,
        created_by,
        created_at,
        updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'DRAFT', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, ?, ?, ?)
      `,
      [
        engagementId,
        params.tenantId,
        params.financeTenantId,
        params.input.organizationId,
        params.input.financialYearId,
        params.input.auditType,
        params.input.title,
        params.input.description ?? null,
        params.input.populationSource,
        params.input.sourceEngine ?? null,
        params.input.sourceType ?? null,
        params.input.fromDate ?? null,
        params.input.toDate ?? null,
        JSON.stringify(params.input.samplingConfig),
        params.input.materialityConfig
          ? JSON.stringify(params.input.materialityConfig)
          : null,
        JSON.stringify(params.input.closeConfig),
        params.totalPopulationCount,
        params.requiredSampleCount,
        params.userId,
        params.now,
        params.now,
      ],
    );

    await this.createEvent({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.input.organizationId,
      engagementId,
      engagementVoucherId: null,
      exceptionId: null,
      eventType: "ENGAGEMENT_CREATED",
      fromStatus: null,
      toStatus: "DRAFT",
      message: "Financial audit engagement created.",
      metadata: {
        auditType: params.input.auditType,
        populationSource: params.input.populationSource,
        requiredSampleCount: params.requiredSampleCount,
      },
      performedBy: params.userId,
      performedAt: params.now,
    });

    const engagement = await this.findEngagementById({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.input.organizationId,
      engagementId,
    });

    if (!engagement) {
      throw new Error("Financial audit engagement was created but could not be loaded.");
    }

    return engagement;
  }

  async listEngagements(params: {
    tenantId: string;
    financeTenantId: string;
    filters: FinancialAuditEngagementListFilters;
  }): Promise<FinancialAuditEngagement[]> {
    const where = [
      "tenant_id = ?",
      "finance_tenant_id = ?",
      "organization_id = ?",
    ];

    const bindings: Array<string | number | null> = [
      params.tenantId,
      params.financeTenantId,
      params.filters.organizationId,
    ];

    if (params.filters.financialYearId) {
      where.push("financial_year_id = ?");
      bindings.push(params.filters.financialYearId);
    }

    if (params.filters.status) {
      where.push("status = ?");
      bindings.push(params.filters.status);
    }

    if (params.filters.auditType) {
      where.push("audit_type = ?");
      bindings.push(params.filters.auditType);
    }

    const rows = await this.all<FinancialAuditEngagementRow>(
      `
      SELECT *
      FROM finance_audit_engagements
      WHERE ${where.join(" AND ")}
      ORDER BY created_at DESC
      `,
      bindings,
    );

    return rows.map((row) => this.mapEngagement(row));
  }

  async findEngagementById(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    engagementId: string;
  }): Promise<FinancialAuditEngagement | null> {
    const row = await this.first<FinancialAuditEngagementRow>(
      `
      SELECT *
      FROM finance_audit_engagements
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND id = ?
      LIMIT 1
      `,
      [
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.engagementId,
      ],
    );

    return row ? this.mapEngagement(row) : null;
  }

  async openEngagement(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    engagement: FinancialAuditEngagement;
    userId: string | null;
    now: string;
  }): Promise<FinancialAuditEngagement> {
    await this.run(
      `
      UPDATE finance_audit_engagements
      SET status = 'OPEN',
          opened_at = ?,
          updated_at = ?
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND id = ?
      `,
      [
        params.now,
        params.now,
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.engagement.id,
      ],
    );

    await this.createEvent({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      engagementId: params.engagement.id,
      engagementVoucherId: null,
      exceptionId: null,
      eventType: "ENGAGEMENT_OPENED",
      fromStatus: params.engagement.status,
      toStatus: "OPEN",
      message: "Financial audit engagement opened.",
      metadata: null,
      performedBy: params.userId,
      performedAt: params.now,
    });

    const updated = await this.findEngagementById({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      engagementId: params.engagement.id,
    });

    if (!updated) {
      throw new Error("Financial audit engagement was opened but could not be loaded.");
    }

    return updated;
  }

  async addEngagementVouchers(
    records: CreateFinancialAuditEngagementVoucherRecord[],
  ): Promise<void> {
    for (const record of records) {
      await this.run(
        `
        INSERT OR IGNORE INTO finance_audit_engagement_vouchers (
          id,
          tenant_id,
          finance_tenant_id,
          organization_id,
          engagement_id,
          source_engine,
          source_type,
          source_id,
          voucher_number,
          voucher_date,
          party_id,
          account_id,
          amount,
          currency_code,
          posting_request_id,
          ledger_entry_count,
          voucher_version_id,
          voucher_version_number,
          risk_level,
          risk_reason,
          review_status,
          selected_by,
          selected_at,
          reviewed_by,
          reviewed_at,
          audited_by,
          audited_at,
          latest_known_voucher_version_id,
          latest_known_voucher_version_number,
          requires_re_review,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'NOT_REVIEWED', ?, ?, NULL, NULL, NULL, NULL, ?, ?, 0, ?, ?)
        `,
        [
          record.id,
          record.tenantId,
          record.financeTenantId,
          record.organizationId,
          record.engagementId,
          record.sourceEngine,
          record.sourceType,
          record.sourceId,
          record.voucherNumber,
          record.voucherDate,
          record.partyId,
          record.accountId,
          record.amount,
          record.currencyCode,
          record.postingRequestId,
          record.ledgerEntryCount,
          record.voucherVersionId,
          record.voucherVersionNumber,
          record.riskLevel,
          record.riskReason,
          record.selectedBy,
          record.selectedAt,
          record.voucherVersionId,
          record.voucherVersionNumber,
          record.now,
          record.now,
        ],
      );
    }
  }

  async listEngagementVouchers(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    engagementId: string;
    reviewStatus?: FinancialAuditVoucherReviewStatus | null;
  }): Promise<FinancialAuditEngagementVoucher[]> {
    const where = [
      "tenant_id = ?",
      "finance_tenant_id = ?",
      "organization_id = ?",
      "engagement_id = ?",
    ];

    const bindings: Array<string | number | null> = [
      params.tenantId,
      params.financeTenantId,
      params.organizationId,
      params.engagementId,
    ];

    if (params.reviewStatus) {
      where.push("review_status = ?");
      bindings.push(params.reviewStatus);
    }

    const rows = await this.all<FinancialAuditEngagementVoucherRow>(
      `
      SELECT *
      FROM finance_audit_engagement_vouchers
      WHERE ${where.join(" AND ")}
      ORDER BY risk_level DESC, amount DESC, voucher_date ASC, created_at ASC
      `,
      bindings,
    );

    return rows.map((row) => this.mapEngagementVoucher(row));
  }

  async findEngagementVoucherById(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    engagementVoucherId: string;
  }): Promise<FinancialAuditEngagementVoucher | null> {
    const row = await this.first<FinancialAuditEngagementVoucherRow>(
      `
      SELECT *
      FROM finance_audit_engagement_vouchers
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND id = ?
      LIMIT 1
      `,
      [
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.engagementVoucherId,
      ],
    );

    return row ? this.mapEngagementVoucher(row) : null;
  }

  async markVoucherInReview(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    voucher: FinancialAuditEngagementVoucher;
    userId: string | null;
    now: string;
  }): Promise<FinancialAuditEngagementVoucher> {
    await this.updateVoucherReviewStatus({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      engagementVoucherId: params.voucher.id,
      fromStatus: params.voucher.reviewStatus,
      toStatus: "IN_REVIEW",
      reviewedBy: params.userId,
      reviewedAt: params.now,
      auditedBy: null,
      auditedAt: null,
      userId: params.userId,
      now: params.now,
      eventType: "VOUCHER_MARKED_IN_REVIEW",
      message: "Audit voucher marked in review.",
    });

    const updated = await this.findEngagementVoucherById({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      engagementVoucherId: params.voucher.id,
    });

    if (!updated) {
      throw new Error("Audit voucher was updated but could not be loaded.");
    }

    return updated;
  }

  async markVoucherAudited(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    voucher: FinancialAuditEngagementVoucher;
    reviewNotes: string | null;
    tickMarksJson: string | null;
    userId: string | null;
    now: string;
  }): Promise<{
    voucher: FinancialAuditEngagementVoucher;
    review: FinancialAuditReview;
  }> {
    const reviewId = id("far");

    await this.run(
      `
      INSERT INTO finance_audit_reviews (
        id,
        tenant_id,
        finance_tenant_id,
        organization_id,
        engagement_id,
        engagement_voucher_id,
        source_engine,
        source_type,
        source_id,
        voucher_version_id,
        voucher_version_number,
        review_status,
        review_notes,
        tick_marks_json,
        reviewed_by,
        reviewed_at,
        created_at,
        updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'AUDITED', ?, ?, ?, ?, ?, ?)
      `,
      [
        reviewId,
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.voucher.engagementId,
        params.voucher.id,
        params.voucher.sourceEngine,
        params.voucher.sourceType,
        params.voucher.sourceId,
        params.voucher.latestKnownVoucherVersionId,
        params.voucher.latestKnownVoucherVersionNumber,
        params.reviewNotes,
        params.tickMarksJson,
        params.userId,
        params.now,
        params.now,
        params.now,
      ],
    );

    await this.updateVoucherReviewStatus({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      engagementVoucherId: params.voucher.id,
      fromStatus: params.voucher.reviewStatus,
      toStatus: "AUDITED",
      reviewedBy: params.userId,
      reviewedAt: params.now,
      auditedBy: params.userId,
      auditedAt: params.now,
      userId: params.userId,
      now: params.now,
      eventType: "VOUCHER_MARKED_AUDITED",
      message: "Audit voucher marked audited.",
    });

    await this.refreshEngagementStats({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      engagementId: params.voucher.engagementId,
      now: params.now,
    });

    const updatedVoucher = await this.findEngagementVoucherById({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      engagementVoucherId: params.voucher.id,
    });

    const review = await this.findReviewById({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      reviewId,
    });

    if (!updatedVoucher || !review) {
      throw new Error("Audit review was created but could not be loaded.");
    }

    return {
      voucher: updatedVoucher,
      review,
    };
  }

  async raiseException(params: {
    tenantId: string;
    financeTenantId: string;
    userId: string | null;
    voucher: FinancialAuditEngagementVoucher;
    input: RaiseFinancialAuditExceptionInput;
    now: string;
  }): Promise<FinancialAuditException> {
    const exceptionId = id("faex");

    await this.run(
      `
      INSERT INTO finance_audit_exceptions (
        id,
        tenant_id,
        finance_tenant_id,
        organization_id,
        engagement_id,
        engagement_voucher_id,
        review_id,
        severity,
        status,
        title,
        description,
        requested_correction,
        management_response,
        management_responded_by,
        management_responded_at,
        auditor_conclusion,
        closed_by,
        closed_at,
        created_by,
        created_at,
        updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'OPEN', ?, ?, ?, NULL, NULL, NULL, NULL, NULL, NULL, ?, ?, ?)
      `,
      [
        exceptionId,
        params.tenantId,
        params.financeTenantId,
        params.input.organizationId,
        params.voucher.engagementId,
        params.voucher.id,
        params.input.reviewId ?? null,
        params.input.severity,
        params.input.title,
        params.input.description,
        params.input.requestedCorrection ?? null,
        params.userId,
        params.now,
        params.now,
      ],
    );

    await this.updateVoucherReviewStatus({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.input.organizationId,
      engagementVoucherId: params.voucher.id,
      fromStatus: params.voucher.reviewStatus,
      toStatus: "EXCEPTION_RAISED",
      reviewedBy: params.userId,
      reviewedAt: params.now,
      auditedBy: null,
      auditedAt: null,
      userId: params.userId,
      now: params.now,
      eventType: "EXCEPTION_RAISED",
      message: params.input.title,
      exceptionId,
    });

    await this.refreshEngagementStats({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.input.organizationId,
      engagementId: params.voucher.engagementId,
      now: params.now,
    });

    const exception = await this.findExceptionById({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.input.organizationId,
      exceptionId,
    });

    if (!exception) {
      throw new Error("Audit exception was created but could not be loaded.");
    }

    return exception;
  }

  async respondToException(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    exception: FinancialAuditException;
    managementResponse: string;
    userId: string | null;
    now: string;
  }): Promise<FinancialAuditException> {
    await this.run(
      `
      UPDATE finance_audit_exceptions
      SET status = 'MANAGEMENT_RESPONDED',
          management_response = ?,
          management_responded_by = ?,
          management_responded_at = ?,
          updated_at = ?
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND id = ?
      `,
      [
        params.managementResponse,
        params.userId,
        params.now,
        params.now,
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.exception.id,
      ],
    );

    await this.createEvent({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      engagementId: params.exception.engagementId,
      engagementVoucherId: params.exception.engagementVoucherId,
      exceptionId: params.exception.id,
      eventType: "MANAGEMENT_RESPONDED",
      fromStatus: params.exception.status,
      toStatus: "MANAGEMENT_RESPONDED",
      message: "Management response recorded.",
      metadata: null,
      performedBy: params.userId,
      performedAt: params.now,
    });

    await this.refreshEngagementStats({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      engagementId: params.exception.engagementId,
      now: params.now,
    });

    const updated = await this.findExceptionById({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      exceptionId: params.exception.id,
    });

    if (!updated) {
      throw new Error("Audit exception was updated but could not be loaded.");
    }

    return updated;
  }

  async closeEngagement(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    engagement: FinancialAuditEngagement;
    finalOpinion: FinancialAuditOpinion;
    finalConclusion: string;
    userId: string | null;
    now: string;
  }): Promise<FinancialAuditEngagement> {
    await this.run(
      `
      UPDATE finance_audit_engagements
      SET status = 'CLOSED',
          final_opinion = ?,
          final_conclusion = ?,
          closed_by = ?,
          closed_at = ?,
          updated_at = ?
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND id = ?
      `,
      [
        params.finalOpinion,
        params.finalConclusion,
        params.userId,
        params.now,
        params.now,
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.engagement.id,
      ],
    );

    await this.createEvent({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      engagementId: params.engagement.id,
      engagementVoucherId: null,
      exceptionId: null,
      eventType: "ENGAGEMENT_CLOSED",
      fromStatus: params.engagement.status,
      toStatus: "CLOSED",
      message: "Financial audit engagement closed.",
      metadata: {
        finalOpinion: params.finalOpinion,
      },
      performedBy: params.userId,
      performedAt: params.now,
    });

    const updated = await this.findEngagementById({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      engagementId: params.engagement.id,
    });

    if (!updated) {
      throw new Error("Financial audit engagement was closed but could not be loaded.");
    }

    return updated;
  }

  async listEvents(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    engagementId: string;
  }): Promise<FinancialAuditEvent[]> {
    const rows = await this.all<FinancialAuditEventRow>(
      `
      SELECT *
      FROM finance_audit_events
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND engagement_id = ?
      ORDER BY performed_at DESC
      `,
      [
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.engagementId,
      ],
    );

    return rows.map((row) => this.mapEvent(row));
  }

  async findReviewById(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    reviewId: string;
  }): Promise<FinancialAuditReview | null> {
    const row = await this.first<FinancialAuditReviewRow>(
      `
      SELECT *
      FROM finance_audit_reviews
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND id = ?
      LIMIT 1
      `,
      [
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.reviewId,
      ],
    );

    return row ? this.mapReview(row) : null;
  }

  async findExceptionById(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    exceptionId: string;
  }): Promise<FinancialAuditException | null> {
    const row = await this.first<FinancialAuditExceptionRow>(
      `
      SELECT *
      FROM finance_audit_exceptions
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND id = ?
      LIMIT 1
      `,
      [
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.exceptionId,
      ],
    );

    return row ? this.mapException(row) : null;
  }

  async refreshEngagementStats(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    engagementId: string;
    now: string;
  }): Promise<void> {
    await this.run(
      `
      UPDATE finance_audit_engagements
      SET selected_sample_count = (
            SELECT COUNT(*)
            FROM finance_audit_engagement_vouchers
            WHERE tenant_id = ?
              AND finance_tenant_id = ?
              AND organization_id = ?
              AND engagement_id = ?
          ),
          audited_sample_count = (
            SELECT COUNT(*)
            FROM finance_audit_engagement_vouchers
            WHERE tenant_id = ?
              AND finance_tenant_id = ?
              AND organization_id = ?
              AND engagement_id = ?
              AND review_status IN ('AUDITED', 'ACCEPTED_WITH_EXCEPTION')
          ),
          exception_count = (
            SELECT COUNT(*)
            FROM finance_audit_exceptions
            WHERE tenant_id = ?
              AND finance_tenant_id = ?
              AND organization_id = ?
              AND engagement_id = ?
          ),
          open_exception_count = (
            SELECT COUNT(*)
            FROM finance_audit_exceptions
            WHERE tenant_id = ?
              AND finance_tenant_id = ?
              AND organization_id = ?
              AND engagement_id = ?
              AND status IN ('OPEN', 'MANAGEMENT_RESPONDED', 'CORRECTED', 'REJECTED')
          ),
          updated_at = ?
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND id = ?
      `,
      [
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.engagementId,
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.engagementId,
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.engagementId,
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.engagementId,
        params.now,
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.engagementId,
      ],
    );
  }

  private async updateVoucherReviewStatus(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    engagementVoucherId: string;
    fromStatus: FinancialAuditVoucherReviewStatus;
    toStatus: FinancialAuditVoucherReviewStatus;
    reviewedBy: string | null;
    reviewedAt: string | null;
    auditedBy: string | null;
    auditedAt: string | null;
    userId: string | null;
    now: string;
    eventType: FinancialAuditEventType;
    message: string | null;
    exceptionId?: string | null;
  }): Promise<void> {
    await this.run(
      `
      UPDATE finance_audit_engagement_vouchers
      SET review_status = ?,
          reviewed_by = COALESCE(?, reviewed_by),
          reviewed_at = COALESCE(?, reviewed_at),
          audited_by = COALESCE(?, audited_by),
          audited_at = COALESCE(?, audited_at),
          updated_at = ?
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND id = ?
      `,
      [
        params.toStatus,
        params.reviewedBy,
        params.reviewedAt,
        params.auditedBy,
        params.auditedAt,
        params.now,
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.engagementVoucherId,
      ],
    );

    const voucher = await this.findEngagementVoucherById({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      engagementVoucherId: params.engagementVoucherId,
    });

    if (voucher) {
      await this.createEvent({
        tenantId: params.tenantId,
        financeTenantId: params.financeTenantId,
        organizationId: params.organizationId,
        engagementId: voucher.engagementId,
        engagementVoucherId: voucher.id,
        exceptionId: params.exceptionId ?? null,
        eventType: params.eventType,
        fromStatus: params.fromStatus,
        toStatus: params.toStatus,
        message: params.message,
        metadata: null,
        performedBy: params.userId,
        performedAt: params.now,
      });
    }
  }

  private async createEvent(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    engagementId: string;
    engagementVoucherId: string | null;
    exceptionId: string | null;
    eventType: FinancialAuditEventType;
    fromStatus: string | null;
    toStatus: string | null;
    message: string | null;
    metadata: Record<string, unknown> | null;
    performedBy: string | null;
    performedAt: string;
  }): Promise<void> {
    await this.run(
      `
      INSERT INTO finance_audit_events (
        id,
        tenant_id,
        finance_tenant_id,
        organization_id,
        engagement_id,
        engagement_voucher_id,
        exception_id,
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
        id("faev"),
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.engagementId,
        params.engagementVoucherId,
        params.exceptionId,
        params.eventType,
        params.fromStatus,
        params.toStatus,
        params.message,
        params.metadata ? JSON.stringify(params.metadata) : null,
        params.performedBy,
        params.performedAt,
      ],
    );
  }

  private mapEngagement(row: FinancialAuditEngagementRow): FinancialAuditEngagement {
    return {
      id: row.id,
      tenantId: row.tenant_id,
      financeTenantId: row.finance_tenant_id,
      organizationId: row.organization_id,
      financialYearId: row.financial_year_id,
      auditType: row.audit_type,
      title: row.title,
      description: row.description,
      status: row.status,
      populationSource: row.population_source,
      sourceEngine: row.source_engine,
      sourceType: row.source_type,
      fromDate: row.from_date,
      toDate: row.to_date,
      samplingConfigJson: row.sampling_config_json,
      materialityConfigJson: row.materiality_config_json,
      closeConfigJson: row.close_config_json,
      totalPopulationCount: Number(row.total_population_count || 0),
      requiredSampleCount: Number(row.required_sample_count || 0),
      selectedSampleCount: Number(row.selected_sample_count || 0),
      auditedSampleCount: Number(row.audited_sample_count || 0),
      exceptionCount: Number(row.exception_count || 0),
      openExceptionCount: Number(row.open_exception_count || 0),
      finalOpinion: row.final_opinion,
      finalConclusion: row.final_conclusion,
      openedAt: row.opened_at,
      closedAt: row.closed_at,
      closedBy: row.closed_by,
      createdBy: row.created_by,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  private mapEngagementVoucher(
    row: FinancialAuditEngagementVoucherRow,
  ): FinancialAuditEngagementVoucher {
    return {
      id: row.id,
      tenantId: row.tenant_id,
      financeTenantId: row.finance_tenant_id,
      organizationId: row.organization_id,
      engagementId: row.engagement_id,
      sourceEngine: row.source_engine,
      sourceType: row.source_type,
      sourceId: row.source_id,
      voucherNumber: row.voucher_number,
      voucherDate: row.voucher_date,
      partyId: row.party_id,
      accountId: row.account_id,
      amount: Number(row.amount || 0),
      currencyCode: row.currency_code,
      postingRequestId: row.posting_request_id,
      ledgerEntryCount: Number(row.ledger_entry_count || 0),
      voucherVersionId: row.voucher_version_id,
      voucherVersionNumber: row.voucher_version_number,
      riskLevel: row.risk_level,
      riskReason: row.risk_reason,
      reviewStatus: row.review_status,
      selectedBy: row.selected_by,
      selectedAt: row.selected_at,
      reviewedBy: row.reviewed_by,
      reviewedAt: row.reviewed_at,
      auditedBy: row.audited_by,
      auditedAt: row.audited_at,
      latestKnownVoucherVersionId: row.latest_known_voucher_version_id,
      latestKnownVoucherVersionNumber: row.latest_known_voucher_version_number,
      requiresReReview: Number(row.requires_re_review || 0) === 1,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  private mapReview(row: FinancialAuditReviewRow): FinancialAuditReview {
    return {
      id: row.id,
      tenantId: row.tenant_id,
      financeTenantId: row.finance_tenant_id,
      organizationId: row.organization_id,
      engagementId: row.engagement_id,
      engagementVoucherId: row.engagement_voucher_id,
      sourceEngine: row.source_engine,
      sourceType: row.source_type,
      sourceId: row.source_id,
      voucherVersionId: row.voucher_version_id,
      voucherVersionNumber: row.voucher_version_number,
      reviewStatus: row.review_status,
      reviewNotes: row.review_notes,
      tickMarksJson: row.tick_marks_json,
      reviewedBy: row.reviewed_by,
      reviewedAt: row.reviewed_at,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  private mapException(row: FinancialAuditExceptionRow): FinancialAuditException {
    return {
      id: row.id,
      tenantId: row.tenant_id,
      financeTenantId: row.finance_tenant_id,
      organizationId: row.organization_id,
      engagementId: row.engagement_id,
      engagementVoucherId: row.engagement_voucher_id,
      reviewId: row.review_id,
      severity: row.severity,
      status: row.status,
      title: row.title,
      description: row.description,
      requestedCorrection: row.requested_correction,
      managementResponse: row.management_response,
      managementRespondedBy: row.management_responded_by,
      managementRespondedAt: row.management_responded_at,
      auditorConclusion: row.auditor_conclusion,
      closedBy: row.closed_by,
      closedAt: row.closed_at,
      createdBy: row.created_by,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  private mapEvent(row: FinancialAuditEventRow): FinancialAuditEvent {
    return {
      id: row.id,
      tenantId: row.tenant_id,
      financeTenantId: row.finance_tenant_id,
      organizationId: row.organization_id,
      engagementId: row.engagement_id,
      engagementVoucherId: row.engagement_voucher_id,
      exceptionId: row.exception_id,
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