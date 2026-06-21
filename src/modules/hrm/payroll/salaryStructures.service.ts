export type SalaryStructureStatus = "ACTIVE" | "INACTIVE";

export type SalaryStructureInput = {
  structureCode: string;
  structureName: string;
  description?: string | null;
  status?: SalaryStructureStatus;
  components?: SalaryStructureComponentInput[];
};

export type SalaryStructureComponentInput = {
  salaryComponentId: string;
  calculationType?: "FIXED" | "PERCENTAGE" | "FORMULA";
  amount?: number;
  percentage?: number;
  formulaExpression?: string | null;
  displayOrder?: number;
  isActive?: boolean;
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

function boolToInt(value: unknown, defaultValue: boolean): number {
  if (typeof value === "boolean") return value ? 1 : 0;
  if (value === 0 || value === "0") return 0;
  if (value === 1 || value === "1") return 1;
  return defaultValue ? 1 : 0;
}

export class SalaryStructuresService {
  constructor(private readonly db: D1Database) {}

  async list(associationId: string) {
    return await this.db
      .prepare(
        `
        SELECT *
        FROM hr_salary_structures
        WHERE association_id = ?
        ORDER BY structure_name ASC
        `
      )
      .bind(associationId)
      .all();
  }

  async getById(associationId: string, id: string) {
    const structure = await this.db
      .prepare(
        `
        SELECT *
        FROM hr_salary_structures
        WHERE association_id = ?
          AND id = ?
        LIMIT 1
        `
      )
      .bind(associationId, id)
      .first<any>();

    if (!structure) return null;

    const components = await this.db
      .prepare(
        `
        SELECT
          sc.*,
          c.component_code,
          c.component_name,
          c.component_type
        FROM hr_salary_structure_components sc
        JOIN hr_salary_components c
          ON c.id = sc.salary_component_id
        WHERE sc.association_id = ?
          AND sc.salary_structure_id = ?
        ORDER BY sc.display_order ASC, c.component_name ASC
        `
      )
      .bind(associationId, id)
      .all();

    return {
      ...structure,
      components: components.results || [],
    };
  }

  async create(associationId: string, input: SalaryStructureInput) {
    if (!text(input.structureCode)) {
      throw new Error("Structure code is required.");
    }

    if (!text(input.structureName)) {
      throw new Error("Structure name is required.");
    }

    const id = `sal_struct_${crypto.randomUUID()}`;
    const timestamp = nowIso();

    await this.db
      .prepare(
        `
        INSERT INTO hr_salary_structures (
          id,
          association_id,
          structure_code,
          structure_name,
          description,
          status,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `
      )
      .bind(
        id,
        associationId,
        text(input.structureCode).toUpperCase(),
        text(input.structureName),
        nullableText(input.description),
        input.status || "ACTIVE",
        timestamp,
        timestamp
      )
      .run();

    if (input.components?.length) {
      await this.replaceComponents(associationId, id, input.components);
    }

    return await this.getById(associationId, id);
  }

  async update(associationId: string, id: string, input: SalaryStructureInput) {
    const existing = await this.getById(associationId, id);

    if (!existing) {
      throw new Error("Salary structure not found.");
    }

    if (!text(input.structureCode)) {
      throw new Error("Structure code is required.");
    }

    if (!text(input.structureName)) {
      throw new Error("Structure name is required.");
    }

    await this.db
      .prepare(
        `
        UPDATE hr_salary_structures
        SET
          structure_code = ?,
          structure_name = ?,
          description = ?,
          status = ?,
          updated_at = ?
        WHERE association_id = ?
          AND id = ?
        `
      )
      .bind(
        text(input.structureCode).toUpperCase(),
        text(input.structureName),
        nullableText(input.description),
        input.status || "ACTIVE",
        nowIso(),
        associationId,
        id
      )
      .run();

    if (Array.isArray(input.components)) {
      await this.replaceComponents(associationId, id, input.components);
    }

    return await this.getById(associationId, id);
  }

  async delete(associationId: string, id: string) {
    const existing = await this.getById(associationId, id);

    if (!existing) {
      throw new Error("Salary structure not found.");
    }

    await this.db
      .prepare(
        `
        DELETE FROM hr_salary_structure_components
        WHERE association_id = ?
          AND salary_structure_id = ?
        `
      )
      .bind(associationId, id)
      .run();

    await this.db
      .prepare(
        `
        DELETE FROM hr_salary_structures
        WHERE association_id = ?
          AND id = ?
        `
      )
      .bind(associationId, id)
      .run();

    return { success: true };
  }

  private async replaceComponents(
    associationId: string,
    structureId: string,
    components: SalaryStructureComponentInput[]
  ) {
    await this.db
      .prepare(
        `
        DELETE FROM hr_salary_structure_components
        WHERE association_id = ?
          AND salary_structure_id = ?
        `
      )
      .bind(associationId, structureId)
      .run();

    for (const component of components) {
      if (!text(component.salaryComponentId)) continue;

      const id = `sal_struct_comp_${crypto.randomUUID()}`;
      const timestamp = nowIso();

      await this.db
        .prepare(
          `
          INSERT INTO hr_salary_structure_components (
            id,
            association_id,
            salary_structure_id,
            salary_component_id,
            calculation_type,
            amount,
            percentage,
            formula_expression,
            display_order,
            is_active,
            created_at,
            updated_at
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `
        )
        .bind(
          id,
          associationId,
          structureId,
          component.salaryComponentId,
          component.calculationType || "FIXED",
          numberOrZero(component.amount),
          numberOrZero(component.percentage),
          nullableText(component.formulaExpression),
          numberOrZero(component.displayOrder),
          boolToInt(component.isActive, true),
          timestamp,
          timestamp
        )
        .run();
    }
  }
}