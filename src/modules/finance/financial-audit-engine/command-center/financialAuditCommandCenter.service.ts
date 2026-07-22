import type {
  FinancialAuditCommandCenterAlert,
  FinancialAuditCommandCenterBuildParams,
  FinancialAuditCommandCenterCard,
  FinancialAuditCommandCenterDataset,
  FinancialAuditCommandCenterLink,
  FinancialAuditCommandCenterSummary,
} from "./financialAuditCommandCenter.types";
import { FinancialAuditCommandCenterRepository } from "./financialAuditCommandCenter.repository";
import type { FinanceD1Database } from "../../shared/base/BaseFinanceRepository";

export class FinancialAuditCommandCenterService {
  private readonly repository: FinancialAuditCommandCenterRepository;

  constructor(db: FinanceD1Database) {
    this.repository = new FinancialAuditCommandCenterRepository(db);
  }

  async getCommandCenter(
    params: Omit<FinancialAuditCommandCenterBuildParams, "generatedAt">,
  ): Promise<FinancialAuditCommandCenterDataset> {
    const generatedAt = new Date().toISOString();

    const filters = {
      organizationId: params.organizationId,
      financialYearId: params.filters.financialYearId ?? null,
    };

    const [summary, recentEngagements] = await Promise.all([
      this.repository.getSummary({
        tenantId: params.tenantId,
        financeTenantId: params.financeTenantId,
        filters,
      }),
      this.repository.getRecentEngagements({
        tenantId: params.tenantId,
        financeTenantId: params.financeTenantId,
        filters,
        limit: 10,
      }),
    ]);

    return {
      reportInfo: {
        reportCode: "FINANCIAL_AUDIT_COMMAND_CENTER",
        title: "Financial Audit Command Center",
        generatedAt,
        tenantId: params.tenantId,
        financeTenantId: params.financeTenantId,
        organizationId: params.organizationId,
        financialYearId: filters.financialYearId,
      },
      summary,
      cards: this.buildCards(summary),
      alerts: this.buildAlerts(summary),
      links: this.buildLinks(),
      recentEngagements,
    };
  }

  private buildCards(
    summary: FinancialAuditCommandCenterSummary,
  ): FinancialAuditCommandCenterCard[] {
    return [
      {
        code: "TOTAL_ENGAGEMENTS",
        label: "Total Engagements",
        value: summary.totalEngagements,
        valueType: "COUNT",
        status: "INFO",
      },
      {
        code: "OPEN_ENGAGEMENTS",
        label: "Open Engagements",
        value: summary.openEngagements + summary.inProgressEngagements,
        valueType: "COUNT",
        status:
          summary.openEngagements + summary.inProgressEngagements > 0
            ? "INFO"
            : "HEALTHY",
      },
      {
        code: "READY_TO_CLOSE",
        label: "Ready To Close",
        value: summary.readyToCloseEngagements,
        valueType: "COUNT",
        status: summary.readyToCloseEngagements > 0 ? "WARNING" : "HEALTHY",
      },
      {
        code: "AUDIT_COMPLETION",
        label: "Audit Completion",
        value: summary.auditCompletionPercentage,
        valueType: "PERCENTAGE",
        status:
          summary.auditCompletionPercentage >= 100
            ? "HEALTHY"
            : summary.auditCompletionPercentage >= 50
              ? "INFO"
              : "WARNING",
      },
      {
        code: "OPEN_EXCEPTIONS",
        label: "Open Exceptions",
        value: summary.openExceptionCount,
        valueType: "COUNT",
        status:
          summary.openExceptionCount > 0
            ? "CRITICAL"
            : "HEALTHY",
      },
      {
        code: "PENDING_REVIEWS",
        label: "Pending Reviews",
        value: summary.pendingReviewCount,
        valueType: "COUNT",
        status:
          summary.pendingReviewCount > 0
            ? "WARNING"
            : "HEALTHY",
      },
      {
        code: "MANAGEMENT_RESPONSES",
        label: "Management Responses",
        value: summary.managementRespondedCount,
        valueType: "COUNT",
        status:
          summary.managementRespondedCount > 0
            ? "WARNING"
            : "HEALTHY",
      },
      {
        code: "CORRECTION_PENDING_REVIEW",
        label: "Corrections Pending Review",
        value: summary.correctionPendingReviewCount,
        valueType: "COUNT",
        status:
          summary.correctionPendingReviewCount > 0
            ? "WARNING"
            : "HEALTHY",
      },
    ];
  }

