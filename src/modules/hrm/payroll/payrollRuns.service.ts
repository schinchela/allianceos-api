export type PayrollRunStatus =
  | "DRAFT"
  | "GENERATING"
  | "GENERATED"
  | "APPROVAL_PENDING"
  | "APPROVED"
  | "LOCKED"
  | "PAID";

export type PayrollRunInput = {
  payrollPeriodId: string;
  runName: string;
  status?: PayrollRunStatus;
  remarks?: string | null;
};

function nowIso(): string {
  return new Date().toISOString();
}

function text(value: unknown): string {
  return String(value ?? "").trim();
}

function nullableText(value: unknown): string | null {
  const v = text(value);
  return v ? v : null;
}

function numberOrZero(value: unknown): number {
  const n = Number(value ?? 0);
  return Number.isFinite(n) ? n : 0;
}

type PayrollPeriod = {
  id: string;
  start_date: string;
  end_date: string;
  period_name: string;
};

type SalaryAssignment = {
  id: string;
  employee_id: string;
  salary_structure_id: string;
  monthly_ctc: number;
  annual_ctc: number;
};

type StructureComponent = {
  salary_component_id: string;
  component_code: string;
  component_name: string;
  component_type: string;
  calculation_type: string;
  amount: number;
  percentage: number;
  formula_expression: string | null;
};

export class PayrollRunsService {
  constructor(private readonly db: D1Database) {}

  async list(associationId: string) {
    return await this.db
      .prepare(
        `
        SELECT
          pr.*,
          pp.period_name,
          pp.payroll_year,
          pp.payroll_month
        FROM hr_payroll_runs pr
        JOIN hr_payroll_periods pp
          ON pp.id = pr.payroll_period_id
        WHERE pr.association_id = ?
        ORDER BY pr.created_at DESC
        `
      )
      .bind(associationId)
      .all();
  }

  async getById(associationId: string, id: string) {
    const run = await this.db
      .prepare(
        `
        SELECT
          pr.*,
          pp.period_name,
          pp.payroll_year,
          pp.payroll_month,
          pp.start_date,
          pp.end_date
        FROM hr_payroll_runs pr
        JOIN hr_payroll_periods pp
          ON pp.id = pr.payroll_period_id
        WHERE pr.association_id = ?
          AND pr.id = ?
        LIMIT 1
        `
      )
      .bind(associationId, id)
      .first<any>();

    if (!run) return null;

    const details = await this.db
      .prepare(
        `
        SELECT
          prd.*,
          e.employee_number,
          e.display_name AS employee_name
        FROM hr_payroll_run_details prd
        JOIN hr_employees e
          ON e.id = prd.employee_id
        WHERE prd.association_id = ?
          AND prd.payroll_run_id = ?
        ORDER BY e.display_name ASC
        `
      )
      .bind(associationId, id)
      .all();

    return {
      ...run,
      details: details.results || [],
    };
  }

  async create(associationId: string, input: PayrollRunInput) {
    if (!text(input.payrollPeriodId)) {
      throw new Error("Payroll period is required.");
    }

    if (!text(input.runName)) {
      throw new Error("Run name is required.");
    }

    const period = await this.getPeriod(associationId, input.payrollPeriodId);

    if (!period) {
      throw new Error("Payroll period not found.");
    }

    const id = `pay_run_${crypto.randomUUID()}`;
    const timestamp = nowIso();

    await this.db
      .prepare(
        `
        INSERT INTO hr_payroll_runs (
          id,
          association_id,
          payroll_period_id,
          run_name,
          status,
          remarks,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `
      )
      .bind(
        id,
        associationId,
        input.payrollPeriodId,
        text(input.runName),
        input.status || "DRAFT",
        nullableText(input.remarks),
        timestamp,
        timestamp
      )
      .run();

    return await this.getById(associationId, id);
  }

  async changeStatus(associationId: string, id: string, status: PayrollRunStatus) {
    const existing = await this.getById(associationId, id);

    if (!existing) {
      throw new Error("Payroll run not found.");
    }

    await this.db
      .prepare(
        `
        UPDATE hr_payroll_runs
        SET status = ?, updated_at = ?
        WHERE association_id = ?
          AND id = ?
        `
      )
      .bind(status, nowIso(), associationId, id)
      .run();

    return await this.getById(associationId, id);
  }

