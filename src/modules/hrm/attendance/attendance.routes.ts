import { Hono } from "hono";
import { writeAttendanceAudit } from "./attendanceAudit";

type Bindings = {
  DB: D1Database;
};

const app = new Hono<{ Bindings: Bindings }>();

function getAssociationId(c: any) {
  return c.get("associationId") || "assoc_utkal_chamber";
}

function minutesFromTime(value?: string | null) {
  if (!value) return null;

  const [hh, mm] = String(value).split(":").map(Number);

  if (Number.isNaN(hh) || Number.isNaN(mm)) return null;

  return hh * 60 + mm;
}

function calculateHours(checkIn?: string, checkOut?: string) {
  if (!checkIn || !checkOut) return null;

  const startMinutes = minutesFromTime(checkIn);
  let endMinutes = minutesFromTime(checkOut);

  if (startMinutes === null || endMinutes === null) return null;

  if (endMinutes <= startMinutes) {
    endMinutes += 24 * 60;
  }

  const diffMinutes = endMinutes - startMinutes;

  return Math.round((diffMinutes / 60) * 100) / 100;
}

async function getActiveAttendanceRule(db: D1Database, associationId: string) {
  return db
    .prepare(`
      SELECT *
      FROM hr_attendance_rules
      WHERE association_id = ?
      AND is_active = 1
      ORDER BY updated_at DESC
      LIMIT 1
    `)
    .bind(associationId)
    .first<any>();
}

async function getEmployeeShift(
  db: D1Database,
  associationId: string,
  employeeId: string,
  attendanceDate: string
) {
  return db
    .prepare(`
      SELECT
        es.*,
        s.shift_code,
        s.shift_name,
        s.shift_type,
        s.start_time,
        s.end_time,
        s.grace_minutes,
        s.full_day_minutes,
        s.half_day_after_minutes
      FROM hr_employee_shifts es
      LEFT JOIN hr_shifts s ON s.id = es.shift_id
      WHERE es.association_id = ?
      AND es.employee_id = ?
      AND es.is_active = 1
      AND date(es.effective_from) <= date(?)
      AND (
        es.effective_to IS NULL
        OR es.effective_to = ''
        OR date(es.effective_to) >= date(?)
      )
      ORDER BY es.is_primary DESC, es.effective_from DESC
      LIMIT 1
    `)
    .bind(associationId, employeeId, attendanceDate, attendanceDate)
    .first<any>();
}

async function getShiftSessions(
  db: D1Database,
  associationId: string,
  shiftId: string
) {
  const rows = await db
    .prepare(`
      SELECT *
      FROM hr_shift_sessions
      WHERE association_id = ?
      AND shift_id = ?
      AND is_active = 1
      ORDER BY session_number
    `)
    .bind(associationId, shiftId)
    .all();

  return (rows.results || []) as any[];
}

async function calculateAttendance(
  db: D1Database,
  associationId: string,
  body: any
) {
  const checkIn = body.check_in_time || null;
  const checkOut = body.check_out_time || null;

  const manualStatus = body.status;
  const manualWorkingHours = body.working_hours;
  const manualLateMinutes = body.late_minutes;

  const workingHours =
    manualWorkingHours ?? calculateHours(checkIn, checkOut);

  const rule = await getActiveAttendanceRule(db, associationId);

  const employeeShift = await getEmployeeShift(
    db,
    associationId,
    body.employee_id,
    body.attendance_date
  );

  const sessions = employeeShift?.shift_id
    ? await getShiftSessions(db, associationId, employeeShift.shift_id)
    : [];

  const firstSession = sessions[0];

  const shiftStart =
    firstSession?.start_time ||
    employeeShift?.start_time ||
    null;

  const graceMinutes = Number(employeeShift?.grace_minutes || 0);

  const halfDayAfterMinutes = Number(
    employeeShift?.half_day_after_minutes || 240
  );

  let lateMinutes = Number(manualLateMinutes || 0);

  if (checkIn && shiftStart) {
    const checkInMinutes = minutesFromTime(checkIn);
    const shiftStartMinutes = minutesFromTime(shiftStart);

    if (checkInMinutes !== null && shiftStartMinutes !== null) {
      const rawLate = checkInMinutes - shiftStartMinutes;
      lateMinutes = rawLate > graceMinutes ? rawLate - graceMinutes : 0;
    }
  }

  let status = manualStatus || "PRESENT";

  if (!manualStatus) {
    if (!checkIn && rule?.mark_absent_if_no_checkin === 1) {
      status = "ABSENT";
    } else if (
      checkIn &&
      rule?.auto_half_day_enabled === 1 &&
      lateMinutes >= halfDayAfterMinutes
    ) {
      status = "HALF_DAY";
    } else if (checkIn) {
      status = "PRESENT";
    }
  }

  return {
    status,
    workingHours,
    lateMinutes,
    shift_id: employeeShift?.shift_id || null,
    shift_name: employeeShift?.shift_name || null,
    shift_type: employeeShift?.shift_type || null,
  };
}