  private buildAlerts(
    summary: FinancialAuditCommandCenterSummary,
  ): FinancialAuditCommandCenterAlert[] {
    const alerts: FinancialAuditCommandCenterAlert[] = [];

    if (summary.openExceptionCount > 0) {
      alerts.push({
        code: "OPEN_AUDIT_EXCEPTIONS",
        severity: "CRITICAL",
        title: "Open audit exceptions",
        message: `${summary.openExceptionCount} audit exception(s) are still open.`,
        metadata: {
          openExceptionCount: summary.openExceptionCount,
        },
      });
    }

    if (summary.managementRespondedCount > 0) {
      alerts.push({
        code: "MANAGEMENT_RESPONSE_PENDING_REVIEW",
        severity: "WARNING",
        title: "Management responses pending auditor review",
        message: `${summary.managementRespondedCount} management response(s) need auditor review.`,
        metadata: {
          managementRespondedCount: summary.managementRespondedCount,
        },
      });
    }

    if (summary.correctionPendingReviewCount > 0) {
      alerts.push({
        code: "CORRECTION_PENDING_REVIEW",
        severity: "WARNING",
        title: "Corrected vouchers pending re-review",
        message: `${summary.correctionPendingReviewCount} corrected voucher(s) are pending auditor re-review.`,
        metadata: {
          correctionPendingReviewCount: summary.correctionPendingReviewCount,
        },
      });
    }

    if (summary.readyToCloseEngagements > 0) {
      alerts.push({
        code: "ENGAGEMENTS_READY_TO_CLOSE",
        severity: "INFO",
        title: "Audit engagements ready to close",
        message: `${summary.readyToCloseEngagements} audit engagement(s) are ready for final closure.`,
        metadata: {
          readyToCloseEngagements: summary.readyToCloseEngagements,
        },
      });
    }

    if (
      summary.requiredSampleCount > 0 &&
      summary.auditedSampleCount < summary.requiredSampleCount
    ) {
      alerts.push({
        code: "SAMPLE_COMPLETION_PENDING",
        severity: "WARNING",
        title: "Sample audit completion pending",
        message: `${summary.auditedSampleCount} of ${summary.requiredSampleCount} required sampled voucher(s) have been audited.`,
        metadata: {
          requiredSampleCount: summary.requiredSampleCount,
          auditedSampleCount: summary.auditedSampleCount,
          pendingReviewCount: summary.pendingReviewCount,
        },
      });
    }

    if (alerts.length === 0) {
      alerts.push({
        code: "AUDIT_HEALTHY",
        severity: "INFO",
        title: "Audit workspace is healthy",
        message:
          "No open audit exceptions, pending management responses, or overdue sample reviews were detected.",
      });
    }

    return alerts;
  }

  private buildLinks(): FinancialAuditCommandCenterLink[] {
    return [
      {
        code: "AUDIT_ENGAGEMENTS",
        label: "Audit Engagements",
        route: "/finance/financial-audit/engagements",
      },
      {
        code: "AUDIT_EXCEPTIONS",
        label: "Audit Exceptions",
        route: "/finance/financial-audit/exceptions",
      },
      {
        code: "AUDIT_REPORTS",
        label: "Audit Reports",
        route: "/finance/financial-audit/reports",
      },
      {
        code: "FINANCE_COMMAND_CENTER",
        label: "Finance Command Center",
        route: "/finance/command-center",
      },
    ];
  }
}