export class SkillAssessmentsService {
  constructor(
    private db: D1Database,
    private associationId: string
  ) {}

  async list() {
    const result = await this.db
      .prepare(
        `
        SELECT
          sa.*,
          es.employee_id,
          e.employee_number,
          e.display_name,
          s.skill_code,
          s.skill_name,
          s.skill_category,
          assessor.display_name AS assessor_name
        FROM hr_skill_assessments sa
        LEFT JOIN hr_employee_skills es ON es.id = sa.employee_skill_id
        LEFT JOIN hr_employees e ON e.id = es.employee_id
        LEFT JOIN hr_skills s ON s.id = es.skill_id
        LEFT JOIN hr_employees assessor ON assessor.id = sa.assessor_id
        WHERE sa.association_id = ?
        ORDER BY sa.assessment_date DESC, sa.created_at DESC
        `
      )
      .bind(this.associationId)
      .all();

    return result.results || [];
  }

  async create(data: any) {
    const id = crypto.randomUUID();

    const employeeSkill = await this.db
      .prepare(
        `
        SELECT current_level
        FROM hr_employee_skills
        WHERE association_id = ?
        AND id = ?
        LIMIT 1
        `
      )
      .bind(this.associationId, data.employee_skill_id)
      .first<any>();

    const previousLevel = Number(
      data.previous_level || employeeSkill?.current_level || 1
    );

    const assessedLevel = Number(data.assessed_level || previousLevel);

    await this.db
      .prepare(
        `
        INSERT INTO hr_skill_assessments (
          id,
          association_id,
          employee_skill_id,
          assessment_date,
          assessor_id,
          previous_level,
          assessed_level,
          comments,
          created_at,
          updated_at
        )
        VALUES (
          ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now')
        )
        `
      )
      .bind(
        id,
        this.associationId,
        data.employee_skill_id,
        data.assessment_date || new Date().toISOString().slice(0, 10),
        data.assessor_id || null,
        previousLevel,
        assessedLevel,
        data.comments || null
      )
      .run();

    await this.db
      .prepare(
        `
        UPDATE hr_employee_skills
        SET
          current_level = ?,
          updated_at = datetime('now')
        WHERE association_id = ?
        AND id = ?
        `
      )
      .bind(assessedLevel, this.associationId, data.employee_skill_id)
      .run();

    return { id };
  }

  async delete(id: string) {
    await this.db
      .prepare(
        `
        DELETE FROM hr_skill_assessments
        WHERE association_id = ?
        AND id = ?
        `
      )
      .bind(this.associationId, id)
      .run();

    return true;
  }
}