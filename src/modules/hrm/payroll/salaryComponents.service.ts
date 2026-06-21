export type SalaryComponentType =
  | "EARNING"
  | "DEDUCTION"
  | "EMPLOYER_CONTRIBUTION"
  | "REIMBURSEMENT";

export type SalaryCalculationType = "FIXED" | "PERCENTAGE" | "FORMULA";

export type SalaryComponentInput = {
  componentCode: string;
  componentName: string;
  componentType: SalaryComponentType;
  calculationType?: SalaryCalculationType;
  defaultAmount?: number;
  defaultPercentage?: number;
  formulaExpression?: string | null;
  taxable?: boolean;
  affectsGrossSalary?: boolean;
  affectsNetSalary?: boolean;
  isStatutory?: boolean;
  isActive?: boolean;
  sortOrder?: number;
  description?: string | null;
};

function nowIso(): string {
  return new Date().toISOString();
}

function normalizeText(value: unknown): string {
  return String(value ?? "").trim();
}

function nullableText(value: unknown): string | null {
  const valueText = normalizeText(value);
  return valueText ? valueText : null;
}

function numberOrZero(value: unknown): number {
  const valueNumber = Number(value ?? 0);
  return Number.isFinite(valueNumber) ? valueNumber : 0;
}

function booleanToInt(value: unknown, defaultValue: boolean): number {
  if (typeof value === "boolean") {
    return value ? 1 : 0;
  }

  if (value === 0 || value === "0") return 0;
  if (value === 1 || value === "1") return 1;

  return defaultValue ? 1 : 0;
}

function validateInput(input: SalaryComponentInput): void {
  if (!normalizeText(input.componentCode)) {
    throw new Error("Component code is required.");
  }

  if (!normalizeText(input.componentName)) {
    throw new Error("Component name is required.");
  }

  const validTypes: SalaryComponentType[] = [
    "EARNING",
    "DEDUCTION",
    "EMPLOYER_CONTRIBUTION",
    "REIMBURSEMENT",
  ];

  if (!validTypes.includes(input.componentType)) {
    throw new Error("Invalid salary component type.");
  }

  const validCalculationTypes: SalaryCalculationType[] = ["FIXED", "PERCENTAGE", "FORMULA"];

  if (input.calculationType && !validCalculationTypes.includes(input.calculationType)) {
    throw new Error("Invalid calculation type.");
  }
}

export class SalaryComponentsService {
  constructor(private readonly db: D1Database) {}

  async list(associationId: string) {
    return await this.db
      .prepare(
        `
        SELECT *
        FROM hr_salary_components
        WHERE association_id = ?
        ORDER BY sort_order ASC, component_name ASC
        `
      )
      .bind(associationId)
      .all();
  }

  async getById(associationId: string, id: string) {
    return await this.db
      .prepare(
        `
        SELECT *
        FROM hr_salary_components
        WHERE association_id = ?
          AND id = ?
        LIMIT 1
        `
      )
      .bind(associationId, id)
      .first();
  }

  async create(associationId: string, input: SalaryComponentInput) {
    validateInput(input);

    const id = `sal_comp_${crypto.randomUUID()}`;
    const timestamp = nowIso();

    await this.db
      .prepare(
        `
        INSERT INTO hr_salary_components (
          id,
          association_id,
          component_code,
          component_name,
          component_type,
          calculation_type,
          default_amount,
          default_percentage,
          formula_expression,
          taxable,
          affects_gross_salary,
          affects_net_salary,
          is_statutory,
          is_active,
          sort_order,
          description,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `
      )
      .bind(
        id,
        associationId,
        normalizeText(input.componentCode).toUpperCase(),
        normalizeText(input.componentName),
        input.componentType,
        input.calculationType || "FIXED",
        numberOrZero(input.defaultAmount),
        numberOrZero(input.defaultPercentage),
        nullableText(input.formulaExpression),
        booleanToInt(input.taxable, true),
        booleanToInt(input.affectsGrossSalary, true),
        booleanToInt(input.affectsNetSalary, true),
        booleanToInt(input.isStatutory, false),
        booleanToInt(input.isActive, true),
        numberOrZero(input.sortOrder),
        nullableText(input.description),
        timestamp,
        timestamp
      )
      .run();

    return await this.getById(associationId, id);
  }

  async update(associationId: string, id: string, input: SalaryComponentInput) {
    validateInput(input);

    const existing = await this.getById(associationId, id);

    if (!existing) {
      throw new Error("Salary component not found.");
    }

    await this.db
      .prepare(
        `
        UPDATE hr_salary_components
        SET
          component_code = ?,
          component_name = ?,
          component_type = ?,
          calculation_type = ?,
          default_amount = ?,
          default_percentage = ?,
          formula_expression = ?,
          taxable = ?,
          affects_gross_salary = ?,
          affects_net_salary = ?,
          is_statutory = ?,
          is_active = ?,
          sort_order = ?,
          description = ?,
          updated_at = ?
        WHERE association_id = ?
          AND id = ?
        `
      )
      .bind(
        normalizeText(input.componentCode).toUpperCase(),
        normalizeText(input.componentName),
        input.componentType,
        input.calculationType || "FIXED",
        numberOrZero(input.defaultAmount),
        numberOrZero(input.defaultPercentage),
        nullableText(input.formulaExpression),
        booleanToInt(input.taxable, true),
        booleanToInt(input.affectsGrossSalary, true),
        booleanToInt(input.affectsNetSalary, true),
        booleanToInt(input.isStatutory, false),
        booleanToInt(input.isActive, true),
        numberOrZero(input.sortOrder),
        nullableText(input.description),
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
      throw new Error("Salary component not found.");
    }

    await this.db
      .prepare(
        `
        DELETE FROM hr_salary_components
        WHERE association_id = ?
          AND id = ?
        `
      )
      .bind(associationId, id)
      .run();

    return { success: true };
  }
}