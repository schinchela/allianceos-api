import { ApprovalEngineService } from "../../administration/approval-engine/approvalEngine.service";

export type PayrollApprovalStatus = "PENDING" | "APPROVED" | "REJECTED";

export type PayrollApprovalAction =
  | "SUBMITTED"
  | "APPROVED"
  | "REJECTED"
  | "LOCKED"
  | "UNLOCKED";

export type PayrollApprovalSubmitInput = {
  payrollRunId: string;
  approverUserId: string;
  comments?: string | null;
};

export type PayrollApprovalActionInput = {
  payrollRunId: string;
  comments?: string | null;
};

function nowIso(): string {
  return new Date().toISOString();
}

function text(value: unknown): string {
  return String(value ?? "").trim();
}

function nullableText(value: unknown): string | null {
  const valueText = text(value);
  return valueText ? valueText : null;
}

export class PayrollApprovalsService {
  constructor(private readonly db: D1Database) {}

  async list(associationId: string) {
    return await this.db
      .prepare(
        `
        SELECT
          pa.*,
          pr.run_name,
          pr.status AS payroll_run_status,
          pr.total_employees,
          pr.total_gross_salary,
          pr.total_deductions,
          pr.total_net_salary,
          pp.period_name,
          pp.payroll_year,
          pp.payroll_month,
          (
            SELECT aer.id
            FROM approval_engine_requests aer
            WHERE aer.association_id = pa.association_id
              AND aer.module_key = 'HRM'
              AND aer.entity_type = 'PAYROLL_RUN'
              AND aer.entity_id = pa.payroll_run_id
            ORDER BY aer.created_at DESC
            LIMIT 1
          ) AS approval_request_id
        FROM hr_payroll_approvals pa
        JOIN hr_payroll_runs pr
          ON pr.id = pa.payroll_run_id
        JOIN hr_payroll_periods pp
          ON pp.id = pr.payroll_period_id
        WHERE pa.association_id = ?
        ORDER BY pa.created_at DESC
        `
      )
      .bind(associationId)
      .all();
  }

  async getByRunId(associationId: string, payrollRunId: string) {
    const approval = await this.db
      .prepare(
        `
        SELECT
          pa.*,
          pr.run_name,
          pr.status AS payroll_run_status,
          pr.total_employees,
          pr.total_gross_salary,
          pr.total_deductions,
          pr.total_net_salary,
          pr.submitted_at,
          pr.submitted_by,
          pr.approved_at,
          pr.approved_by,
          pr.locked_at,
          pr.locked_by,
          pp.period_name,
          pp.payroll_year,
          pp.payroll_month,
          (
            SELECT aer.id
            FROM approval_engine_requests aer
            WHERE aer.association_id = pa.association_id
              AND aer.module_key = 'HRM'
              AND aer.entity_type = 'PAYROLL_RUN'
              AND aer.entity_id = pa.payroll_run_id
            ORDER BY aer.created_at DESC
            LIMIT 1
          ) AS approval_request_id
        FROM hr_payroll_approvals pa
        JOIN hr_payroll_runs pr
          ON pr.id = pa.payroll_run_id
        JOIN hr_payroll_periods pp
          ON pp.id = pr.payroll_period_id
        WHERE pa.association_id = ?
          AND pa.payroll_run_id = ?
        ORDER BY pa.approval_level ASC
        LIMIT 1
        `
      )
      .bind(associationId, payrollRunId)
      .first<any>();

    const history = await this.getHistory(associationId, payrollRunId);
    const approvalEngineRequest = await this.getApprovalEngineRequest(
      associationId,
      payrollRunId
    );

    let approvalEngineDetails = null;

    if (approvalEngineRequest?.id) {
      const approvalEngine = new ApprovalEngineService(this.db);
      approvalEngineDetails = await approvalEngine.getRequest(
        associationId,
        approvalEngineRequest.id
      );
    }

    return {
      approval,
      history,
      approvalEngineRequest,
      approvalEngineDetails,
    };
  }

