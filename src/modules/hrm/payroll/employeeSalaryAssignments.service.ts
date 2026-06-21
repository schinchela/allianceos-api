export type EmployeeSalaryAssignmentStatus = "ACTIVE" | "INACTIVE" | "ENDED";

export type EmployeeSalaryAssignmentInput = {
  employeeId: string;
  salaryStructureId: string;
  effectiveFrom: string;
  effectiveTo?: string | null;
  monthlyCtc?: number;
  annualCtc?: number;
  status?: EmployeeSalaryAssignmentStatus;
  remarks?: string | null;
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

function numberOrZero(value: unknown): number {
  const valueNumber = Number(value ?? 0);
  return Number.isFinite(valueNumber) ? valueNumber : 0;
}

function validateInput(input: EmployeeSalaryAssignmentInput): void {
  if (!text(input.employeeId)) {
    throw new Error("Employee is required.");
  }

  if (!text(input.salaryStructureId)) {
    throw new Error("Salary structure is required.");
  }

  if (!text(input.effectiveFrom)) {
    throw new Error("Effective from date is required.");
  }

  const validStatuses: EmployeeSalaryAssignmentStatus[] = ["ACTIVE", "INACTIVE", "ENDED"];
  if (input.status && !validStatuses.includes(input.status)) {
    throw new Error("Invalid assignment status.");
  }
}

export class EmployeeSalaryAssignmentsService {
  constructor(private readonly db: D1Database) {}

  async list(associationId: string) {
    return await this.db
      .prepare(
        `
        SELECT
          esa.*,
          e.employee_number,
          e.display_name AS employee_name,
          ss.structure_code,
          ss.structure_name
        FROM hr_employee_salary_assignments esa
        JOIN hr_employees e
          ON e.id = esa.employee_id
        JOIN hr_salary_structures ss
          ON ss.id = esa.salary_structure_id
        WHERE esa.association_id = ?
        ORDER BY esa.effective_from DESC, e.display_name ASC
        `
      )
      .bind(associationId)
      .all();
  }

  async getById(associationId: string, id: string) {
    return await this.db
      .prepare(
        `
        SELECT
          esa.*,
          e.employee_number,
          e.display_name AS employee_name,
          ss.structure_code,
          ss.structure_name
        FROM hr_employee_salary_assignments esa
        JOIN hr_employees e
          ON e.id = esa.employee_id
        JOIN hr_salary_structures ss
          ON ss.id = esa.salary_structure_id
        WHERE esa.association_id = ?
          AND esa.id = ?
        LIMIT 1
        `
      )
      .bind(associationId, id)
      .first();
  }

  async create(associationId: string, input: EmployeeSalaryAssignmentInput) {
    validateInput(input);

    const id = `emp_sal_${crypto.randomUUID()}`;
    const timestamp = nowIso();

    const monthlyCtc = numberOrZero(input.monthlyCtc);
    const annualCtc =
      numberOrZero(input.annualCtc) > 0
        ? numberOrZero(input.annualCtc)
        : monthlyCtc * 12;

    await this.closeExistingActiveAssignmentIfNeeded(
      associationId,
      input.employeeId,
      input.status || "ACTIVE",
      input.effectiveFrom
    );

    await this.db
      .prepare(
        `
        INSERT INTO hr_employee_salary_assignments (
          id,
          association_id,
          employee_id,
          salary_structure_id,
          effective_from,
          effective_to,
          monthly_ctc,
          annual_ctc,
          status,
          remarks,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `
      )
      .bind(
        id,
        associationId,
        input.employeeId,
        input.salaryStructureId,
        input.effectiveFrom,
        nullableText(input.effectiveTo),
        monthlyCtc,
        annualCtc,
        input.status || "ACTIVE",
        nullableText(input.remarks),
        timestamp,
        timestamp
      )
      .run();

    return await this.getById(associationId, id);
  }

  async update(
    associationId: string,
    id: string,
    input: EmployeeSalaryAssignmentInput
  ) {
    validateInput(input);

    const existing = await this.getById(associationId, id);

    if (!existing) {
      throw new Error("Employee salary assignment not found.");
    }

    const monthlyCtc = numberOrZero(input.monthlyCtc);
    const annualCtc =
      numberOrZero(input.annualCtc) > 0
        ? numberOrZero(input.annualCtc)
        : monthlyCtc * 12;

    await this.db
      .prepare(
        `
        UPDATE hr_employee_salary_assignments
        SET
          employee_id = ?,
          salary_structure_id = ?,
          effective_from = ?,
          effective_to = ?,
          monthly_ctc = ?,
          annual_ctc = ?,
          status = ?,
          remarks = ?,
          updated_at = ?
        WHERE association_id = ?
          AND id = ?
        `
      )
      .bind(
        input.employeeId,
        input.salaryStructureId,
        input.effectiveFrom,
        nullableText(input.effectiveTo),
        monthlyCtc,
        annualCtc,
        input.status || "ACTIVE",
        nullableText(input.remarks),
        nowIso(),
        associationId,
        id
      )
      .run();

    return await this.getById(associationId, id);
  }

  async delete(associationId: string, id: string) {
    const existing = await this.getById(associationId, id);

    if (!existing) {
      throw new Error("Employee salary assignment not found.");
    }

    await this.db
      .prepare(
        `
        DELETE FROM hr_employee_salary_assignments
        WHERE association_id = ?
          AND id = ?
        `
      )
      .bind(associationId, id)
      .run();

    return { success: true };
  }

  private async closeExistingActiveAssignmentIfNeeded(
    associationId: string,
    employeeId: string,
    newStatus: EmployeeSalaryAssignmentStatus,
    newEffectiveFrom: string
  ) {
    if (newStatus !== "ACTIVE") {
      return;
    }

    const previousDay = new Date(newEffectiveFrom);
    previousDay.setDate(previousDay.getDate() - 1);
    const effectiveTo = previousDay.toISOString().slice(0, 10);

    await this.db
      .prepare(
        `
        UPDATE hr_employee_salary_assignments
        SET
          status = 'ENDED',
          effective_to = COALESCE(effective_to, ?),
          updated_at = ?
        WHERE association_id = ?
          AND employee_id = ?
          AND status = 'ACTIVE'
        `
      )
      .bind(effectiveTo, nowIso(), associationId, employeeId)
      .run();
  }
}