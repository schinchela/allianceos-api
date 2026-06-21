import { Hono } from "hono";

type Bindings = {
  DB: D1Database;
};

const app = new Hono<{ Bindings: Bindings }>();

function getAssociationId(c: any) {
  return c.get("associationId") || "assoc_utkal_chamber";
}

app.get("/", async (c) => {
  const associationId = getAssociationId(c);

  const employeeId = c.req.query("employee_id");
  const attendanceRecordId = c.req.query("attendance_record_id");
  const attendanceCorrectionId = c.req.query("attendance_correction_id");

  let sql = `
    SELECT
      aa.*,
      e.employee_number,
      e.display_name,
      ar.attendance_date,
      ar.check_in_time,
      ar.check_out_time,
      ar.status AS attendance_status,
      ac.status AS correction_status
    FROM hr_attendance_audit aa
    LEFT JOIN hr_employees e ON e.id = aa.employee_id
    LEFT JOIN hr_attendance_records ar ON ar.id = aa.attendance_record_id
    LEFT JOIN hr_attendance_corrections ac ON ac.id = aa.attendance_correction_id
    WHERE aa.association_id = ?
  `;

  const params: any[] = [associationId];

  if (employeeId) {
    sql += ` AND aa.employee_id = ?`;
    params.push(employeeId);
  }

  if (attendanceRecordId) {
    sql += ` AND aa.attendance_record_id = ?`;
    params.push(attendanceRecordId);
  }

  if (attendanceCorrectionId) {
    sql += ` AND aa.attendance_correction_id = ?`;
    params.push(attendanceCorrectionId);
  }

  sql += ` ORDER BY aa.created_at DESC LIMIT 100`;

  const rows = await c.env.DB.prepare(sql).bind(...params).all();

  return c.json({
    success: true,
    data: rows.results || [],
  });
});

export default app;