  async submit(
    associationId: string,
    input: PayrollApprovalSubmitInput,
    actorId: string | null
  ) {
    if (!text(input.payrollRunId)) {
      throw new Error("Payroll run is required.");
    }

    if (!text(input.approverUserId)) {
      throw new Error("Approver user is required.");
    }

    const payrollRun = await this.getPayrollRun(associationId, input.payrollRunId);

    if (!payrollRun) {
      throw new Error("Payroll run not found.");
    }

    const existing = await this.db
      .prepare(
        `
        SELECT id
        FROM hr_payroll_approvals
        WHERE association_id = ?
          AND payroll_run_id = ?
          AND status = 'PENDING'
        LIMIT 1
        `
      )
      .bind(associationId, input.payrollRunId)
      .first<any>();

    if (existing) {
      throw new Error("Payroll run already has a pending approval.");
    }

    const id = `pay_appr_${crypto.randomUUID()}`;
    const timestamp = nowIso();

    await this.db
      .prepare(
        `
        INSERT INTO hr_payroll_approvals (
          id,
          association_id,
          payroll_run_id,
          approval_level,
          approver_user_id,
          status,
          comments,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `
      )
      .bind(
        id,
        associationId,
        input.payrollRunId,
        1,
        input.approverUserId,
        "PENDING",
        nullableText(input.comments),
        timestamp,
        timestamp
      )
      .run();

    await this.db
      .prepare(
        `
        UPDATE hr_payroll_runs
        SET
          status = 'APPROVAL_PENDING',
          submitted_at = ?,
          submitted_by = ?,
          updated_at = ?
        WHERE association_id = ?
          AND id = ?
        `
      )
      .bind(
        timestamp,
        actorId || input.approverUserId,
        timestamp,
        associationId,
        input.payrollRunId
      )
      .run();

    await this.writeHistory(
      associationId,
      input.payrollRunId,
      "SUBMITTED",
      actorId || input.approverUserId,
      input.comments
    );

    await this.createPayrollApprovalEngineRequest(associationId, {
      payrollRunId: input.payrollRunId,
      requestedBy: actorId || input.approverUserId,
      comments: input.comments || null,
    });

    return await this.getByRunId(associationId, input.payrollRunId);
  }

  async approve(
    associationId: string,
    input: PayrollApprovalActionInput,
    actorId: string | null
  ) {
    const approval = await this.getPendingApproval(associationId, input.payrollRunId);

    if (!approval) {
      throw new Error("Pending payroll approval not found.");
    }

    const timestamp = nowIso();

    await this.db
      .prepare(
        `
        UPDATE hr_payroll_approvals
        SET
          status = 'APPROVED',
          comments = ?,
          action_at = ?,
          updated_at = ?
        WHERE association_id = ?
          AND id = ?
        `
      )
      .bind(
        nullableText(input.comments),
        timestamp,
        timestamp,
        associationId,
        approval.id
      )
      .run();

    await this.db
      .prepare(
        `
        UPDATE hr_payroll_runs
        SET
          status = 'APPROVED',
          approved_at = ?,
          approved_by = ?,
          updated_at = ?
        WHERE association_id = ?
          AND id = ?
        `
      )
      .bind(
        timestamp,
        actorId || approval.approver_user_id,
        timestamp,
        associationId,
        input.payrollRunId
      )
      .run();

    await this.writeHistory(
      associationId,
      input.payrollRunId,
      "APPROVED",
      actorId || approval.approver_user_id,
      input.comments
    );

    await this.approveApprovalEngineRequest(
      associationId,
      input.payrollRunId,
      actorId || approval.approver_user_id,
      input.comments
    );

    return await this.getByRunId(associationId, input.payrollRunId);
  }

  async reject(
    associationId: string,
    input: PayrollApprovalActionInput,
    actorId: string | null
  ) {
    const approval = await this.getPendingApproval(associationId, input.payrollRunId);

    if (!approval) {
      throw new Error("Pending payroll approval not found.");
    }

    const timestamp = nowIso();

    await this.db
      .prepare(
        `
        UPDATE hr_payroll_approvals
        SET
          status = 'REJECTED',
          comments = ?,
          action_at = ?,
          updated_at = ?
        WHERE association_id = ?
          AND id = ?
        `
      )
      .bind(
        nullableText(input.comments),
        timestamp,
        timestamp,
        associationId,
        approval.id
      )
      .run();

    await this.db
      .prepare(
        `
        UPDATE hr_payroll_runs
        SET
          status = 'REJECTED',
          updated_at = ?
        WHERE association_id = ?
          AND id = ?
        `
      )
      .bind(timestamp, associationId, input.payrollRunId)
      .run();

    await this.writeHistory(
      associationId,
      input.payrollRunId,
      "REJECTED",
      actorId || approval.approver_user_id,
      input.comments
    );

    await this.rejectApprovalEngineRequest(
      associationId,
      input.payrollRunId,
      actorId || approval.approver_user_id,
      input.comments
    );

    return await this.getByRunId(associationId, input.payrollRunId);
  }

