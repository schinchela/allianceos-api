export class TrainingProgramSkillsService {
  constructor(
    private db: D1Database,
    private associationId: string
  ) {}

  async list(programId?: string) {
    let sql = `
      SELECT
        tps.*,
        tp.program_name,
        tp.program_code,
        s.skill_name,
        s.skill_code,
        s.skill_category
      FROM hr_training_program_skills tps
      LEFT JOIN hr_training_programs tp ON tp.id = tps.program_id
      LEFT JOIN hr_skills s ON s.id = tps.skill_id
      WHERE tps.association_id = ?
    `;

    const params: any[] = [this.associationId];

    if (programId) {
      sql += ` AND tps.program_id = ?`;
      params.push(programId);
    }

    sql += ` ORDER BY tp.program_name, s.skill_name`;

    const result = await this.db.prepare(sql).bind(...params).all();
    return result.results || [];
  }

  async create(data: any) {
    const id = crypto.randomUUID();

    await this.db
      .prepare(
        `
        INSERT INTO hr_training_program_skills (
          id, association_id, program_id, skill_id, created_at, updated_at
        )
        VALUES (?, ?, ?, ?, datetime('now'), datetime('now'))
        `
      )
      .bind(id, this.associationId, data.program_id, data.skill_id)
      .run();

    return { id };
  }

  async delete(id: string) {
    await this.db
      .prepare(
        `
        DELETE FROM hr_training_program_skills
        WHERE association_id = ?
        AND id = ?
        `
      )
      .bind(this.associationId, id)
      .run();

    return true;
  }
}