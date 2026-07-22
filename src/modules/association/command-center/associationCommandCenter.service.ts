export class AssociationCommandCenterService {
  constructor(private db: D1Database) {}

  async getSummary(associationId: string) {
    const [
      membership,
      applications,
      renewals,
      memberDocuments,
      employees,
      leaveRequests,
      attendance,
      employeeDocuments,
      exits,
      approvals,
      escalations,
    ] = await Promise.all([
      this.count("members", associationId),
      this.count("membership_applications", associationId),
      this.safeScalar(
        `
        SELECT COUNT(*) AS count
        FROM member_renewals
        WHERE association_id = ?
        AND status IN ('DUE', 'OVERDUE', 'PENDING')
        `,
        associationId
      ),
      this.safeScalar(
        `
        SELECT COUNT(*) AS count
        FROM member_documents
        WHERE association_id = ?
        AND (
          status = 'EXPIRED'
          OR date(expiry_date) <= date('now', '+30 days')
        )
        `,
        associationId
      ),
      this.safeScalar(
        `
        SELECT COUNT(*) AS count
        FROM hr_employees
        WHERE association_id = ?
        AND status = 'ACTIVE'
        `,
        associationId
      ),
      this.safeScalar(
        `
        SELECT COUNT(*) AS count
        FROM hr_leave_requests
        WHERE association_id = ?
        AND status = 'PENDING'
        `,
        associationId
      ),
      this.safeScalar(
        `
        SELECT COUNT(*) AS count
        FROM hr_attendance_records
        WHERE association_id = ?
        AND attendance_date = date('now')
        `,
        associationId
      ),
      this.safeScalar(
        `
        SELECT COUNT(*) AS count
        FROM hr_employee_documents
        WHERE association_id = ?
        AND (
          status = 'EXPIRED'
          OR date(expiry_date) <= date('now', '+30 days')
        )
        `,
        associationId
      ),
      this.safeScalar(
        `
        SELECT COUNT(*) AS count
        FROM hr_employee_exits
        WHERE association_id = ?
        AND status != 'COMPLETED'
        `,
        associationId
      ),
      this.safeScalar(
        `
        SELECT COUNT(*) AS count
        FROM approval_engine_requests
        WHERE association_id = ?
        AND status = 'PENDING'
        `,
        associationId
      ),
      this.safeScalar(
        `
        SELECT COUNT(*) AS count
        FROM approvals_escalation_instances
        WHERE association_id = ?
        AND status IN ('ACTIVE', 'BREACHED')
        `,
        associationId
      ),
    ]);

    const totalAlerts =
      Number(renewals || 0) +
      Number(memberDocuments || 0) +
      Number(leaveRequests || 0) +
      Number(employeeDocuments || 0) +
      Number(exits || 0) +
      Number(approvals || 0) +
      Number(escalations || 0);

    return {
      headline: {
        members: membership,
        applications,
        employees,
        approvals,
        alerts: totalAlerts,
      },

      membership: {
        totalMembers: membership,
        newApplications: applications,
        renewalsDue: renewals,
        documentRisks: memberDocuments,
      },

      hrm: {
        activeEmployees: employees,
        pendingLeave: leaveRequests,
        todayAttendance: attendance,
        documentRisks: employeeDocuments,
        openExits: exits,
      },

      administration: {
        pendingApprovals: approvals,
        activeEscalations: escalations,
      },

      finance: {
        pendingPayments: 0,
        outstandingReceivables: 0,
        status: "Planned",
      },

      moduleHealth: [
        {
          module: "Membership",
          status: memberDocuments > 0 || renewals > 0 ? "Attention" : "Healthy",
          riskCount: Number(memberDocuments || 0) + Number(renewals || 0),
        },
        {
          module: "HRM",
          status:
            employeeDocuments > 0 || leaveRequests > 0 || exits > 0
              ? "Attention"
              : "Healthy",
          riskCount:
            Number(employeeDocuments || 0) +
            Number(leaveRequests || 0) +
            Number(exits || 0),
        },
        {
          module: "Administration",
          status: approvals > 0 || escalations > 0 ? "Attention" : "Healthy",
          riskCount: Number(approvals || 0) + Number(escalations || 0),
        },
        {
          module: "Finance",
          status: "Planned",
          riskCount: 0,
        },
      ],

      actionRequired: [
        {
          label: "Membership renewals due",
          value: renewals,
          module: "Membership",
          path: "/association/renewal-center",
        },
        {
          label: "Member document risks",
          value: memberDocuments,
          module: "Membership",
          path: "/association/document-compliance",
        },
        {
          label: "Pending leave approvals",
          value: leaveRequests,
          module: "HRM",
          path: "/association/hrm/leave-requests",
        },
        {
          label: "Employee document risks",
          value: employeeDocuments,
          module: "HRM",
          path: "/association/hrm/employee-documents",
        },
        {
          label: "Open employee exits",
          value: exits,
          module: "HRM",
          path: "/association/hrm/employee-exits",
        },
        {
          label: "Pending approvals",
          value: approvals,
          module: "Administration",
          path: "/association/administration",
        },
        {
          label: "Active escalations",
          value: escalations,
          module: "Administration",
          path: "/association/administration/escalation",
        },
      ].filter((item) => Number(item.value || 0) > 0),
    };
  }

  private async count(tableName: string, associationId: string) {
    return this.safeScalar(
      `
      SELECT COUNT(*) AS count
      FROM ${tableName}
      WHERE association_id = ?
      `,
      associationId
    );
  }

  private async safeScalar(sql: string, associationId: string) {
    try {
      const row = await this.db.prepare(sql).bind(associationId).first<any>();
      return Number(row?.count || 0);
    } catch {
      return 0;
    }
  }
}