  async delete(associationId: string, id: string) {
    const existing = await this.getById(associationId, id);

    if (!existing) {
      throw new Error("Payroll run not found.");
    }

    await this.db
      .prepare(
        `
        DELETE FROM hr_payroll_run_components
        WHERE association_id = ?
          AND payroll_run_detail_id IN (
            SELECT id FROM hr_payroll_run_details
            WHERE association_id = ?
              AND payroll_run_id = ?
          )
        `
      )
      .bind(associationId, associationId, id)
      .run();

    await this.db
      .prepare(
        `
        DELETE FROM hr_payroll_run_details
        WHERE association_id = ?
          AND payroll_run_id = ?
        `
      )
      .bind(associationId, id)
      .run();

    await this.db
      .prepare(
        `
        DELETE FROM hr_payroll_runs
        WHERE association_id = ?
          AND id = ?
        `
      )
      .bind(associationId, id)
      .run();

    return { success: true };
  }

  async generate(associationId: string, runId: string) {
    const run = await this.getById(associationId, runId);

    if (!run) {
      throw new Error("Payroll run not found.");
    }

    const period = await this.getPeriod(associationId, run.payroll_period_id);

    if (!period) {
      throw new Error("Payroll period not found.");
    }

    await this.db
      .prepare(
        `
        UPDATE hr_payroll_runs
        SET status = 'GENERATING', updated_at = ?
        WHERE association_id = ?
          AND id = ?
        `
      )
      .bind(nowIso(), associationId, runId)
      .run();

    await this.clearRunData(associationId, runId);

    const assignments = await this.getActiveAssignments(associationId, period);

    let totalEmployees = 0;
    let totalGrossSalary = 0;
    let totalEarnings = 0;
    let totalDeductions = 0;
    let totalNetSalary = 0;

    for (const assignment of assignments) {
      const components = await this.getStructureComponents(
        associationId,
        assignment.salary_structure_id
      );

      const attendanceSummary = await this.getAttendanceSummary(
        associationId,
        assignment.employee_id,
        period.start_date,
        period.end_date
      );

      const detailId = `pay_detail_${crypto.randomUUID()}`;
      const timestamp = nowIso();

      let employeeEarnings = 0;
      let employeeDeductions = 0;

      const calculatedComponents = components.map((component) => {
        const amount = this.calculateComponentAmount(component, assignment.monthly_ctc);

        if (
          component.component_type === "EARNING" ||
          component.component_type === "REIMBURSEMENT" ||
          component.component_type === "EMPLOYER_CONTRIBUTION"
        ) {
          employeeEarnings += amount;
        }

        if (component.component_type === "DEDUCTION") {
          employeeDeductions += amount;
        }

        return {
          ...component,
          amount,
        };
      });

      const grossSalary = employeeEarnings;
      const netSalary = employeeEarnings - employeeDeductions;

      await this.db
        .prepare(
          `
          INSERT INTO hr_payroll_run_details (
            id,
            association_id,
            payroll_run_id,
            payroll_period_id,
            employee_id,
            salary_assignment_id,
            salary_structure_id,
            working_days,
            present_days,
            leave_days,
            absent_days,
            gross_salary,
            total_earnings,
            total_deductions,
            net_salary,
            payroll_status,
            generated_at,
            remarks,
            created_at,
            updated_at
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `
        )
        .bind(
          detailId,
          associationId,
          runId,
          period.id,
          assignment.employee_id,
          assignment.id,
          assignment.salary_structure_id,
          attendanceSummary.workingDays,
          attendanceSummary.presentDays,
          attendanceSummary.leaveDays,
          attendanceSummary.absentDays,
          grossSalary,
          employeeEarnings,
          employeeDeductions,
          netSalary,
          "GENERATED",
          timestamp,
          "Generated from salary assignment and attendance summary.",
          timestamp,
          timestamp
        )
        .run();

      for (const component of calculatedComponents) {
        await this.db
          .prepare(
            `
            INSERT INTO hr_payroll_run_components (
              id,
              association_id,
              payroll_run_detail_id,
              salary_component_id,
              component_code,
              component_name,
              component_type,
              amount,
              calculation_type,
              created_at,
              updated_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `
          )
          .bind(
            `pay_comp_${crypto.randomUUID()}`,
            associationId,
            detailId,
            component.salary_component_id,
            component.component_code,
            component.component_name,
            component.component_type,
            component.amount,
            component.calculation_type,
            timestamp,
            timestamp
          )
          .run();
      }

      totalEmployees += 1;
      totalGrossSalary += grossSalary;
      totalEarnings += employeeEarnings;
      totalDeductions += employeeDeductions;
      totalNetSalary += netSalary;
    }

    await this.db
      .prepare(
        `
        UPDATE hr_payroll_runs
        SET
          status = 'GENERATED',
          total_employees = ?,
          total_gross_salary = ?,
          total_earnings = ?,
          total_deductions = ?,
          total_net_salary = ?,
          generated_at = ?,
          updated_at = ?
        WHERE association_id = ?
          AND id = ?
        `
      )
      .bind(
        totalEmployees,
        totalGrossSalary,
        totalEarnings,
        totalDeductions,
        totalNetSalary,
        nowIso(),
        nowIso(),
        associationId,
        runId
      )
      .run();

    await this.db
      .prepare(
        `
        UPDATE hr_payroll_periods
        SET
          status = 'PROCESSING',
          total_employees = ?,
          processed_employees = ?,
          total_gross_salary = ?,
          total_deductions = ?,
          total_net_salary = ?,
          updated_at = ?
        WHERE association_id = ?
          AND id = ?
        `
      )
      .bind(
        totalEmployees,
        totalEmployees,
        totalGrossSalary,
        totalDeductions,
        totalNetSalary,
        nowIso(),
        associationId,
        period.id
      )
      .run();

    return await this.getById(associationId, runId);
  }

