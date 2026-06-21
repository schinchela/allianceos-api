export async function writeAttendanceAudit(
  db: D1Database,
  data: {
    association_id: string;
    attendance_record_id?: string | null;
    attendance_correction_id?: string | null;
    employee_id: string;
    action_type: string;
    old_value?: any;
    new_value?: any;
    remarks?: string | null;
    actor_id?: string | null;
  }
) {
  await db
    .prepare(`
      INSERT INTO hr_attendance_audit (
        id,
        association_id,
        attendance_record_id,
        attendance_correction_id,
        employee_id,
        action_type,
        old_value,
        new_value,
        remarks,
        actor_id,
        created_at
      )
      VALUES (
        ?,?,?,?,?,?,?,?,?,?,
        datetime('now')
      )
    `)
    .bind(
      crypto.randomUUID(),
      data.association_id,
      data.attendance_record_id || null,
      data.attendance_correction_id || null,
      data.employee_id,
      data.action_type,
      data.old_value ? JSON.stringify(data.old_value) : null,
      data.new_value ? JSON.stringify(data.new_value) : null,
      data.remarks || null,
      data.actor_id || null
    )
    .run();
}