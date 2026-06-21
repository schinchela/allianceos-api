export type PayslipStatus = "GENERATED" | "EMAILED" | "DOWNLOADED" | "VOID";

function nowIso(): string {
  return new Date().toISOString();
}

export class PayslipsService {
  constructor(private readonly db: D1Database) {}

  async list(associationId: string) {
    return await this.db
      .prepare(
        `
        SELECT
          p.*,
          e.employee_number,
          e.display_name AS employee_name,
          pr.run_name
        FROM hr_payslips p
        JOIN hr_employees e
          ON e.id = p.employee_id
        JOIN hr_payroll_runs pr
          ON pr.id = p.payroll_run_id
        WHERE p.association_id = ?
        ORDER BY p.payroll_year DESC, p.payroll_month DESC, e.display_name ASC
        `
      )
      .bind(associationId)
      .all();
  }

  async getById(associationId: string, id: string) {
    const payslip = await this.db
      .prepare(
        `
        SELECT
          p.*,
          e.employee_number,
          e.display_name AS employee_name,
          e.email,
          pr.run_name
        FROM hr_payslips p
        JOIN hr_employees e
          ON e.id = p.employee_id
        JOIN hr_payroll_runs pr
          ON pr.id = p.payroll_run_id
        WHERE p.association_id = ?
          AND p.id = ?
        LIMIT 1
        `
      )
      .bind(associationId, id)
      .first<any>();

    if (!payslip) return null;

    const components = await this.db
      .prepare(
        `
        SELECT
          pc.*
        FROM hr_payroll_run_components pc
        WHERE pc.association_id = ?
          AND pc.payroll_run_detail_id = ?
        ORDER BY pc.component_type ASC, pc.component_name ASC
        `
      )
      .bind(associationId, payslip.payroll_run_detail_id)
      .all();

    return {
      ...payslip,
      components: components.results || [],
    };
  }

  async createForRun(associationId: string, payrollRunId: string) {
    const run = await this.db
      .prepare(
        `
        SELECT
          pr.*,
          pp.payroll_year,
          pp.payroll_month,
          pp.period_name
        FROM hr_payroll_runs pr
        JOIN hr_payroll_periods pp
          ON pp.id = pr.payroll_period_id
        WHERE pr.association_id = ?
          AND pr.id = ?
        LIMIT 1
        `
      )
      .bind(associationId, payrollRunId)
      .first<any>();

    if (!run) {
      throw new Error("Payroll run not found.");
    }

    const details = await this.db
      .prepare(
        `
        SELECT *
        FROM hr_payroll_run_details
        WHERE association_id = ?
          AND payroll_run_id = ?
        ORDER BY employee_id ASC
        `
      )
      .bind(associationId, payrollRunId)
      .all<any>();

    const rows = details.results || [];

    let created = 0;
    let skipped = 0;

    for (const detail of rows) {
      const existing = await this.db
        .prepare(
          `
          SELECT id
          FROM hr_payslips
          WHERE association_id = ?
            AND payroll_run_detail_id = ?
          LIMIT 1
          `
        )
        .bind(associationId, detail.id)
        .first();

      if (existing) {
        skipped += 1;
        continue;
      }

      const id = `payslip_${crypto.randomUUID()}`;
      const timestamp = nowIso();

      await this.db
        .prepare(
          `
          INSERT INTO hr_payslips (
            id,
            association_id,
            payroll_run_id,
            payroll_run_detail_id,
            employee_id,
            payroll_year,
            payroll_month,
            period_name,
            gross_salary,
            total_earnings,
            total_deductions,
            net_salary,
            status,
            generated_at,
            created_at,
            updated_at
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `
        )
        .bind(
          id,
          associationId,
          payrollRunId,
          detail.id,
          detail.employee_id,
          run.payroll_year,
          run.payroll_month,
          run.period_name,
          detail.gross_salary,
          detail.total_earnings,
          detail.total_deductions,
          detail.net_salary,
          "GENERATED",
          timestamp,
          timestamp,
          timestamp
        )
        .run();

      created += 1;
    }

    return {
      created,
      skipped,
      total: rows.length,
    };
  }

  async markEmailed(associationId: string, id: string) {
    const existing = await this.getById(associationId, id);

    if (!existing) {
      throw new Error("Payslip not found.");
    }

    await this.db
      .prepare(
        `
        UPDATE hr_payslips
        SET
          status = 'EMAILED',
          emailed_at = ?,
          updated_at = ?
        WHERE association_id = ?
          AND id = ?
        `
      )
      .bind(nowIso(), nowIso(), associationId, id)
      .run();

    return await this.getById(associationId, id);
  }

  async markDownloaded(associationId: string, id: string) {
    const existing = await this.getById(associationId, id);

    if (!existing) {
      throw new Error("Payslip not found.");
    }

    await this.db
      .prepare(
        `
        UPDATE hr_payslips
        SET
          status = 'DOWNLOADED',
          downloaded_at = ?,
          updated_at = ?
        WHERE association_id = ?
          AND id = ?
        `
      )
      .bind(nowIso(), nowIso(), associationId, id)
      .run();

    return await this.getById(associationId, id);
  }

  async voidPayslip(associationId: string, id: string) {
    const existing = await this.getById(associationId, id);

    if (!existing) {
      throw new Error("Payslip not found.");
    }

    await this.db
      .prepare(
        `
        UPDATE hr_payslips
        SET
          status = 'VOID',
          updated_at = ?
        WHERE association_id = ?
          AND id = ?
        `
      )
      .bind(nowIso(), associationId, id)
      .run();

    return await this.getById(associationId, id);
  }
}