export class CandidatesService {
  constructor(private db: D1Database) {}

  async list(associationId: string) {
    const result = await this.db
      .prepare(`
        SELECT *
        FROM hr_candidates
        WHERE association_id = ?
        ORDER BY created_at DESC
      `)
      .bind(associationId)
      .all();

    return result.results || [];
  }

  async getById(associationId: string, id: string) {
    return this.db
      .prepare(`
        SELECT *
        FROM hr_candidates
        WHERE association_id = ?
        AND id = ?
        LIMIT 1
      `)
      .bind(associationId, id)
      .first<any>();
  }

  async getCandidate360(associationId: string, id: string) {
    const candidate = await this.getById(associationId, id);

    if (!candidate) {
      throw new Error("Candidate not found");
    }

    const applications = await this.db
      .prepare(`
        SELECT
          app.*,
          jo.job_code,
          jo.job_title,
          jo.location
        FROM hr_applications app
        JOIN hr_job_openings jo
          ON jo.id = app.job_opening_id
          AND jo.association_id = app.association_id
        WHERE app.association_id = ?
        AND app.candidate_id = ?
        ORDER BY app.created_at DESC
      `)
      .bind(associationId, id)
      .all();

    const interviews = await this.db
      .prepare(`
        SELECT
          i.*,
          jo.job_title,
          interviewer.display_name AS interviewer_name
        FROM hr_interviews i
        JOIN hr_job_openings jo
          ON jo.id = i.job_opening_id
          AND jo.association_id = i.association_id
        LEFT JOIN hr_employees interviewer
          ON interviewer.id = i.interviewer_id
          AND interviewer.association_id = i.association_id
        WHERE i.association_id = ?
        AND i.candidate_id = ?
        ORDER BY i.scheduled_at DESC
      `)
      .bind(associationId, id)
      .all();

    const offers = await this.db
      .prepare(`
        SELECT
          o.*,
          jo.job_title
        FROM hr_offers o
        JOIN hr_job_openings jo
          ON jo.id = o.job_opening_id
          AND jo.association_id = o.association_id
        WHERE o.association_id = ?
        AND o.candidate_id = ?
        ORDER BY o.created_at DESC
      `)
      .bind(associationId, id)
      .all();

    return {
      candidate,
      applications: applications.results || [],
      interviews: interviews.results || [],
      offers: offers.results || [],
    };
  }

  async create(associationId: string, payload: any) {
    const id = crypto.randomUUID();

    const countRow = await this.db
      .prepare(`
        SELECT COUNT(*) AS total
        FROM hr_candidates
        WHERE association_id = ?
      `)
      .bind(associationId)
      .first<any>();

    const candidateCode =
      payload.candidate_code ||
      `CAN-${String(Number(countRow?.total || 0) + 1).padStart(4, "0")}`;

    const displayName =
      payload.display_name ||
      [payload.first_name, payload.last_name].filter(Boolean).join(" ");

    await this.db
      .prepare(`
        INSERT INTO hr_candidates (
          id,
          association_id,
          candidate_code,
          first_name,
          last_name,
          display_name,
          email,
          phone,
          location,
          total_experience_years,
          current_employer,
          current_ctc,
          expected_ctc,
          resume_url,
          source,
          status,
          notes,
          created_at,
          updated_at
        )
        VALUES (
          ?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,
          datetime('now'),
          datetime('now')
        )
      `)
      .bind(
        id,
        associationId,
        candidateCode,
        payload.first_name,
        payload.last_name || null,
        displayName,
        payload.email || null,
        payload.phone || null,
        payload.location || null,
        Number(payload.total_experience_years || 0),
        payload.current_employer || null,
        Number(payload.current_ctc || 0),
        Number(payload.expected_ctc || 0),
        payload.resume_url || null,
        payload.source || "MANUAL",
        payload.status || "NEW",
        payload.notes || null
      )
      .run();

    return { id, candidate_code: candidateCode };
  }

  async update(associationId: string, id: string, payload: any) {
    const displayName =
      payload.display_name ||
      [payload.first_name, payload.last_name].filter(Boolean).join(" ");

    await this.db
      .prepare(`
        UPDATE hr_candidates
        SET
          candidate_code = ?,
          first_name = ?,
          last_name = ?,
          display_name = ?,
          email = ?,
          phone = ?,
          location = ?,
          total_experience_years = ?,
          current_employer = ?,
          current_ctc = ?,
          expected_ctc = ?,
          resume_url = ?,
          source = ?,
          status = ?,
          notes = ?,
          updated_at = datetime('now')
        WHERE association_id = ?
        AND id = ?
      `)
      .bind(
        payload.candidate_code,
        payload.first_name,
        payload.last_name || null,
        displayName,
        payload.email || null,
        payload.phone || null,
        payload.location || null,
        Number(payload.total_experience_years || 0),
        payload.current_employer || null,
        Number(payload.current_ctc || 0),
        Number(payload.expected_ctc || 0),
        payload.resume_url || null,
        payload.source || "MANUAL",
        payload.status || "NEW",
        payload.notes || null,
        associationId,
        id
      )
      .run();

    return { id };
  }

  async changeStatus(associationId: string, id: string, status: string) {
    await this.db
      .prepare(`
        UPDATE hr_candidates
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
        DELETE FROM hr_candidates
        WHERE association_id = ?
        AND id = ?
      `)
      .bind(associationId, id)
      .run();

    return true;
  }
}