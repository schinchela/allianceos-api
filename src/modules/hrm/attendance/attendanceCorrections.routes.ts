import { Hono } from "hono";
import { writeAttendanceAudit } from "./attendanceAudit";
import { ApprovalEngineService } from "../../administration/approval-engine/approvalEngine.service";

type Bindings = {
  DB: D1Database;
};

const app = new Hono<{ Bindings: Bindings }>();

function getAssociationId(c: any) {
  return c.get("associationId") || "assoc_utkal_chamber";
}

async function createAttendanceCorrectionApprovalRequest(
  db: D1Database,
  input: {
    associationId: string;
    correctionId: string;
    attendanceRecordId: string;
    employeeId: string;
    employeeName?: string | null;
    employeeNumber?: string | null;
    attendanceDate?: string | null;
    requestedAttendanceDate?: string | null;
    requestedCheckInTime?: string | null;
    requestedCheckOutTime?: string | null;
    reason?: string | null;
    requestedBy?: string | null;
  }
) {
  const existing = await db
    .prepare(
      `
      SELECT id
      FROM approval_engine_requests
      WHERE association_id = ?
        AND module_key = 'HRM'
        AND entity_type = 'ATTENDANCE_CORRECTION'
        AND entity_id = ?
        AND status IN ('PENDING', 'IN_PROGRESS')
      LIMIT 1
      `
    )
    .bind(input.associationId, input.correctionId)
    .first<any>();

  if (existing) return existing;

  const approvalEngine = new ApprovalEngineService(db);

  try {
    return await approvalEngine.createRequestFromPolicy(input.associationId, {
      module_key: "HRM",
      entity_type: "ATTENDANCE_CORRECTION",
      entity_id: input.correctionId,
      title: `Attendance Correction: ${input.employeeName || "Employee"}`,
      description: `Correction requested for ${
        input.requestedAttendanceDate || input.attendanceDate || "attendance record"
      }`,
      requested_by: input.requestedBy || input.employeeId,
      priority: "NORMAL",
      source_payload_json: JSON.stringify({
        correction_id: input.correctionId,
        attendance_record_id: input.attendanceRecordId,
        employee_id: input.employeeId,
        employee_name: input.employeeName || null,
        employee_number: input.employeeNumber || null,
        original_attendance_date: input.attendanceDate || null,
        requested_attendance_date: input.requestedAttendanceDate || null,
        requested_check_in_time: input.requestedCheckInTime || null,
        requested_check_out_time: input.requestedCheckOutTime || null,
        reason: input.reason || null,
      }),
    });
  } catch (error: any) {
    console.warn(
      "Attendance correction approval request not created:",
      error?.message
    );
    return null;
  }
}

app.get("/", async (c) => {
  const associationId = getAssociationId(c);
  const employeeId = c.req.query("employee_id");

  let sql = `
    SELECT
      ac.*,
      e.employee_number,
      e.display_name,
      a.attendance_date AS current_attendance_date,
      a.check_in_time AS current_check_in_time,
      a.check_out_time AS current_check_out_time,
      a.status AS current_status,
      (
        SELECT aer.id
        FROM approval_engine_requests aer
        WHERE aer.association_id = ac.association_id
          AND aer.module_key = 'HRM'
          AND aer.entity_type = 'ATTENDANCE_CORRECTION'
          AND aer.entity_id = ac.id
        ORDER BY aer.created_at DESC
        LIMIT 1
      ) AS approval_request_id
    FROM hr_attendance_corrections ac
    LEFT JOIN hr_employees e ON e.id = ac.employee_id
    LEFT JOIN hr_attendance_records a ON a.id = ac.attendance_record_id
    WHERE ac.association_id = ?
  `;

  const params: any[] = [associationId];

  if (employeeId) {
    sql += ` AND ac.employee_id = ?`;
    params.push(employeeId);
  }

  sql += ` ORDER BY ac.requested_at DESC`;

  const rows = await c.env.DB.prepare(sql).bind(...params).all();

  return c.json({
    success: true,
    data: rows.results || [],
  });
});