  async lock(
    associationId: string,
    input: PayrollApprovalActionInput,
    actorId: string | null
  ) {
    const payrollRun = await this.getPayrollRun(associationId, input.payrollRunId);

    if (!payrollRun) {
      throw new Error("Payroll run not found.");
    }

    if (payrollRun.status !== "APPROVED") {
      throw new Error("Only approved payroll runs can be locked.");
    }

    const timestamp = nowIso();

    await this.db
      .prepare(
        `
        UPDATE hr_payroll_runs
        SET
          status = 'LOCKED',
          locked_at = ?,
          locked_by = ?,
          updated_at = ?
        WHERE association_id = ?
          AND id = ?
        `
      )
      .bind(
        timestamp,
        actorId || null,
        timestamp,
        associationId,
        input.payrollRunId
      )
      .run();

    await this.writeHistory(
      associationId,
      input.payrollRunId,
      "LOCKED",
      actorId,
      input.comments
    );

    await this.logAudit(associationId, {
      module_key: "HRM",
      entity_type: "PAYROLL_RUN",
      entity_id: input.payrollRunId,
      action: "LOCKED",
      action_label: "Payroll run locked",
      actor_id: actorId || null,
      after_json: JSON.stringify({ status: "LOCKED" }),
      remarks: input.comments || null,
    });

    return await this.getByRunId(associationId, input.payrollRunId);
  }

  async unlock(
    associationId: string,
    input: PayrollApprovalActionInput,
    actorId: string | null
  ) {
    const payrollRun = await this.getPayrollRun(associationId, input.payrollRunId);

    if (!payrollRun) {
      throw new Error("Payroll run not found.");
    }

    if (payrollRun.status !== "LOCKED") {
      throw new Error("Only locked payroll runs can be unlocked.");
    }

    const timestamp = nowIso();

    await this.db
      .prepare(
        `
        UPDATE hr_payroll_runs
        SET
          status = 'APPROVED',
          locked_at = NULL,
          locked_by = NULL,
          updated_at = ?
        WHERE association_id = ?
          AND id = ?
        `
      )
      .bind(timestamp, associationId, input.payrollRunId)
      .run();

    await this.writeHistory(
      associationId,
      input.payrollRunId,
      "UNLOCKED",
      actorId,
      input.comments
    );

    await this.logAudit(associationId, {
      module_key: "HRM",
      entity_type: "PAYROLL_RUN",
      entity_id: input.payrollRunId,
      action: "UNLOCKED",
      action_label: "Payroll run unlocked",
      actor_id: actorId || null,
      after_json: JSON.stringify({ status: "APPROVED" }),
      remarks: input.comments || null,
    });

    return await this.getByRunId(associationId, input.payrollRunId);
  }

  private async createPayrollApprovalEngineRequest(
    associationId: string,
    input: {
      payrollRunId: string;
      requestedBy?: string | null;
      comments?: string | null;
    }
  ) {
    const existing = await this.getApprovalEngineRequest(
      associationId,
      input.payrollRunId
    );

    if (existing) return existing;

    const run = await this.getPayrollRunWithPeriod(associationId, input.payrollRunId);

    if (!run) {
      throw new Error("Payroll run not found.");
    }

    const approvalEngine = new ApprovalEngineService(this.db);

    try {
      return await approvalEngine.createRequestFromPolicy(associationId, {
        module_key: "HRM",
        entity_type: "PAYROLL_RUN",
        entity_id: input.payrollRunId,
        title: `Payroll Approval: ${run.run_name}`,
        description: `${run.period_name || "Payroll Period"} · ${
          run.total_employees || 0
        } employees · Net Salary ${run.total_net_salary || 0}`,
        requested_by: input.requestedBy || null,
        priority: "HIGH",
        source_payload_json: JSON.stringify({
          payroll_run_id: input.payrollRunId,
          run_name: run.run_name,
          payroll_period_id: run.payroll_period_id,
          period_name: run.period_name || null,
          payroll_year: run.payroll_year || null,
          payroll_month: run.payroll_month || null,
          total_employees: run.total_employees || 0,
          total_gross_salary: run.total_gross_salary || 0,
          total_deductions: run.total_deductions || 0,
          total_net_salary: run.total_net_salary || 0,
          comments: input.comments || null,
        }),
      });
    } catch (error: any) {
      console.warn("Payroll Approval Engine request not created:", error?.message);
      return null;
    }
  }

  private async approveApprovalEngineRequest(
    associationId: string,
    payrollRunId: string,
    actorId?: string | null,
    comments?: string | null
  ) {
    const request = await this.getApprovalEngineRequest(associationId, payrollRunId);

    if (!request?.id) return;

    const approvalEngine = new ApprovalEngineService(this.db);

    try {
      await approvalEngine.approveStep(associationId, request.id, {
        actor_id: actorId || "payroll",
        remarks: comments || "Approved from Payroll Approval workflow.",
      });
    } catch (error: any) {
      console.warn("Payroll Approval Engine approve failed:", error?.message);
    }
  }

