export class JoiningTrackerService {
  constructor(private db: D1Database) {}

  async list(associationId: string) {
    const result = await this.db
      .prepare(`
        SELECT
          jt.*,
          c.display_name AS candidate_name,
          c.email,
          c.phone,
          jo.job_code,
          jo.job_title,
          o.offer_number,
          o.offered_ctc,
          o.joining_date
        FROM hr_joining_tracker jt
        JOIN hr_candidates c
          ON c.id = jt.candidate_id
          AND c.association_id = jt.association_id
        JOIN hr_job_openings jo
          ON jo.id = jt.job_opening_id
          AND jo.association_id = jt.association_id
        JOIN hr_offers o
          ON o.id = jt.offer_id
          AND o.association_id = jt.association_id
        WHERE jt.association_id = ?
        ORDER BY jt.created_at DESC
      `)
      .bind(associationId)
      .all();

    return result.results || [];
  }

  async updateChecklist(associationId: string, id: string, payload: any) {
    await this.db
      .prepare(`
        UPDATE hr_joining_tracker
        SET
          document_collection_status = ?,
          background_verification_status = ?,
          offer_acceptance_status = ?,
          joining_confirmation_status = ?,
          status = ?,
          remarks = ?,
          updated_at = datetime('now')
        WHERE association_id = ?
        AND id = ?
      `)
      .bind(
        payload.document_collection_status || "PENDING",
        payload.background_verification_status || "PENDING",
        payload.offer_acceptance_status || "PENDING",
        payload.joining_confirmation_status || "PENDING",
        payload.status || "PENDING",
        payload.remarks || null,
        associationId,
        id
      )
      .run();

    return { id };
  }

  async convertToEmployee(associationId: string, id: string) {
    const tracker = await this.db
      .prepare(`
        SELECT
          jt.*,
          c.first_name,
          c.last_name,
          c.display_name,
          c.email,
          c.phone,
          c.location,
          jo.department_id,
          jo.designation_id,
          jo.employment_type_id,
          o.joining_date
        FROM hr_joining_tracker jt
        JOIN hr_candidates c
          ON c.id = jt.candidate_id
          AND c.association_id = jt.association_id
        JOIN hr_job_openings jo
          ON jo.id = jt.job_opening_id
          AND jo.association_id = jt.association_id
        JOIN hr_offers o
          ON o.id = jt.offer_id
          AND o.association_id = jt.association_id
        WHERE jt.association_id = ?
        AND jt.id = ?
        LIMIT 1
      `)
      .bind(associationId, id)
      .first<any>();

    if (!tracker) {
      throw new Error("Joining tracker record not found.");
    }

    const required = [
      tracker.document_collection_status,
      tracker.background_verification_status,
      tracker.offer_acceptance_status,
      tracker.joining_confirmation_status,
    ];

    if (required.some((x) => x !== "COMPLETED")) {
      throw new Error("All joining checklist items must be completed before employee creation.");
    }

    if (tracker.employee_id) {
      return { employee_id: tracker.employee_id };
    }

    const countRow = await this.db
      .prepare(`
        SELECT COUNT(*) AS total
        FROM hr_employees
        WHERE association_id = ?
      `)
      .bind(associationId)
      .first<any>();

    const employeeId = crypto.randomUUID();
    const employeeNumber = `EMP-${String(Number(countRow?.total || 0) + 1).padStart(4, "0")}`;

    await this.db
      .prepare(`
        INSERT INTO hr_employees (
          id,
          association_id,
          employee_number,
          first_name,
          last_name,
          display_name,
          email,
          phone,
          department_id,
          designation_id,
          employment_type_id,
          joining_date,
          status,
          country,
          created_at,
          updated_at
        )
        VALUES (
          ?,?,?,?,?,?,?,?,?,?,?,?,?,?,
          datetime('now'),
          datetime('now')
        )
      `)
      .bind(
        employeeId,
        associationId,
        employeeNumber,
        tracker.first_name,
        tracker.last_name || null,
        tracker.display_name,
        tracker.email || null,
        tracker.phone || null,
        tracker.department_id || null,
        tracker.designation_id || null,
        tracker.employment_type_id || null,
        tracker.joining_date || new Date().toISOString().slice(0, 10),
        "ACTIVE",
        "India"
      )
      .run();

    await this.db
      .prepare(`
        UPDATE hr_joining_tracker
        SET
          employee_id = ?,
          status = 'CONVERTED',
          updated_at = datetime('now')
        WHERE association_id = ?
        AND id = ?
      `)
      .bind(employeeId, associationId, id)
      .run();

    await this.db
      .prepare(`
        UPDATE hr_candidates
        SET status = 'JOINED',
            updated_at = datetime('now')
        WHERE association_id = ?
        AND id = ?
      `)
      .bind(associationId, tracker.candidate_id)
      .run();

    return {
      employee_id: employeeId,
      employee_number: employeeNumber,
    };
  }

  async delete(associationId: string, id: string) {
    await this.db
      .prepare(`
        DELETE FROM hr_joining_tracker
        WHERE association_id = ?
        AND id = ?
      `)
      .bind(associationId, id)
      .run();

    return true;
  }
}