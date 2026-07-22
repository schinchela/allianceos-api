export class TrainingService {
  constructor(private db: D1Database) {}

  async getDashboard(associationId: string) {
    const programs = await this.count("hr_training_programs", associationId);
    const sessions = await this.count("hr_training_sessions", associationId);
    const enrollments = await this.count("hr_training_enrollments", associationId);
    const completed = await this.count(
      "hr_training_enrollments",
      associationId,
      "status = 'COMPLETED'"
    );
    const certificates = await this.count("hr_training_certificates", associationId);

    return {
      programs,
      sessions,
      enrollments,
      completed,
      certificates,
    };
  }

  async listPrograms(associationId: string) {
    return this.db.prepare(`
      SELECT *
      FROM hr_training_programs
      WHERE association_id = ?
      ORDER BY created_at DESC
    `).bind(associationId).all();
  }

  async createProgram(associationId: string, body: any) {
    const id = crypto.randomUUID();

    await this.db.prepare(`
      INSERT INTO hr_training_programs (
        id, association_id, program_code, program_name, program_type,
        category, description, learning_objectives, duration_hours,
        delivery_mode, trainer_name, provider_name, is_mandatory,
        is_active, created_at, updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
    `).bind(
      id,
      associationId,
      body.program_code || null,
      body.program_name,
      body.program_type || "INTERNAL",
      body.category || null,
      body.description || null,
      body.learning_objectives || null,
      Number(body.duration_hours || 0),
      body.delivery_mode || "CLASSROOM",
      body.trainer_name || null,
      body.provider_name || null,
      body.is_mandatory ? 1 : 0,
      body.is_active === false ? 0 : 1
    ).run();

    return { id };
  }

  async listSessions(associationId: string) {
    return this.db.prepare(`
      SELECT s.*, p.program_name, p.program_code
      FROM hr_training_sessions s
      LEFT JOIN hr_training_programs p ON p.id = s.program_id
      WHERE s.association_id = ?
      ORDER BY s.session_date DESC
    `).bind(associationId).all();
  }

  async createSession(associationId: string, body: any) {
    const id = crypto.randomUUID();

    await this.db.prepare(`
      INSERT INTO hr_training_sessions (
        id, association_id, program_id, session_title, session_date,
        start_time, end_time, location, meeting_link, max_participants,
        status, created_at, updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
    `).bind(
      id,
      associationId,
      body.program_id,
      body.session_title,
      body.session_date,
      body.start_time || null,
      body.end_time || null,
      body.location || null,
      body.meeting_link || null,
      Number(body.max_participants || 0),
      body.status || "SCHEDULED"
    ).run();

    return { id };
  }

  async listEnrollments(associationId: string) {
    return this.db.prepare(`
      SELECT
        e.*,
        emp.employee_number,
        emp.display_name,
        p.program_name,
        s.session_title,
        s.session_date
      FROM hr_training_enrollments e
      LEFT JOIN hr_employees emp ON emp.id = e.employee_id
      LEFT JOIN hr_training_programs p ON p.id = e.program_id
      LEFT JOIN hr_training_sessions s ON s.id = e.session_id
      WHERE e.association_id = ?
      ORDER BY e.created_at DESC
    `).bind(associationId).all();
  }

  async createEnrollment(associationId: string, body: any) {
    const id = crypto.randomUUID();

    await this.db.prepare(`
      INSERT INTO hr_training_enrollments (
        id, association_id, program_id, session_id, employee_id,
        enrollment_source, status, assigned_by, assigned_at,
        completed_at, created_at, updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
    `).bind(
      id,
      associationId,
      body.program_id,
      body.session_id || null,
      body.employee_id,
      body.enrollment_source || "HR_ASSIGNED",
      body.status || "ENROLLED",
      body.assigned_by || null,
      body.assigned_at || new Date().toISOString(),
      body.status === "COMPLETED" ? new Date().toISOString() : null
    ).run();

    return { id };
  }

  async listAttendance(associationId: string) {
    return this.db.prepare(`
      SELECT
        a.*,
        emp.employee_number,
        emp.display_name,
        s.session_title,
        p.program_name
      FROM hr_training_attendance a
      LEFT JOIN hr_employees emp ON emp.id = a.employee_id
      LEFT JOIN hr_training_sessions s ON s.id = a.session_id
      LEFT JOIN hr_training_programs p ON p.id = s.program_id
      WHERE a.association_id = ?
      ORDER BY a.created_at DESC
    `).bind(associationId).all();
  }

  async createAttendance(associationId: string, body: any) {
    const id = crypto.randomUUID();

    await this.db.prepare(`
      INSERT INTO hr_training_attendance (
        id, association_id, session_id, enrollment_id, employee_id,
        attendance_status, attended_hours, remarks, marked_by,
        marked_at, created_at, updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
    `).bind(
      id,
      associationId,
      body.session_id,
      body.enrollment_id || null,
      body.employee_id,
      body.attendance_status || "PRESENT",
      Number(body.attended_hours || 0),
      body.remarks || null,
      body.marked_by || null,
      body.marked_at || new Date().toISOString()
    ).run();

    return { id };
  }

  async listFeedback(associationId: string) {
    return this.db.prepare(`
      SELECT
        f.*,
        emp.employee_number,
        emp.display_name,
        p.program_name,
        s.session_title
      FROM hr_training_feedback f
      LEFT JOIN hr_employees emp ON emp.id = f.employee_id
      LEFT JOIN hr_training_programs p ON p.id = f.program_id
      LEFT JOIN hr_training_sessions s ON s.id = f.session_id
      WHERE f.association_id = ?
      ORDER BY f.created_at DESC
    `).bind(associationId).all();
  }

  async createFeedback(associationId: string, body: any) {
    const id = crypto.randomUUID();

    await this.db.prepare(`
      INSERT INTO hr_training_feedback (
        id, association_id, program_id, session_id, employee_id,
        rating, feedback_text, trainer_feedback, improvement_suggestions,
        submitted_at, created_at, updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
    `).bind(
      id,
      associationId,
      body.program_id,
      body.session_id || null,
      body.employee_id,
      Number(body.rating || 0),
      body.feedback_text || null,
      body.trainer_feedback || null,
      body.improvement_suggestions || null,
      body.submitted_at || new Date().toISOString()
    ).run();

    return { id };
  }

  async listCertificates(associationId: string) {
    return this.db.prepare(`
      SELECT
        c.*,
        emp.employee_number,
        emp.display_name,
        p.program_name,
        s.session_title
      FROM hr_training_certificates c
      LEFT JOIN hr_employees emp ON emp.id = c.employee_id
      LEFT JOIN hr_training_programs p ON p.id = c.program_id
      LEFT JOIN hr_training_sessions s ON s.id = c.session_id
      WHERE c.association_id = ?
      ORDER BY c.created_at DESC
    `).bind(associationId).all();
  }

  async createCertificate(associationId: string, body: any) {
    const id = crypto.randomUUID();

    await this.db.prepare(`
      INSERT INTO hr_training_certificates (
        id, association_id, program_id, session_id, employee_id,
        certificate_number, certificate_name, issued_date, expiry_date,
        file_url, status, created_at, updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
    `).bind(
      id,
      associationId,
      body.program_id,
      body.session_id || null,
      body.employee_id,
      body.certificate_number || null,
      body.certificate_name,
      body.issued_date || null,
      body.expiry_date || null,
      body.file_url || null,
      body.status || "ISSUED"
    ).run();

    return { id };
  }

  private async count(table: string, associationId: string, extraWhere?: string) {
    const row = await this.db.prepare(`
      SELECT COUNT(*) AS count
      FROM ${table}
      WHERE association_id = ?
      ${extraWhere ? `AND ${extraWhere}` : ""}
    `).bind(associationId).first<any>();

    return Number(row?.count || 0);
  }
} 