  private async getPeriod(
    associationId: string,
    periodId: string
  ): Promise<PayrollPeriod | null> {
    return await this.db
      .prepare(
        `
        SELECT id, start_date, end_date, period_name
        FROM hr_payroll_periods
        WHERE association_id = ?
          AND id = ?
        LIMIT 1
        `
      )
      .bind(associationId, periodId)
      .first<PayrollPeriod>();
  }

  private async clearRunData(associationId: string, runId: string) {
    await this.db
      .prepare(
        `
        DELETE FROM hr_payroll_run_components
        WHERE association_id = ?
          AND payroll_run_detail_id IN (
            SELECT id FROM hr_payroll_run_details
            WHERE association_id = ?
              AND payroll_run_id = ?
          )
        `
      )
      .bind(associationId, associationId, runId)
      .run();

    await this.db
      .prepare(
        `
        DELETE FROM hr_payroll_run_details
        WHERE association_id = ?
          AND payroll_run_id = ?
        `
      )
      .bind(associationId, runId)
      .run();
  }

  private async getActiveAssignments(
    associationId: string,
    period: PayrollPeriod
  ): Promise<SalaryAssignment[]> {
    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM hr_employee_salary_assignments
        WHERE association_id = ?
          AND status = 'ACTIVE'
          AND effective_from <= ?
          AND (effective_to IS NULL OR effective_to >= ?)
        ORDER BY employee_id ASC
        `
      )
      .bind(associationId, period.end_date, period.start_date)
      .all<SalaryAssignment>();

    return result.results || [];
  }

  private async getStructureComponents(
    associationId: string,
    salaryStructureId: string
  ): Promise<StructureComponent[]> {
    const result = await this.db
      .prepare(
        `
        SELECT
          ssc.salary_component_id,
          c.component_code,
          c.component_name,
          c.component_type,
          ssc.calculation_type,
          ssc.amount,
          ssc.percentage,
          ssc.formula_expression
        FROM hr_salary_structure_components ssc
        JOIN hr_salary_components c
          ON c.id = ssc.salary_component_id
        WHERE ssc.association_id = ?
          AND ssc.salary_structure_id = ?
          AND ssc.is_active = 1
          AND c.is_active = 1
        ORDER BY ssc.display_order ASC, c.component_name ASC
        `
      )
      .bind(associationId, salaryStructureId)
      .all<StructureComponent>();

    return result.results || [];
  }

  private calculateComponentAmount(component: StructureComponent, monthlyCtc: number): number {
    if (component.calculation_type === "PERCENTAGE") {
      return Math.round((monthlyCtc * numberOrZero(component.percentage)) / 100);
    }

    if (component.calculation_type === "FORMULA") {
      return numberOrZero(component.amount);
    }

    return numberOrZero(component.amount);
  }

  private async getAttendanceSummary(
    associationId: string,
    employeeId: string,
    startDate: string,
    endDate: string
  ) {
    const attendance = await this.db
      .prepare(
        `
        SELECT
          COUNT(*) AS present_days
        FROM hr_attendance_records
        WHERE association_id = ?
          AND employee_id = ?
          AND attendance_date BETWEEN ? AND ?
          AND status IN ('PRESENT', 'HALF_DAY')
        `
      )
      .bind(associationId, employeeId, startDate, endDate)
      .first<{ present_days: number }>();

    const start = new Date(startDate).getTime();
    const end = new Date(endDate).getTime();
    const workingDays = Math.max(
      1,
      Math.round((end - start) / (1000 * 60 * 60 * 24)) + 1
    );

    const presentDays = numberOrZero(attendance?.present_days);
    const leaveDays = 0;
    const absentDays = Math.max(0, workingDays - presentDays - leaveDays);

    return {
      workingDays,
      presentDays,
      leaveDays,
      absentDays,
    };
  }
}