app.get("/", async (c) => {
  const associationId = getAssociationId(c);

  const date = c.req.query("date");
  const employeeId = c.req.query("employee_id");

  let sql = `
    SELECT
      a.*,
      e.employee_number,
      e.display_name,
      d.department_name,
      g.designation_name,
      (
        SELECT ac.status
        FROM hr_attendance_corrections ac
        WHERE ac.attendance_record_id = a.id
        AND ac.association_id = a.association_id
        ORDER BY ac.requested_at DESC
        LIMIT 1
      ) AS latest_correction_status,
      (
        SELECT ac.id
        FROM hr_attendance_corrections ac
        WHERE ac.attendance_record_id = a.id
        AND ac.association_id = a.association_id
        ORDER BY ac.requested_at DESC
        LIMIT 1
      ) AS latest_correction_id
    FROM hr_attendance_records a
    LEFT JOIN hr_employees e ON e.id = a.employee_id
    LEFT JOIN hr_departments d ON d.id = e.department_id
    LEFT JOIN hr_designations g ON g.id = e.designation_id
    WHERE a.association_id = ?
  `;

  const params: any[] = [associationId];

  if (date) {
    sql += ` AND a.attendance_date = ?`;
    params.push(date);
  }

  if (employeeId) {
    sql += ` AND a.employee_id = ?`;
    params.push(employeeId);
  }

  sql += ` ORDER BY a.attendance_date DESC, e.display_name ASC`;

  const rows = await c.env.DB.prepare(sql).bind(...params).all();

  return c.json({
    success: true,
    data: rows.results || [],
  });
});

