export class InterviewsService {
  constructor(private db: D1Database) {}

  async list(associationId: string) {
    const result = await this.db
      .prepare(`
        SELECT
          i.*,
          c.display_name AS candidate_name,
          jo.job_title,
          interviewer.display_name AS interviewer_name
        FROM hr_interviews i
        JOIN hr_candidates c
          ON c.id = i.candidate_id
          AND c.association_id = i.association_id
        JOIN hr_job_openings jo
          ON jo.id = i.job_opening_id
          AND jo.association_id = i.association_id
        LEFT JOIN hr_employees interviewer
          ON interviewer.id = i.interviewer_id
          AND interviewer.association_id = i.association_id
        WHERE i.association_id = ?
        ORDER BY i.scheduled_at DESC, i.created_at DESC
      `)
      .bind(associationId)
      .all();

    return result.results || [];
  }

  async create(associationId: string, payload: any) {
    const id = crypto.randomUUID();

    await this.db
      .prepare(`
        INSERT INTO hr_interviews (
          id,
          association_id,
          application_id,
          candidate_id,
          job_opening_id,
          interview_round,
          scheduled_at,
          interviewer_id,
          mode,
          location_or_link,
          status,
          feedback,
          rating,
          created_at,
          updated_at
        )
        VALUES (
          ?,?,?,?,?,?,?,?,?,?,?,?,?,datetime('now'),datetime('now')
        )
      `)
      .bind(
        id,
        associationId,
        payload.application_id,
        payload.candidate_id,
        payload.job_opening_id,
        payload.interview_round,
        payload.scheduled_at || null,
        payload.interviewer_id || null,
        payload.mode || null,
        payload.location_or_link || null,
        payload.status || "SCHEDULED",
        payload.feedback || null,
        payload.rating ? Number(payload.rating) : null
      )
      .run();

    return { id };
  }

  async update(associationId: string, id: string, payload: any) {
    await this.db
      .prepare(`
        UPDATE hr_interviews
        SET
          interview_round = ?,
          scheduled_at = ?,
          interviewer_id = ?,
          mode = ?,
          location_or_link = ?,
          status = ?,
          feedback = ?,
          rating = ?,
          updated_at = datetime('now')
        WHERE association_id = ?
        AND id = ?
      `)
      .bind(
        payload.interview_round,
        payload.scheduled_at || null,
        payload.interviewer_id || null,
        payload.mode || null,
        payload.location_or_link || null,
        payload.status || "SCHEDULED",
        payload.feedback || null,
        payload.rating ? Number(payload.rating) : null,
        associationId,
        id
      )
      .run();

    return { id };
  }

  async changeStatus(associationId: string, id: string, status: string) {
    await this.db
      .prepare(`
        UPDATE hr_interviews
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
        DELETE FROM hr_interviews
        WHERE association_id = ?
        AND id = ?
      `)
      .bind(associationId, id)
      .run();

    return true;
  }
}