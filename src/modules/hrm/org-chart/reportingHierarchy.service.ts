export class ReportingHierarchyService {
  constructor(
    private db: D1Database,
    private associationId: string
  ) {}

  async list() {
    const result = await this.db
      .prepare(
        `
        SELECT
          rr.*,
          e.employee_number,
          e.display_name AS employee_name,
          e.department_id AS employee_department_id,
          ed.department_name AS employee_department,
          e.designation_id AS employee_designation_id,
          eg.designation_name AS employee_designation,

          m.employee_number AS manager_number,
          m.display_name AS manager_name,
          m.department_id AS manager_department_id,
          md.department_name AS manager_department,
          m.designation_id AS manager_designation_id,
          mg.designation_name AS manager_designation

        FROM hr_reporting_relationships rr
        LEFT JOIN hr_employees e
          ON e.id = rr.employee_id
        LEFT JOIN hr_departments ed
          ON ed.id = e.department_id
        LEFT JOIN hr_designations eg
          ON eg.id = e.designation_id

        LEFT JOIN hr_employees m
          ON m.id = rr.manager_id
        LEFT JOIN hr_departments md
          ON md.id = m.department_id
        LEFT JOIN hr_designations mg
          ON mg.id = m.designation_id

        WHERE rr.association_id = ?
        ORDER BY m.display_name, e.display_name
        `
      )
      .bind(this.associationId)
      .all();

    return result.results || [];
  }

  async directReports(managerId: string) {
    const result = await this.db
      .prepare(
        `
        SELECT
          rr.*,
          e.employee_number,
          e.display_name AS employee_name,
          e.department_id,
          d.department_name,
          e.designation_id,
          dg.designation_name
        FROM hr_reporting_relationships rr
        LEFT JOIN hr_employees e
          ON e.id = rr.employee_id
        LEFT JOIN hr_departments d
          ON d.id = e.department_id
        LEFT JOIN hr_designations dg
          ON dg.id = e.designation_id
        WHERE rr.association_id = ?
        AND rr.manager_id = ?
        AND rr.is_active = 1
        ORDER BY e.display_name
        `
      )
      .bind(this.associationId, managerId)
      .all();

    return result.results || [];
  }

  async getEmployeeHierarchy(employeeId: string) {
    const manager = await this.db
      .prepare(
        `
        SELECT
          rr.*,
          m.display_name AS manager_name,
          m.employee_number AS manager_number,
          m.designation_id AS manager_designation_id,
          dg.designation_name AS manager_designation
        FROM hr_reporting_relationships rr
        LEFT JOIN hr_employees m
          ON m.id = rr.manager_id
        LEFT JOIN hr_designations dg
          ON dg.id = m.designation_id
        WHERE rr.association_id = ?
        AND rr.employee_id = ?
        AND rr.is_active = 1
        LIMIT 1
        `
      )
      .bind(this.associationId, employeeId)
      .first();

    const directReports = await this.db
      .prepare(
        `
        SELECT
          rr.*,
          e.display_name,
          e.employee_number,
          e.designation_id,
          dg.designation_name
        FROM hr_reporting_relationships rr
        LEFT JOIN hr_employees e
          ON e.id = rr.employee_id
        LEFT JOIN hr_designations dg
          ON dg.id = e.designation_id
        WHERE rr.association_id = ?
        AND rr.manager_id = ?
        AND rr.is_active = 1
        ORDER BY e.display_name
        `
      )
      .bind(this.associationId, employeeId)
      .all();

    return {
      manager,
      directReports: directReports.results || [],
    };
  }

  async create(data: any) {
    const id = crypto.randomUUID();

    await this.db
      .prepare(
        `
        INSERT INTO hr_reporting_relationships (
          id,
          association_id,
          employee_id,
          manager_id,
          relationship_type,
          effective_from,
          effective_to,
          is_primary,
          is_active,
          remarks,
          created_at,
          updated_at
        )
        VALUES (
          ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now')
        )
        `
      )
      .bind(
        id,
        this.associationId,
        data.employee_id,
        data.manager_id,
        data.relationship_type || "DIRECT",
        data.effective_from,
        data.effective_to || null,
        data.is_primary === false ? 0 : 1,
        data.is_active === false ? 0 : 1,
        data.remarks || null
      )
      .run();

    return { id };
  }

  async delete(id: string) {
    await this.db
      .prepare(
        `
        DELETE FROM hr_reporting_relationships
        WHERE association_id = ?
        AND id = ?
        `
      )
      .bind(this.associationId, id)
      .run();

    return true;
  }
}