app.post("/", async (c) => {
  const associationId = getAssociationId(c);
  const body = await c.req.json<any>();

  if (!body.employee_id) {
    return c.json(
      { success: false, error: { message: "Employee is required" } },
      400
    );
  }

  if (!body.attendance_date) {
    return c.json(
      { success: false, error: { message: "Attendance date is required" } },
      400
    );
  }

  const id = crypto.randomUUID();

  const calculated = await calculateAttendance(c.env.DB, associationId, body);

  await c.env.DB
    .prepare(`
      INSERT INTO hr_attendance_records (
        id,
        association_id,
        employee_id,
        attendance_date,
        status,
        check_in_time,
        check_out_time,
        source,
        device_id,
        device_name,
        external_log_id,
        working_hours,
        late_minutes,
        remarks,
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
      id,
      associationId,
      body.employee_id,
      body.attendance_date,
      calculated.status,
      body.check_in_time || null,
      body.check_out_time || null,
      body.source || "MANUAL",
      body.device_id || null,
      body.device_name || null,
      body.external_log_id || null,
      calculated.workingHours,
      calculated.lateMinutes,
      body.remarks || null
    )
    .run();

  await writeAttendanceAudit(c.env.DB, {
    association_id: associationId,
    attendance_record_id: id,
    employee_id: body.employee_id,
    action_type: "ATTENDANCE_CREATED",
    new_value: {
      attendance_date: body.attendance_date,
      status: calculated.status,
      check_in_time: body.check_in_time || null,
      check_out_time: body.check_out_time || null,
      working_hours: calculated.workingHours,
      late_minutes: calculated.lateMinutes,
      source: body.source || "MANUAL",
    },
    remarks: body.remarks || "Attendance created",
  });

  return c.json({
    success: true,
    data: {
      id,
      status: calculated.status,
      working_hours: calculated.workingHours,
      late_minutes: calculated.lateMinutes,
      shift_id: calculated.shift_id,
      shift_name: calculated.shift_name,
      shift_type: calculated.shift_type,
    },
  });
});

app.put("/:id", async (c) => {
  const associationId = getAssociationId(c);
  const id = c.req.param("id");
  const body = await c.req.json<any>();

  const oldRecord = await c.env.DB
    .prepare(`
      SELECT *
      FROM hr_attendance_records
      WHERE id = ?
      AND association_id = ?
      LIMIT 1
    `)
    .bind(id, associationId)
    .first<any>();

  const calculated = await calculateAttendance(c.env.DB, associationId, body);

  await c.env.DB
    .prepare(`
      UPDATE hr_attendance_records
      SET
        employee_id = ?,
        attendance_date = ?,
        status = ?,
        check_in_time = ?,
        check_out_time = ?,
        source = ?,
        device_id = ?,
        device_name = ?,
        external_log_id = ?,
        working_hours = ?,
        late_minutes = ?,
        remarks = ?,
        updated_at = datetime('now')
      WHERE id = ?
      AND association_id = ?
    `)
    .bind(
      body.employee_id,
      body.attendance_date,
      calculated.status,
      body.check_in_time || null,
      body.check_out_time || null,
      body.source || "MANUAL",
      body.device_id || null,
      body.device_name || null,
      body.external_log_id || null,
      calculated.workingHours,
      calculated.lateMinutes,
      body.remarks || null,
      id,
      associationId
    )
    .run();

  if (oldRecord) {
    await writeAttendanceAudit(c.env.DB, {
      association_id: associationId,
      attendance_record_id: id,
      employee_id: body.employee_id,
      action_type: "ATTENDANCE_UPDATED",
      old_value: oldRecord,
      new_value: {
        employee_id: body.employee_id,
        attendance_date: body.attendance_date,
        status: calculated.status,
        check_in_time: body.check_in_time || null,
        check_out_time: body.check_out_time || null,
        working_hours: calculated.workingHours,
        late_minutes: calculated.lateMinutes,
        source: body.source || "MANUAL",
      },
      remarks: body.remarks || "Attendance updated",
    });
  }

  return c.json({
    success: true,
    data: {
      id,
      status: calculated.status,
      working_hours: calculated.workingHours,
      late_minutes: calculated.lateMinutes,
      shift_id: calculated.shift_id,
      shift_name: calculated.shift_name,
      shift_type: calculated.shift_type,
    },
  });
});

app.delete("/:id", async (c) => {
  const associationId = getAssociationId(c);
  const id = c.req.param("id");

  const oldRecord = await c.env.DB
    .prepare(`
      SELECT *
      FROM hr_attendance_records
      WHERE id = ?
      AND association_id = ?
      LIMIT 1
    `)
    .bind(id, associationId)
    .first<any>();

  await c.env.DB
    .prepare(`
      DELETE FROM hr_attendance_records
      WHERE id = ?
      AND association_id = ?
    `)
    .bind(id, associationId)
    .run();

  if (oldRecord) {
    await writeAttendanceAudit(c.env.DB, {
      association_id: associationId,
      attendance_record_id: id,
      employee_id: oldRecord.employee_id,
      action_type: "ATTENDANCE_DELETED",
      old_value: oldRecord,
      remarks: "Attendance deleted",
    });
  }

  return c.json({
    success: true,
    data: { id },
  });
});

app.get("/summary/today", async (c) => {
  const associationId = getAssociationId(c);
  const today = new Date().toISOString().slice(0, 10);

  const employees = await c.env.DB
    .prepare(`
      SELECT COUNT(*) AS total
      FROM hr_employees
      WHERE association_id = ?
      AND status = 'ACTIVE'
    `)
    .bind(associationId)
    .first<any>();

  const attendance = await c.env.DB
    .prepare(`
      SELECT
        SUM(CASE WHEN status = 'PRESENT' THEN 1 ELSE 0 END) AS present,
        SUM(CASE WHEN status = 'ABSENT' THEN 1 ELSE 0 END) AS absent,
        SUM(CASE WHEN status = 'HALF_DAY' THEN 1 ELSE 0 END) AS half_day,
        SUM(CASE WHEN status = 'LEAVE' THEN 1 ELSE 0 END) AS leave_count,
        SUM(CASE WHEN late_minutes > 0 THEN 1 ELSE 0 END) AS late_count
      FROM hr_attendance_records
      WHERE association_id = ?
      AND attendance_date = ?
    `)
    .bind(associationId, today)
    .first<any>();

  return c.json({
    success: true,
    data: {
      date: today,
      total_employees: Number(employees?.total || 0),
      present: Number(attendance?.present || 0),
      absent: Number(attendance?.absent || 0),
      half_day: Number(attendance?.half_day || 0),
      on_leave: Number(attendance?.leave_count || 0),
      late: Number(attendance?.late_count || 0),
    },
  });
});

export default app;