  private async rejectApprovalEngineRequest(
    associationId: string,
    payrollRunId: string,
    actorId?: string | null,
    comments?: string | null
  ) {
    const request = await this.getApprovalEngineRequest(associationId, payrollRunId);

    if (!request?.id) return;

    const approvalEngine = new ApprovalEngineService(this.db);

    try {
      await approvalEngine.rejectStep(associationId, request.id, {
        actor_id: actorId || "payroll",
        remarks: comments || "Rejected from Payroll Approval workflow.",
      });
    } catch (error: any) {
      console.warn("Payroll Approval Engine reject failed:", error?.message);
    }
  }

  private async getPayrollRun(associationId: string, payrollRunId: string) {
    return await this.db
      .prepare(
        `
        SELECT *
        FROM hr_payroll_runs
        WHERE association_id = ?
          AND id = ?
        LIMIT 1
        `
      )
      .bind(associationId, payrollRunId)
      .first<any>();
  }

  private async getPayrollRunWithPeriod(
    associationId: string,
    payrollRunId: string
  ) {
    return await this.db
      .prepare(
        `
        SELECT
          pr.*,
          pp.period_name,
          pp.payroll_year,
          pp.payroll_month
        FROM hr_payroll_runs pr
        LEFT JOIN hr_payroll_periods pp
          ON pp.id = pr.payroll_period_id
        WHERE pr.association_id = ?
          AND pr.id = ?
        LIMIT 1
        `
      )
      .bind(associationId, payrollRunId)
      .first<any>();
  }

  private async getPendingApproval(associationId: string, payrollRunId: string) {
    return await this.db
      .prepare(
        `
        SELECT *
        FROM hr_payroll_approvals
        WHERE association_id = ?
          AND payroll_run_id = ?
          AND status = 'PENDING'
        ORDER BY approval_level ASC
        LIMIT 1
        `
      )
      .bind(associationId, payrollRunId)
      .first<any>();
  }

  private async getApprovalEngineRequest(
    associationId: string,
    payrollRunId: string
  ) {
    return await this.db
      .prepare(
        `
        SELECT *
        FROM approval_engine_requests
        WHERE association_id = ?
          AND module_key = 'HRM'
          AND entity_type = 'PAYROLL_RUN'
          AND entity_id = ?
        ORDER BY created_at DESC
        LIMIT 1
        `
      )
      .bind(associationId, payrollRunId)
      .first<any>();
  }

  private async getHistory(associationId: string, payrollRunId: string) {
    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM hr_payroll_approval_history
        WHERE association_id = ?
          AND payroll_run_id = ?
        ORDER BY created_at DESC
        `
      )
      .bind(associationId, payrollRunId)
      .all();

    return result.results || [];
  }

  private async writeHistory(
    associationId: string,
    payrollRunId: string,
    action: PayrollApprovalAction,
    performedBy?: string | null,
    comments?: string | null
  ) {
    await this.db
      .prepare(
        `
        INSERT INTO hr_payroll_approval_history (
          id,
          association_id,
          payroll_run_id,
          action,
          performed_by,
          comments,
          created_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?)
        `
      )
      .bind(
        `pay_appr_hist_${crypto.randomUUID()}`,
        associationId,
        payrollRunId,
        action,
        performedBy || null,
        nullableText(comments),
        nowIso()
      )
      .run();
  }

  private async logAudit(
    associationId: string,
    input: {
      module_key: string;
      entity_type: string;
      entity_id?: string | null;
      action: string;
      action_label?: string | null;
      actor_id?: string | null;
      before_json?: string | null;
      after_json?: string | null;
      metadata_json?: string | null;
      remarks?: string | null;
    }
  ) {
    await this.db
      .prepare(
        `
        INSERT INTO administration_audit_log (
          id,
          association_id,
          module_key,
          entity_type,
          entity_id,
          action,
          action_label,
          actor_id,
          before_json,
          after_json,
          metadata_json,
          remarks,
          created_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
        `
      )
      .bind(
        crypto.randomUUID(),
        associationId,
        input.module_key,
        input.entity_type,
        input.entity_id || null,
        input.action,
        input.action_label || null,
        input.actor_id || null,
        input.before_json || null,
        input.after_json || null,
        input.metadata_json || null,
        input.remarks || null
      )
      .run();
  }
}