export class HREmployeeExitsService {
  constructor(private db: D1Database) {}

  async list(associationId: string) {
    const result = await this.db
      .prepare(`
        SELECT
          ex.*,
          e.employee_number,
          e.display_name,
          e.email,
          e.phone,
          d.department_name,
          g.designation_name
        FROM hr_employee_exits ex
        JOIN hr_employees e
          ON e.id = ex.employee_id
          AND e.association_id = ex.association_id
        LEFT JOIN hr_departments d
          ON d.id = e.department_id
        LEFT JOIN hr_designations g
          ON g.id = e.designation_id
        WHERE ex.association_id = ?
        ORDER BY ex.created_at DESC
      `)
      .bind(associationId)
      .all();

    return result.results || [];
  }

  async listByEmployee(associationId: string, employeeId: string) {
    const result = await this.db
      .prepare(`
        SELECT *
        FROM hr_employee_exits
        WHERE association_id = ?
        AND employee_id = ?
        ORDER BY created_at DESC
      `)
      .bind(associationId, employeeId)
      .all();

    return result.results || [];
  }

  async getById(associationId: string, id: string) {
    return this.db
      .prepare(`
        SELECT
          ex.*,
          e.employee_number,
          e.display_name,
          d.department_name,
          g.designation_name
        FROM hr_employee_exits ex
        JOIN hr_employees e
          ON e.id = ex.employee_id
          AND e.association_id = ex.association_id
        LEFT JOIN hr_departments d
          ON d.id = e.department_id
        LEFT JOIN hr_designations g
          ON g.id = e.designation_id
        WHERE ex.association_id = ?
        AND ex.id = ?
        LIMIT 1
      `)
      .bind(associationId, id)
      .first<any>();
  }

  async create(associationId: string, payload: any) {
    const id = crypto.randomUUID();

    await this.db
      .prepare(`
        INSERT INTO hr_employee_exits (
          id,
          association_id,
          employee_id,
          exit_type,
          exit_reason,
          resignation_date,
          last_working_date,
          notice_period_days,
          status,
          manager_clearance_status,
          hr_clearance_status,
          asset_clearance_status,
          document_clearance_status,
          payroll_clearance_status,
          exit_interview_notes,
          clearance_notes,
          created_at,
          updated_at
        )
        VALUES (
          ?,?,?,?,?,?,?,?,
          ?,?,?,?,?,?,?,?,
          datetime('now'),
          datetime('now')
        )
      `)
      .bind(
        id,
        associationId,
        payload.employee_id,
        payload.exit_type,
        payload.exit_reason || null,
        payload.resignation_date || null,
        payload.last_working_date || null,
        Number(payload.notice_period_days || 0),
        payload.status || "DRAFT",
        payload.manager_clearance_status || "PENDING",
        payload.hr_clearance_status || "PENDING",
        payload.asset_clearance_status || "PENDING",
        payload.document_clearance_status || "PENDING",
        payload.payroll_clearance_status || "PENDING",
        payload.exit_interview_notes || null,
        payload.clearance_notes || null
      )
      .run();

    return { id };
  }

  async update(associationId: string, id: string, payload: any) {
    await this.db
      .prepare(`
        UPDATE hr_employee_exits
        SET
          employee_id = ?,
          exit_type = ?,
          exit_reason = ?,
          resignation_date = ?,
          last_working_date = ?,
          notice_period_days = ?,
          status = ?,
          manager_clearance_status = ?,
          hr_clearance_status = ?,
          asset_clearance_status = ?,
          document_clearance_status = ?,
          payroll_clearance_status = ?,
          exit_interview_notes = ?,
          clearance_notes = ?,
          updated_at = datetime('now')
        WHERE association_id = ?
        AND id = ?
      `)
      .bind(
        payload.employee_id,
        payload.exit_type,
        payload.exit_reason || null,
        payload.resignation_date || null,
        payload.last_working_date || null,
        Number(payload.notice_period_days || 0),
        payload.status || "DRAFT",
        payload.manager_clearance_status || "PENDING",
        payload.hr_clearance_status || "PENDING",
        payload.asset_clearance_status || "PENDING",
        payload.document_clearance_status || "PENDING",
        payload.payroll_clearance_status || "PENDING",
        payload.exit_interview_notes || null,
        payload.clearance_notes || null,
        associationId,
        id
      )
      .run();

    return { id };
  }

  async changeStatus(
    associationId: string,
    id: string,
    status: string,
    actorId?: string | null
  ) {
    await this.db
      .prepare(`
        UPDATE hr_employee_exits
        SET
          status = ?,
          approved_by = CASE WHEN ? = 'APPROVED' THEN ? ELSE approved_by END,
          approved_at = CASE WHEN ? = 'APPROVED' THEN datetime('now') ELSE approved_at END,
          updated_at = datetime('now')
        WHERE association_id = ?
        AND id = ?
      `)
      .bind(status, status, actorId || null, status, associationId, id)
      .run();

    if (status === "COMPLETED") {
  const row = await this.getById(associationId, id);

  if (!row) {
    throw new Error("Exit record not found.");
  }

  const clearances = [
    row.manager_clearance_status,
    row.hr_clearance_status,
    row.asset_clearance_status,
    row.document_clearance_status,
    row.payroll_clearance_status,
  ];

  if (clearances.some((x) => x !== "CLEARED")) {
    throw new Error(
      "All clearances must be completed before exit can be marked completed."
    );
  }

  if (row?.employee_id) {
    await this.db
      .prepare(`
        UPDATE hr_employees
        SET status = 'EXITED',
            updated_at = datetime('now')
        WHERE association_id = ?
        AND id = ?
      `)
      .bind(associationId, row.employee_id)
      .run();
  }
}

    return { id, status };
  }

  async delete(associationId: string, id: string) {
    await this.db
      .prepare(`
        DELETE FROM hr_employee_exits
        WHERE association_id = ?
        AND id = ?
      `)
      .bind(associationId, id)
      .run();

    return true;
  }
}