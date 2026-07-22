export class SkillGapService {
  constructor(
    private db: D1Database,
    private associationId: string
  ) {}

  async getDashboard() {
    const result = await this.db
      .prepare(
        `
        SELECT
          es.id,
          es.employee_id,
          e.employee_number,
          e.display_name,

          s.id AS skill_id,
          s.skill_code,
          s.skill_name,
          s.skill_category,

          es.current_level,
          es.target_level,

          (
            es.target_level - es.current_level
          ) AS gap

        FROM hr_employee_skills es
        LEFT JOIN hr_employees e
          ON e.id = es.employee_id

        LEFT JOIN hr_skills s
          ON s.id = es.skill_id

        WHERE es.association_id = ?
        AND es.target_level > es.current_level

        ORDER BY gap DESC,
                 e.display_name,
                 s.skill_name
        `
      )
      .bind(this.associationId)
      .all();

    return result.results || [];
  }
}