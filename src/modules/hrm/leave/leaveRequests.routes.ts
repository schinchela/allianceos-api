import { Hono } from "hono";
import { ApprovalEngineService } from "../../administration/approval-engine/approvalEngine.service";

type Bindings = {
  DB: D1Database;
};

const app = new Hono<{ Bindings: Bindings }>();

function getAssociationId(c: any) {
  return c.get("associationId") || "assoc_utkal_chamber";
}

function calculateDays(startDate: string, endDate: string) {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const diff = end.getTime() - start.getTime();

  if (diff < 0) return 1;

  return Math.floor(diff / (1000 * 60 * 60 * 24)) + 1;
}

function calculateLeaveDays(
  startDate: string,
  endDate: string,
  durationType?: string
) {
  if (durationType === "FIRST_HALF" || durationType === "SECOND_HALF") {
    return 0.5;
  }

  return calculateDays(startDate, endDate);
}

async function createLeaveApprovalRequest(
  db: D1Database,
  input: {
    associationId: string;
    leaveRequestId: string;
    employeeId: string;
    employeeName?: string | null;
    employeeNumber?: string | null;
    leaveName?: string | null;
    durationType: string;
    startDate: string;
    endDate: string;
    totalDays: number;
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
        AND entity_type = 'LEAVE_REQUEST'
        AND entity_id = ?
        AND status IN ('PENDING', 'IN_PROGRESS')
      LIMIT 1
      `
    )
    .bind(input.associationId, input.leaveRequestId)
    .first<any>();

  if (existing) return existing;

  const approvalEngine = new ApprovalEngineService(db);

  try {
    return await approvalEngine.createRequestFromPolicy(input.associationId, {
      module_key: "HRM",
      entity_type: "LEAVE_REQUEST",
      entity_id: input.leaveRequestId,
      title: `Leave Request: ${input.employeeName || "Employee"}`,
      description: `${input.leaveName || "Leave"} · ${input.durationType} · ${
        input.startDate
      } to ${input.endDate}`,
      requested_by: input.requestedBy || input.employeeId,
      priority: "NORMAL",
      source_payload_json: JSON.stringify({
        leave_request_id: input.leaveRequestId,
        employee_id: input.employeeId,
        employee_name: input.employeeName || null,
        employee_number: input.employeeNumber || null,
        leave_name: input.leaveName || null,
        duration_type: input.durationType,
        start_date: input.startDate,
        end_date: input.endDate,
        total_days: input.totalDays,
        reason: input.reason || null,
      }),
    });
  } catch (error: any) {
    console.warn("Leave approval request not created:", error?.message);
    return null;
  }
}

app.get("/", async (c) => {
  const associationId = getAssociationId(c);

  const rows = await c.env.DB
    .prepare(
      `
      SELECT
        lr.*,
        e.employee_number,
        e.display_name,
        d.department_name,
        g.designation_name,
        lt.leave_code,
        lt.leave_name,
        approver.display_name AS approver_name,
        (
          SELECT aer.id
          FROM approval_engine_requests aer
          WHERE aer.association_id = lr.association_id
            AND aer.module_key = 'HRM'
            AND aer.entity_type = 'LEAVE_REQUEST'
            AND aer.entity_id = lr.id
          ORDER BY aer.created_at DESC
          LIMIT 1
        ) AS approval_request_id
      FROM hr_leave_requests lr
      LEFT JOIN hr_employees e ON e.id = lr.employee_id
      LEFT JOIN hr_departments d ON d.id = e.department_id
      LEFT JOIN hr_designations g ON g.id = e.designation_id
      LEFT JOIN hr_leave_types lt ON lt.id = lr.leave_type_id
      LEFT JOIN hr_employees approver ON approver.id = lr.approved_by
      WHERE lr.association_id = ?
      ORDER BY lr.created_at DESC
      `
    )
    .bind(associationId)
    .all();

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

  if (!body.leave_type_id) {
    return c.json(
      { success: false, error: { message: "Leave type is required" } },
      400
    );
  }

  if (!body.start_date || !body.end_date) {
    return c.json(
      {
        success: false,
        error: { message: "Start date and end date are required" },
      },
      400
    );
  }

  const durationType = body.leave_duration_type || "FULL_DAY";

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
    .bind(body.employee_id, associationId)
    .first<any>();

  const leaveType = await c.env.DB
    .prepare(
      `
      SELECT leave_name
      FROM hr_leave_types
      WHERE id = ?
        AND association_id = ?
      LIMIT 1
      `
    )
    .bind(body.leave_type_id, associationId)
    .first<any>();

  const id = crypto.randomUUID();

  const totalDays =
    body.total_days ||
    calculateLeaveDays(body.start_date, body.end_date, durationType);

  await c.env.DB
    .prepare(
      `
      INSERT INTO hr_leave_requests (
        id,
        association_id,
        employee_id,
        leave_type_id,
        start_date,
        end_date,
        total_days,
        leave_duration_type,
        reason,
        status,
        approved_by,
        approved_at,
        rejection_reason,
        created_at,
        updated_at
      )
      VALUES (
        ?,?,?,?,?,?,?,?,?,?,?,?,?,datetime('now'),datetime('now')
      )
      `
    )
    .bind(
      id,
      associationId,
      body.employee_id,
      body.leave_type_id,
      body.start_date,
      body.end_date,
      Number(totalDays),
      durationType,
      body.reason || null,
      "PENDING",
      null,
      null,
      null
    )
    .run();

  const approval = await createLeaveApprovalRequest(c.env.DB, {
    associationId,
    leaveRequestId: id,
    employeeId: body.employee_id,
    employeeName: employee?.display_name || null,
    employeeNumber: employee?.employee_number || null,
    leaveName: leaveType?.leave_name || null,
    durationType,
    startDate: body.start_date,
    endDate: body.end_date,
    totalDays: Number(totalDays),
    reason: body.reason || null,
    requestedBy: body.employee_id,
  });

  return c.json({
    success: true,
    data: {
      id,
      approval_request_id: approval?.id || null,
    },
  });
});

app.put("/:id", async (c) => {
  const associationId = getAssociationId(c);
  const id = c.req.param("id");
  const body = await c.req.json<any>();

  const durationType = body.leave_duration_type || "FULL_DAY";

  const totalDays =
    body.total_days ||
    calculateLeaveDays(body.start_date, body.end_date, durationType);

  await c.env.DB
    .prepare(
      `
      UPDATE hr_leave_requests
      SET
        employee_id = ?,
        leave_type_id = ?,
        start_date = ?,
        end_date = ?,
        total_days = ?,
        leave_duration_type = ?,
        reason = ?,
        status = ?,
        approved_by = ?,
        approved_at = ?,
        rejection_reason = ?,
        updated_at = datetime('now')
      WHERE id = ?
        AND association_id = ?
      `
    )
    .bind(
      body.employee_id,
      body.leave_type_id,
      body.start_date,
      body.end_date,
      Number(totalDays),
      durationType,
      body.reason || null,
      body.status || "PENDING",
      body.approved_by || null,
      body.approved_at || null,
      body.rejection_reason || null,
      id,
      associationId
    )
    .run();

  return c.json({
    success: true,
    data: { id },
  });
});

app.patch("/:id/status", async (c) => {
  const associationId = getAssociationId(c);
  const id = c.req.param("id");
  const body = await c.req.json<any>();

  const status = body.status || "PENDING";

  await c.env.DB
    .prepare(
      `
      UPDATE hr_leave_requests
      SET
        status = ?,
        approved_by = ?,
        approved_at = ?,
        rejection_reason = ?,
        updated_at = datetime('now')
      WHERE id = ?
        AND association_id = ?
      `
    )
    .bind(
      status,
      body.approved_by || null,
      status === "APPROVED" ? new Date().toISOString() : null,
      body.rejection_reason || null,
      id,
      associationId
    )
    .run();

  const approval = await c.env.DB
    .prepare(
      `
      SELECT id
      FROM approval_engine_requests
      WHERE association_id = ?
        AND module_key = 'HRM'
        AND entity_type = 'LEAVE_REQUEST'
        AND entity_id = ?
      ORDER BY created_at DESC
      LIMIT 1
      `
    )
    .bind(associationId, id)
    .first<any>();

  if (approval?.id) {
    await c.env.DB
      .prepare(
        `
        INSERT INTO approval_engine_history (
          id,
          association_id,
          approval_request_id,
          approval_step_id,
          action,
          action_by,
          action_at,
          remarks,
          metadata_json,
          created_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
        `
      )
      .bind(
        crypto.randomUUID(),
        associationId,
        approval.id,
        null,
        status,
        body.approved_by || body.actor_id || null,
        new Date().toISOString(),
        body.rejection_reason || body.remarks || null,
        JSON.stringify({
          source: "hr_leave_request_status_update",
          leave_request_id: id,
        })
      )
      .run();

    await c.env.DB
      .prepare(
        `
        INSERT INTO administration_audit_log (
          id,
          association_id,
          module_key,
          entity_type,
          entity_id,
          action,
          action_label,
          actor_id,
          before_json,
          after_json,
          metadata_json,
          remarks,
          created_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
        `
      )
      .bind(
        crypto.randomUUID(),
        associationId,
        "HRM",
        "LEAVE_REQUEST",
        id,
        status,
        `Leave request ${String(status).toLowerCase()}`,
        body.approved_by || body.actor_id || null,
        null,
        JSON.stringify({ status }),
        JSON.stringify({
          source: "hr_leave_request_status_update",
          approval_request_id: approval.id,
        }),
        body.rejection_reason || body.remarks || null
      )
      .run();
  }

  return c.json({
    success: true,
    data: { id, status },
  });
});

app.delete("/:id", async (c) => {
  const associationId = getAssociationId(c);
  const id = c.req.param("id");

  await c.env.DB
    .prepare(
      `
      DELETE FROM hr_leave_requests
      WHERE id = ?
        AND association_id = ?
      `
    )
    .bind(id, associationId)
    .run();

  return c.json({
    success: true,
    data: { id },
  });
});

export default app;