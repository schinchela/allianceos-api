import { D1Database } from "@cloudflare/workers-types";

export class SkillsService {
  constructor(
    private db: D1Database,
    private associationId: string
  ) {}

  async list() {
    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM hr_skills
        WHERE association_id = ?
        ORDER BY skill_name
        `
      )
      .bind(this.associationId)
      .all();

    return result.results || [];
  }

  async create(data: any) {
    const id = crypto.randomUUID();

    await this.db
      .prepare(
        `
        INSERT INTO hr_skills (
          id,
          association_id,
          skill_code,
          skill_name,
          skill_category,
          description,
          is_active,
          created_at,
          updated_at
        )
        VALUES (
          ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now')
        )
        `
      )
      .bind(
        id,
        this.associationId,
        data.skill_code || null,
        data.skill_name,
        data.skill_category || null,
        data.description || null,
        data.is_active ?? 1
      )
      .run();

    return { id };
  }

  async delete(id: string) {
    await this.db
      .prepare(
        `
        DELETE FROM hr_skills
        WHERE association_id = ?
        AND id = ?
        `
      )
      .bind(this.associationId, id)
      .run();

    return true;
  }
}