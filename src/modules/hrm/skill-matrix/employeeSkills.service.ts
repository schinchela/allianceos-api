export class EmployeeSkillsService {
  constructor(
    private db: D1Database,
    private associationId: string
  ) {}

  async list(employeeId?: string) {
    let sql = `
      SELECT
        es.*,
        e.employee_number,
        e.display_name,
        s.skill_code,
        s.skill_name,
        s.skill_category
      FROM hr_employee_skills es
      LEFT JOIN hr_employees e ON e.id = es.employee_id
      LEFT JOIN hr_skills s ON s.id = es.skill_id
      WHERE es.association_id = ?
    `;

    const params: any[] = [this.associationId];

    if (employeeId) {
      sql += ` AND es.employee_id = ?`;
      params.push(employeeId);
    }

    sql += ` ORDER BY e.display_name, s.skill_name`;

    const result = await this.db.prepare(sql).bind(...params).all();

    return result.results || [];
  }

  async create(data: any) {
    const id = crypto.randomUUID();

    await this.db
      .prepare(
        `
        INSERT INTO hr_employee_skills (
          id,
          association_id,
          employee_id,
          skill_id,
          current_level,
          target_level,
          acquired_date,
          expiry_date,
          source_type,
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
        data.skill_id,
        Number(data.current_level || 1),
        Number(data.target_level || 1),
        data.acquired_date || null,
        data.expiry_date || null,
        data.source_type || "MANUAL",
        data.remarks || null
      )
      .run();

    return { id };
  }

  async delete(id: string) {
    await this.db
      .prepare(
        `
        DELETE FROM hr_employee_skills
        WHERE association_id = ?
        AND id = ?
        `
      )
      .bind(this.associationId, id)
      .run();

    return true;
  }
}