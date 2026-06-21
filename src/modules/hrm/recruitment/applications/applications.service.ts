export class ApplicationsService {
  constructor(private db: D1Database) {}

  async list(associationId: string) {
    const result = await this.db
      .prepare(`
        SELECT
          app.*,
          c.candidate_code,
          c.display_name AS candidate_name,
          c.email,
          c.phone,
          jo.job_code,
          jo.job_title
        FROM hr_applications app
        JOIN hr_candidates c
          ON c.id = app.candidate_id
          AND c.association_id = app.association_id
        JOIN hr_job_openings jo
          ON jo.id = app.job_opening_id
          AND jo.association_id = app.association_id
        WHERE app.association_id = ?
        ORDER BY app.created_at DESC
      `)
      .bind(associationId)
      .all();

    return result.results || [];
  }

  async getById(associationId: string, id: string) {
    return this.db
      .prepare(`
        SELECT *
        FROM hr_applications
        WHERE association_id = ?
        AND id = ?
        LIMIT 1
      `)
      .bind(associationId, id)
      .first<any>();
  }

  async create(associationId: string, payload: any) {
    const id = crypto.randomUUID();

    await this.db
      .prepare(`
        INSERT INTO hr_applications (
          id,
          association_id,
          candidate_id,
          job_opening_id,
          applied_date,
          source,
          current_stage,
          status,
          remarks,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
      `)
      .bind(
        id,
        associationId,
        payload.candidate_id,
        payload.job_opening_id,
        payload.applied_date || new Date().toISOString().slice(0, 10),
        payload.source || "MANUAL",
        payload.current_stage || "SCREENING",
        payload.status || "ACTIVE",
        payload.remarks || null
      )
      .run();

    return { id };
  }

  async changeStage(associationId: string, id: string, currentStage: string) {
    await this.db
      .prepare(`
        UPDATE hr_applications
        SET current_stage = ?,
            updated_at = datetime('now')
        WHERE association_id = ?
        AND id = ?
      `)
      .bind(currentStage, associationId, id)
      .run();

    return { id, current_stage: currentStage };
  }

  async changeStatus(associationId: string, id: string, status: string) {
    await this.db
      .prepare(`
        UPDATE hr_applications
        SET status = ?,
            updated_at = datetime('now')
        WHERE association_id = ?
        AND id = ?
      `)
      .bind(status, associationId, id)
      .run();

    return { id, status };
  }

  async delete(associationId: string, id: string) {
    await this.db
      .prepare(`
        DELETE FROM hr_applications
        WHERE association_id = ?
        AND id = ?
      `)
      .bind(associationId, id)
      .run();

    return true;
  }
}