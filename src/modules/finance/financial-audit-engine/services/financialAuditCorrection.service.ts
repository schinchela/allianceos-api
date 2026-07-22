import {
  BaseFinanceRepository,
  type FinanceD1Database,
} from "../../shared/base/BaseFinanceRepository";

function id(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, "")}`;
}

export interface FinancialAuditCorrectionContext {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  userId: string | null;
}

export class FinancialAuditCorrectionService extends BaseFinanceRepository {
  constructor(db: FinanceD1Database) {
    super(db);
  }

  async listErpReviewQueue(params: {
    context: FinancialAuditCorrectionContext;
    financialYearId?: string | null;
  }) {
    const bindings: Array<string | number | null> = [
      params.context.tenantId,
      params.context.financeTenantId,
      params.context.organizationId,
    ];

    let yearClause = "";

    if (params.financialYearId) {
      yearClause = "AND e.financial_year_id = ?";
      bindings.push(params.financialYearId);
    }

    const rows = await this.all<any>(
      `
      SELECT
        ex.id AS exception_id,
        ex.engagement_id,
        ex.engagement_voucher_id,
        ex.severity,
        ex.status AS exception_status,
        ex.title,
        ex.description,
        ex.requested_correction,
        ex.management_response,
        ex.management_responded_at,
        ex.created_at AS exception_created_at,
        e.title AS engagement_title,
        e.audit_type,
        e.financial_year_id,
        v.source_engine,
        v.source_type,
        v.source_id,
        v.voucher_number,
        v.voucher_date,
        v.amount,
        v.currency_code,
        v.posting_request_id,
        v.review_status,
        cs.id AS correction_submission_id,
        cs.corrected_posting_request_id,
        cs.status AS correction_status,
        cs.submitted_at,
        cs.auditor_conclusion
      FROM finance_audit_exceptions ex
      INNER JOIN finance_audit_engagements e
        ON e.id = ex.engagement_id
       AND e.tenant_id = ex.tenant_id
       AND e.finance_tenant_id = ex.finance_tenant_id
       AND e.organization_id = ex.organization_id
      INNER JOIN finance_audit_engagement_vouchers v
        ON v.id = ex.engagement_voucher_id
       AND v.tenant_id = ex.tenant_id
       AND v.finance_tenant_id = ex.finance_tenant_id
       AND v.organization_id = ex.organization_id
      LEFT JOIN finance_audit_correction_submissions cs
        ON cs.exception_id = ex.id
       AND cs.tenant_id = ex.tenant_id
       AND cs.finance_tenant_id = ex.finance_tenant_id
       AND cs.organization_id = ex.organization_id
       AND cs.status = 'PENDING_AUDITOR_REVIEW'
      WHERE ex.tenant_id = ?
        AND ex.finance_tenant_id = ?
        AND ex.organization_id = ?
        ${yearClause}
        AND (
          ex.status IN ('OPEN', 'MANAGEMENT_RESPONDED', 'REJECTED')
          OR v.review_status IN (
            'EXCEPTION_RAISED',
            'CORRECTION_REQUESTED',
            'CORRECTED_PENDING_REVIEW',
            'REJECTED'
          )
        )
      ORDER BY
        CASE ex.severity
          WHEN 'CRITICAL' THEN 1
          WHEN 'MATERIAL' THEN 2
          WHEN 'HIGH' THEN 3
          WHEN 'MEDIUM' THEN 4
          ELSE 5
        END,
        ex.created_at DESC
      `,
      bindings,
    );

    return rows;
  }

  async submitCorrection(params: {
    context: FinancialAuditCorrectionContext;
    exceptionId: string;
    managementResponse: string;
    correctedPostingRequestId: string;
  }) {
    if (!params.managementResponse.trim()) {
      throw new Error("Management response is required.");
    }

    if (!params.correctedPostingRequestId.trim()) {
      throw new Error("Corrected posting request ID is required.");
    }

    const exception = await this.first<any>(
      `
      SELECT
        ex.*,
        v.posting_request_id,
        v.review_status
      FROM finance_audit_exceptions ex
      INNER JOIN finance_audit_engagement_vouchers v
        ON v.id = ex.engagement_voucher_id
       AND v.tenant_id = ex.tenant_id
       AND v.finance_tenant_id = ex.finance_tenant_id
       AND v.organization_id = ex.organization_id
      WHERE ex.tenant_id = ?
        AND ex.finance_tenant_id = ?
        AND ex.organization_id = ?
        AND ex.id = ?
      LIMIT 1
      `,
      [
        params.context.tenantId,
        params.context.financeTenantId,
        params.context.organizationId,
        params.exceptionId,
      ],
    );

    if (!exception) {
      throw new Error("Audit exception was not found.");
    }

    if (["ACCEPTED", "CLOSED"].includes(exception.status)) {
      throw new Error("Closed audit exceptions cannot receive corrections.");
    }

    const correctedPosting = await this.first<any>(
      `
      SELECT
        id,
        status,
        total_debit,
        total_credit,
        difference
      FROM finance_posting_requests
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND id = ?
        AND deleted_at IS NULL
      LIMIT 1
      `,
      [
        params.context.tenantId,
        params.context.financeTenantId,
        params.context.organizationId,
        params.correctedPostingRequestId.trim(),
      ],
    );

    if (!correctedPosting) {
      throw new Error("Corrected Finance posting request was not found.");
    }

    if (correctedPosting.status !== "POSTED") {
      throw new Error("The corrected posting must be posted before submission.");
    }

    if (Number(correctedPosting.difference || 0) !== 0) {
      throw new Error("The corrected posting is not balanced.");
    }

    const now = new Date().toISOString();
    const submissionId = id("facs");

    await this.run(
      `
      INSERT INTO finance_audit_correction_submissions (
        id,
        tenant_id,
        finance_tenant_id,
        organization_id,
        engagement_id,
        engagement_voucher_id,
        exception_id,
        original_posting_request_id,
        corrected_posting_request_id,
        management_response,
        status,
        submitted_by,
        submitted_at,
        reviewed_by,
        reviewed_at,
        auditor_conclusion,
        created_at,
        updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING_AUDITOR_REVIEW', ?, ?, NULL, NULL, NULL, ?, ?)
      `,
      [
        submissionId,
        params.context.tenantId,
        params.context.financeTenantId,
        params.context.organizationId,
        exception.engagement_id,
        exception.engagement_voucher_id,
        exception.id,
        exception.posting_request_id,
        params.correctedPostingRequestId.trim(),
        params.managementResponse.trim(),
        params.context.userId,
        now,
        now,
        now,
      ],
    );

    await this.run(
      `
      UPDATE finance_audit_exceptions
      SET status = 'CORRECTED',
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
        params.managementResponse.trim(),
        params.context.userId,
        now,
        now,
        params.context.tenantId,
        params.context.financeTenantId,
        params.context.organizationId,
        exception.id,
      ],
    );

    await this.run(
      `
      UPDATE finance_audit_engagement_vouchers
      SET review_status = 'CORRECTED_PENDING_REVIEW',
          latest_known_voucher_version_id = ?,
          updated_at = ?
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND id = ?
      `,
      [
        params.correctedPostingRequestId.trim(),
        now,
        params.context.tenantId,
        params.context.financeTenantId,
        params.context.organizationId,
        exception.engagement_voucher_id,
      ],
    );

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
      VALUES (?, ?, ?, ?, ?, ?, ?, 'CORRECTION_REQUESTED', ?, 'CORRECTED_PENDING_REVIEW', ?, ?, ?, ?)
      `,
      [
        id("faevt"),
        params.context.tenantId,
        params.context.financeTenantId,
        params.context.organizationId,
        exception.engagement_id,
        exception.engagement_voucher_id,
        exception.id,
        exception.review_status,
        "Corrected Finance posting submitted for auditor approval.",
        JSON.stringify({
          originalPostingRequestId: exception.posting_request_id,
          correctedPostingRequestId: params.correctedPostingRequestId.trim(),
          correctionSubmissionId: submissionId,
        }),
        params.context.userId,
        now,
      ],
    );

    return this.getCorrectionSubmission({
      context: params.context,
      submissionId,
    });
  }

  async listAuditorCorrectionQueue(params: {
    context: FinancialAuditCorrectionContext;
    financialYearId?: string | null;
  }) {
    const bindings: Array<string | number | null> = [
      params.context.tenantId,
      params.context.financeTenantId,
      params.context.organizationId,
    ];

    let yearClause = "";

    if (params.financialYearId) {
      yearClause = "AND e.financial_year_id = ?";
      bindings.push(params.financialYearId);
    }

    return this.all<any>(
      `
      SELECT
        cs.*,
        ex.severity,
        ex.title AS exception_title,
        ex.description AS exception_description,
        ex.requested_correction,
        e.title AS engagement_title,
        e.audit_type,
        e.financial_year_id,
        v.source_engine,
        v.source_type,
        v.source_id,
        v.voucher_number,
        v.voucher_date,
        v.amount,
        v.currency_code,
        v.review_status
      FROM finance_audit_correction_submissions cs
      INNER JOIN finance_audit_exceptions ex
        ON ex.id = cs.exception_id
      INNER JOIN finance_audit_engagements e
        ON e.id = cs.engagement_id
      INNER JOIN finance_audit_engagement_vouchers v
        ON v.id = cs.engagement_voucher_id
      WHERE cs.tenant_id = ?
        AND cs.finance_tenant_id = ?
        AND cs.organization_id = ?
        ${yearClause}
        AND cs.status = 'PENDING_AUDITOR_REVIEW'
      ORDER BY cs.submitted_at ASC
      `,
      bindings,
    );
  }

  async decideCorrection(params: {
    context: FinancialAuditCorrectionContext;
    submissionId: string;
    decision: "ACCEPT" | "REJECT";
    auditorConclusion: string;
  }) {
    if (!params.auditorConclusion.trim()) {
      throw new Error("Auditor conclusion is required.");
    }

    const submission = await this.getCorrectionSubmission({
      context: params.context,
      submissionId: params.submissionId,
    });

    if (!submission) {
      throw new Error("Correction submission was not found.");
    }

    if (submission.status !== "PENDING_AUDITOR_REVIEW") {
      throw new Error("This correction submission has already been reviewed.");
    }

    const now = new Date().toISOString();
    const accepted = params.decision === "ACCEPT";

    await this.run(
      `
      UPDATE finance_audit_correction_submissions
      SET status = ?,
          reviewed_by = ?,
          reviewed_at = ?,
          auditor_conclusion = ?,
          updated_at = ?
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND id = ?
      `,
      [
        accepted ? "ACCEPTED" : "REJECTED",
        params.context.userId,
        now,
        params.auditorConclusion.trim(),
        now,
        params.context.tenantId,
        params.context.financeTenantId,
        params.context.organizationId,
        params.submissionId,
      ],
    );

    await this.run(
      `
      UPDATE finance_audit_exceptions
      SET status = ?,
          auditor_conclusion = ?,
          closed_by = ?,
          closed_at = ?,
          updated_at = ?
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND id = ?
      `,
      [
        accepted ? "ACCEPTED" : "REJECTED",
        params.auditorConclusion.trim(),
        accepted ? params.context.userId : null,
        accepted ? now : null,
        now,
        params.context.tenantId,
        params.context.financeTenantId,
        params.context.organizationId,
        submission.exception_id,
      ],
    );

    await this.run(
      `
      UPDATE finance_audit_engagement_vouchers
      SET review_status = ?,
          audited_by = ?,
          audited_at = ?,
          updated_at = ?
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND id = ?
      `,
      [
        accepted ? "AUDITED" : "CORRECTION_REQUESTED",
        accepted ? params.context.userId : null,
        accepted ? now : null,
        now,
        params.context.tenantId,
        params.context.financeTenantId,
        params.context.organizationId,
        submission.engagement_voucher_id,
      ],
    );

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
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'CORRECTED_PENDING_REVIEW', ?, ?, ?, ?, ?)
      `,
      [
        id("faevt"),
        params.context.tenantId,
        params.context.financeTenantId,
        params.context.organizationId,
        submission.engagement_id,
        submission.engagement_voucher_id,
        submission.exception_id,
        accepted ? "EXCEPTION_ACCEPTED" : "EXCEPTION_REJECTED",
        accepted ? "AUDITED" : "CORRECTION_REQUESTED",
        accepted
          ? "Corrected Finance posting accepted by auditor."
          : "Corrected Finance posting rejected by auditor.",
        JSON.stringify({
          correctionSubmissionId: submission.id,
          correctedPostingRequestId: submission.corrected_posting_request_id,
          auditorConclusion: params.auditorConclusion.trim(),
        }),
        params.context.userId,
        now,
      ],
    );

    return this.getCorrectionSubmission({
      context: params.context,
      submissionId: params.submissionId,
    });
  }

  async getEngagementDetail(params: {
    context: FinancialAuditCorrectionContext;
    engagementId: string;
  }) {
    const engagement = await this.first<any>(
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
        params.context.tenantId,
        params.context.financeTenantId,
        params.context.organizationId,
        params.engagementId,
      ],
    );

    if (!engagement) {
      throw new Error("Financial audit engagement was not found.");
    }

    const [vouchers, exceptions, events] = await Promise.all([
      this.all<any>(
        `
        SELECT *
        FROM finance_audit_engagement_vouchers
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND engagement_id = ?
        ORDER BY selected_at DESC
        `,
        [
          params.context.tenantId,
          params.context.financeTenantId,
          params.context.organizationId,
          params.engagementId,
        ],
      ),
      this.all<any>(
        `
        SELECT *
        FROM finance_audit_exceptions
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND engagement_id = ?
        ORDER BY created_at DESC
        `,
        [
          params.context.tenantId,
          params.context.financeTenantId,
          params.context.organizationId,
          params.engagementId,
        ],
      ),
      this.all<any>(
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
          params.context.tenantId,
          params.context.financeTenantId,
          params.context.organizationId,
          params.engagementId,
        ],
      ),
    ]);

    return {
      engagement,
      vouchers,
      exceptions,
      events,
    };
  }

  private async getCorrectionSubmission(params: {
    context: FinancialAuditCorrectionContext;
    submissionId: string;
  }) {
    return this.first<any>(
      `
      SELECT *
      FROM finance_audit_correction_submissions
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND id = ?
      LIMIT 1
      `,
      [
        params.context.tenantId,
        params.context.financeTenantId,
        params.context.organizationId,
        params.submissionId,
      ],
    );
  }
}
