export class JobOpeningsService {
  constructor(private db: D1Database) {}

  async list(associationId: string) {
    const result = await this.db
      .prepare(`
        SELECT
          jo.*,
          d.department_name,
          g.designation_name,
          et.type_name AS employment_type_name,
          hm.display_name AS hiring_manager_name
        FROM hr_job_openings jo
        LEFT JOIN hr_departments d
          ON d.id = jo.department_id
          AND d.association_id = jo.association_id
        LEFT JOIN hr_designations g
          ON g.id = jo.designation_id
          AND g.association_id = jo.association_id
        LEFT JOIN hr_employment_types et
          ON et.id = jo.employment_type_id
          AND et.association_id = jo.association_id
        LEFT JOIN hr_employees hm
          ON hm.id = jo.hiring_manager_id
          AND hm.association_id = jo.association_id
        WHERE jo.association_id = ?
        ORDER BY jo.created_at DESC
      `)
      .bind(associationId)
      .all();

    return result.results || [];
  }

  async getById(associationId: string, id: string) {
    return this.db
      .prepare(`
        SELECT *
        FROM hr_job_openings
        WHERE association_id = ?
        AND id = ?
        LIMIT 1
      `)
      .bind(associationId, id)
      .first<any>();
  }

  async create(associationId: string, payload: any) {
    const id = crypto.randomUUID();

    const countRow = await this.db
      .prepare(`
        SELECT COUNT(*) AS total
        FROM hr_job_openings
        WHERE association_id = ?
      `)
      .bind(associationId)
      .first<any>();

    const jobCode =
      payload.job_code ||
      `JOB-${String(Number(countRow?.total || 0) + 1).padStart(4, "0")}`;

    await this.db
      .prepare(`
        INSERT INTO hr_job_openings (
          id,
          association_id,
          job_code,
          job_title,
          department_id,
          designation_id,
          employment_type_id,
          openings_count,
          location,
          hiring_manager_id,
          job_description,
          requirements,
          status,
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
        jobCode,
        payload.job_title,
        payload.department_id || null,
        payload.designation_id || null,
        payload.employment_type_id || null,
        Number(payload.openings_count || 1),
        payload.location || null,
        payload.hiring_manager_id || null,
        payload.job_description || null,
        payload.requirements || null,
        payload.status || "DRAFT"
      )
      .run();

    return { id, job_code: jobCode };
  }

  async update(associationId: string, id: string, payload: any) {
    await this.db
      .prepare(`
        UPDATE hr_job_openings
        SET
          job_code = ?,
          job_title = ?,
          department_id = ?,
          designation_id = ?,
          employment_type_id = ?,
          openings_count = ?,
          location = ?,
          hiring_manager_id = ?,
          job_description = ?,
          requirements = ?,
          status = ?,
          updated_at = datetime('now')
        WHERE association_id = ?
        AND id = ?
      `)
      .bind(
        payload.job_code,
        payload.job_title,
        payload.department_id || null,
        payload.designation_id || null,
        payload.employment_type_id || null,
        Number(payload.openings_count || 1),
        payload.location || null,
        payload.hiring_manager_id || null,
        payload.job_description || null,
        payload.requirements || null,
        payload.status || "DRAFT",
        associationId,
        id
      )
      .run();

    return { id };
  }

  async changeStatus(associationId: string, id: string, status: string) {
    await this.db
      .prepare(`
        UPDATE hr_job_openings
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
        DELETE FROM hr_job_openings
        WHERE association_id = ?
        AND id = ?
      `)
      .bind(associationId, id)
      .run();

    return true;
  }
}