export class PayslipPrintService {
  constructor(private readonly db: D1Database) {}

  async getPrintablePayslip(associationId: string, payslipId: string) {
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
      .bind(associationId, payslipId)
      .first<any>();

    if (!payslip) {
      throw new Error("Payslip not found.");
    }

    const componentsResult = await this.db
      .prepare(
        `
        SELECT *
        FROM hr_payroll_run_components
        WHERE association_id = ?
          AND payroll_run_detail_id = ?
        ORDER BY component_type ASC, component_name ASC
        `
      )
      .bind(associationId, payslip.payroll_run_detail_id)
      .all<any>();

    const components = componentsResult.results || [];

    const earnings = components.filter(
      (component) =>
        component.component_type === "EARNING" ||
        component.component_type === "REIMBURSEMENT" ||
        component.component_type === "EMPLOYER_CONTRIBUTION"
    );

    const deductions = components.filter(
      (component) => component.component_type === "DEDUCTION"
    );

    return {
      payslip,
      earnings,
      deductions,
      components,
    };
  }
}