app.post("/", async (c) => {
  const associationId = getAssociationId(c);
  const body = await c.req.json<any>();

  if (!body.attendance_record_id) {
    return c.json(
      { success: false, error: { message: "Attendance record is required" } },
      400
    );
  }

  const attendance = await c.env.DB
    .prepare(
      `
      SELECT *
      FROM hr_attendance_records
      WHERE id = ?
        AND association_id = ?
      LIMIT 1
      `
    )
    .bind(body.attendance_record_id, associationId)
    .first<any>();

  if (!attendance) {
    return c.json(
      { success: false, error: { message: "Attendance record not found" } },
      404
    );
  }

  const employee = await c.env.DB
    .prepare(
      `
      SELECT display_name, employee_number
      FROM hr_employees
      WHERE id = ?
        AND association_id = ?
      LIMIT 1
      `
    )
    .bind(attendance.employee_id, associationId)
    .first<any>();

  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  const requestedAttendanceDate =
    body.requested_attendance_date || attendance.attendance_date;

  const requestedCheckInTime =
    body.requested_check_in_time || attendance.check_in_time || null;

  const requestedCheckOutTime =
    body.requested_check_out_time || attendance.check_out_time || null;

  await c.env.DB
    .prepare(
      `
      INSERT INTO hr_attendance_corrections (
        id,
        association_id,
        attendance_record_id,
        employee_id,
        requested_attendance_date,
        requested_check_in_time,
        requested_check_out_time,
        requested_source,
        reason,
        status,
        requested_by,
        requested_at,
        approved_by,
        approved_at,
        rejection_reason,
        created_at,
        updated_at
      )
      VALUES (
        ?,?,?,?,?,?,?,?,?,?,?,?,
        ?,?,?,datetime('now'),datetime('now')
      )
      `
    )
    .bind(
      id,
      associationId,
      body.attendance_record_id,
      attendance.employee_id,
      requestedAttendanceDate,
      requestedCheckInTime,
      requestedCheckOutTime,
      body.requested_source || "MANUAL_CORRECTION",
      body.reason || null,
      "PENDING",
      body.requested_by || attendance.employee_id,
      now,
      null,
      null,
      null
    )
    .run();

  await writeAttendanceAudit(c.env.DB, {
    association_id: associationId,
    attendance_record_id: body.attendance_record_id,
    attendance_correction_id: id,
    employee_id: attendance.employee_id,
    action_type: "CORRECTION_REQUESTED",
    old_value: {
      attendance_date: attendance.attendance_date,
      check_in_time: attendance.check_in_time,
      check_out_time: attendance.check_out_time,
      status: attendance.status,
      working_hours: attendance.working_hours,
      late_minutes: attendance.late_minutes,
      source: attendance.source,
    },
    new_value: {
      attendance_date: requestedAttendanceDate,
      check_in_time: requestedCheckInTime,
      check_out_time: requestedCheckOutTime,
      source: body.requested_source || "MANUAL_CORRECTION",
    },
    remarks: body.reason || "Attendance correction requested",
    actor_id: body.requested_by || attendance.employee_id,
  });

  const approval = await createAttendanceCorrectionApprovalRequest(c.env.DB, {
    associationId,
    correctionId: id,
    attendanceRecordId: body.attendance_record_id,
    employeeId: attendance.employee_id,
    employeeName: employee?.display_name || null,
    employeeNumber: employee?.employee_number || null,
    attendanceDate: attendance.attendance_date || null,
    requestedAttendanceDate,
    requestedCheckInTime,
    requestedCheckOutTime,
    reason: body.reason || null,
    requestedBy: body.requested_by || attendance.employee_id,
  });

  return c.json({
    success: true,
    data: {
      id,
      approval_request_id: approval?.id || null,
    },
  });
});

app.delete("/:id", async (c) => {
  const associationId = getAssociationId(c);
  const id = c.req.param("id");

  const oldCorrection = await c.env.DB
    .prepare(
      `
      SELECT *
      FROM hr_attendance_corrections
      WHERE id = ?
        AND association_id = ?
        AND status = 'PENDING'
      LIMIT 1
      `
    )
    .bind(id, associationId)
    .first<any>();

  await c.env.DB
    .prepare(
      `
      DELETE FROM hr_attendance_corrections
      WHERE id = ?
        AND association_id = ?
        AND status = 'PENDING'
      `
    )
    .bind(id, associationId)
    .run();

  if (oldCorrection) {
    await writeAttendanceAudit(c.env.DB, {
      association_id: associationId,
      attendance_record_id: oldCorrection.attendance_record_id,
      attendance_correction_id: oldCorrection.id,
      employee_id: oldCorrection.employee_id,
      action_type: "CORRECTION_REJECTED",
      old_value: oldCorrection,
      remarks: "Pending attendance correction deleted",
    });
  }

  return c.json({
    success: true,
    data: { id },
  });
});

export default app;