export class RecruitmentEmailTemplatesService {
  constructor(private db: D1Database) {}

  async list(associationId: string) {
    const result = await this.db
      .prepare(`
        SELECT *
        FROM hr_recruitment_email_templates
        WHERE association_id = ?
        ORDER BY template_type, template_name
      `)
      .bind(associationId)
      .all();

    return result.results || [];
  }

  async create(associationId: string, payload: any) {
    const id = crypto.randomUUID();

    await this.db
      .prepare(`
        INSERT INTO hr_recruitment_email_templates (
          id,
          association_id,
          template_code,
          template_name,
          template_type,
          subject,
          body,
          is_active,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
      `)
      .bind(
        id,
        associationId,
        payload.template_code,
        payload.template_name,
        payload.template_type,
        payload.subject,
        payload.body,
        payload.is_active === 0 ? 0 : 1
      )
      .run();

    return { id };
  }

  async update(associationId: string, id: string, payload: any) {
    await this.db
      .prepare(`
        UPDATE hr_recruitment_email_templates
        SET
          template_code = ?,
          template_name = ?,
          template_type = ?,
          subject = ?,
          body = ?,
          is_active = ?,
          updated_at = datetime('now')
        WHERE association_id = ?
        AND id = ?
      `)
      .bind(
        payload.template_code,
        payload.template_name,
        payload.template_type,
        payload.subject,
        payload.body,
        payload.is_active === 0 ? 0 : 1,
        associationId,
        id
      )
      .run();

    return { id };
  }

  async delete(associationId: string, id: string) {
    await this.db
      .prepare(`
        DELETE FROM hr_recruitment_email_templates
        WHERE association_id = ?
        AND id = ?
      `)
      .bind(associationId, id)
      .run();

    return true;
  }
}