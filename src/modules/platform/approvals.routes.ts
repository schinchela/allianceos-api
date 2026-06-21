import { Hono } from "hono";

type Bindings = {
  DB: D1Database;
};

const app = new Hono<{ Bindings: Bindings }>();

function getAssociationId(c: any): string {
  return (
    (c.get("tenantId") as string) ||
    (c.req.header("x-tenant-id") as string) ||
    ""
  );
}

function now(): string {
  return new Date().toISOString();
}

type ApprovalActionBody = {
  status: "APPROVED" | "REJECTED";
  actor_id?: string;
  remarks?: string;
};

async function isUserInRole(
  db: D1Database,
  associationId: string,
  userId: string,
  roleKey: string
): Promise<boolean> {
  const res = await db
    .prepare(
      `
      SELECT 1
      FROM user_roles ur
      JOIN roles r ON r.id = ur.role_id
      WHERE ur.user_id = ?
        AND ur.association_id = ?
        AND r.role_key = ?
      LIMIT 1
      `
    )
    .bind(userId, associationId, roleKey)
    .first();

  return !!res;
}

async function loadPayload(db: D1Database, associationId: string, request: any) {
  if (!request) return null;

  if (
    request.module_key === "HRM" &&
    request.entity_type === "LEAVE_REQUEST"
  ) {
    return db
      .prepare(
        `
        SELECT
          lr.*,
          e.display_name AS employee_name,
          e.employee_number,
          e.email AS employee_email
        FROM hr_leave_requests lr
        LEFT JOIN hr_employees e
          ON e.id = lr.employee_id
        WHERE lr.id = ?
          AND lr.association_id = ?
        LIMIT 1
        `
      )
      .bind(request.entity_id, associationId)
      .first();
  }

  if (
    request.module_key === "HRM" &&
    request.entity_type === "ATTENDANCE_CORRECTION"
  ) {
    return db
      .prepare(
        `
        SELECT
          ac.*,
          e.display_name AS employee_name,
          e.employee_number,
          e.email AS employee_email
        FROM hr_attendance_corrections ac
        LEFT JOIN hr_employees e
          ON e.id = ac.employee_id
        WHERE ac.id = ?
          AND ac.association_id = ?
        LIMIT 1
        `
      )
      .bind(request.entity_id, associationId)
      .first();
  }

  return null;
}

/* ---------------- LIST ---------------- */

app.get("/", async (c) => {
  const associationId = getAssociationId(c);

  const result = await c.env.DB
    .prepare(
      `
      SELECT *
      FROM approval_requests
      WHERE association_id = ?
      ORDER BY created_at DESC
      `
    )
    .bind(associationId)
    .all();

  return c.json({ success: true, data: result.results || [] });
});

/* ---------------- GET BY ID ---------------- */

app.get("/:id", async (c) => {
  const associationId = getAssociationId(c);
  const id = c.req.param("id");

  const request = await c.env.DB
    .prepare(
      `
      SELECT *
      FROM approval_requests
      WHERE id = ?
        AND association_id = ?
      LIMIT 1
      `
    )
    .bind(id, associationId)
    .first<any>();

  const payload = await loadPayload(c.env.DB, associationId, request);

  const steps = await c.env.DB
    .prepare(
      `
      SELECT
        s.*,
        CASE
          WHEN s.approver_type = 'USER' THEN u.name
          ELSE NULL
        END AS approver_user_name,
        CASE
          WHEN s.approver_type = 'USER' THEN u.email
          ELSE NULL
        END AS approver_user_email,
        CASE
          WHEN s.approver_type = 'ROLE' THEN r.role_name
          ELSE NULL
        END AS approver_role_name
      FROM approval_steps s
      LEFT JOIN users u
        ON s.approver_type = 'USER'
        AND u.id = s.approver_ref
      LEFT JOIN roles r
        ON s.approver_type = 'ROLE'
        AND r.role_key = s.approver_ref
        AND r.association_id = s.association_id
      WHERE s.approval_request_id = ?
        AND s.association_id = ?
      ORDER BY s.step_number ASC
      `
    )
    .bind(id, associationId)
    .all();

  const actions = await c.env.DB
    .prepare(
      `
      SELECT *
      FROM approval_actions
      WHERE approval_request_id = ?
        AND association_id = ?
      ORDER BY created_at DESC
      `
    )
    .bind(id, associationId)
    .all();

  return c.json({
    success: true,
    data: {
      request,
      payload,
      steps: steps.results || [],
      actions: actions.results || [],
    },
  });
});

/* ---------------- CREATE ---------------- */

app.post("/", async (c) => {
  const associationId = getAssociationId(c);
  const body = await c.req.json<any>();
  const id = crypto.randomUUID();

  await c.env.DB
    .prepare(
      `
      INSERT INTO approval_requests (
        id,
        association_id,
        module_key,
        entity_type,
        entity_id,
        title,
        description,
        requested_by,
        requested_at,
        status,
        current_step,
        priority,
        created_at,
        updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
      `
    )
    .bind(
      id,
      associationId,
      body.module_key,
      body.entity_type,
      body.entity_id,
      body.title,
      body.description ?? null,
      body.requested_by ?? null,
      now(),
      "PENDING",
      1,
      body.priority ?? "NORMAL"
    )
    .run();

  const workflow = await c.env.DB
    .prepare(
      `
      SELECT *
      FROM workflow_definitions
      WHERE association_id = ?
        AND module_key = ?
        AND entity_type = ?
        AND is_active = 1
      ORDER BY updated_at DESC
      LIMIT 1
      `
    )
    .bind(associationId, body.module_key, body.entity_type)
    .first<any>();

  if (workflow) {
    const workflowSteps = await c.env.DB
      .prepare(
        `
        SELECT *
        FROM workflow_steps
        WHERE association_id = ?
          AND workflow_id = ?
        ORDER BY step_number ASC
        `
      )
      .bind(associationId, workflow.id)
      .all<any>();

    for (const step of workflowSteps.results || []) {
      const approverRef =
        step.approver_type === "USER"
          ? step.approver_user_id
          : step.approver_role;

      if (!approverRef) continue;

      await c.env.DB
        .prepare(
          `
          INSERT INTO approval_steps (
            id,
            association_id,
            approval_request_id,
            step_number,
            approver_type,
            approver_ref,
            status,
            created_at,
            updated_at
          )
          VALUES (?, ?, ?, ?, ?, ?, 'PENDING', datetime('now'), datetime('now'))
          `
        )
        .bind(
          crypto.randomUUID(),
          associationId,
          id,
          step.step_number,
          step.approver_type || "ROLE",
          approverRef
        )
        .run();
    }
  }

  return c.json({ success: true, data: { id } });
});

/* ---------------- STATUS UPDATE ---------------- */

app.patch("/:id/status", async (c) => {
  const associationId = getAssociationId(c);
  const id = c.req.param("id");
  const body = await c.req.json<ApprovalActionBody>();

  const userIdRaw = body.actor_id || c.get("userId") || c.req.header("x-user-id");
  const userId = typeof userIdRaw === "string" ? userIdRaw : "";

  if (!userId) {
    return c.json({ success: false, error: "Missing user identity" }, 401);
  }

  const approval = await c.env.DB
    .prepare(
      `
      SELECT *
      FROM approval_requests
      WHERE id = ?
        AND association_id = ?
      LIMIT 1
      `
    )
    .bind(id, associationId)
    .first<any>();

  if (!approval) {
    return c.json({ success: false, error: "Approval not found" }, 404);
  }

  const stepsResult = await c.env.DB
    .prepare(
      `
      SELECT *
      FROM approval_steps
      WHERE approval_request_id = ?
        AND association_id = ?
      ORDER BY step_number ASC
      `
    )
    .bind(id, associationId)
    .all<any>();

  const steps = stepsResult.results || [];

  const currentStep: any =
    steps.find(
      (s: any) => Number(s.step_number) === Number(approval.current_step)
    ) || steps.find((s: any) => s.status === "PENDING");

  if (!currentStep) {
    return c.json({ success: false, error: "No active step found" }, 400);
  }

  const allowed =
    currentStep.approver_type === "ROLE"
      ? await isUserInRole(
          c.env.DB,
          associationId,
          userId,
          String(currentStep.approver_ref || "")
        )
      : String(currentStep.approver_ref || "") === userId;

  if (!allowed) {
    return c.json(
      { success: false, error: "Not authorized for this step" },
      403
    );
  }

  const action = body.status;
  let finalStatus = approval.status;
  let nextCurrentStep = approval.current_step;

  if (action === "REJECTED") {
    await c.env.DB
      .prepare(
        `
        UPDATE approval_steps
        SET status = 'REJECTED',
            acted_by = ?,
            acted_at = ?,
            remarks = ?,
            updated_at = datetime('now')
        WHERE id = ?
        `
      )
      .bind(userId, now(), body.remarks ?? null, currentStep.id)
      .run();

    await c.env.DB
      .prepare(
        `
        UPDATE approval_requests
        SET status = 'REJECTED',
            updated_at = datetime('now')
        WHERE id = ?
        `
      )
      .bind(id)
      .run();

    finalStatus = "REJECTED";
  }

  if (action === "APPROVED") {
    await c.env.DB
      .prepare(
        `
        UPDATE approval_steps
        SET status = 'APPROVED',
            acted_by = ?,
            acted_at = ?,
            remarks = ?,
            updated_at = datetime('now')
        WHERE id = ?
        `
      )
      .bind(userId, now(), body.remarks ?? null, currentStep.id)
      .run();

    const remaining = await c.env.DB
      .prepare(
        `
        SELECT *
        FROM approval_steps
        WHERE approval_request_id = ?
          AND association_id = ?
          AND status = 'PENDING'
        ORDER BY step_number ASC
        `
      )
      .bind(id, associationId)
      .all<any>();

    const next = remaining.results?.[0];

    if (next) {
      nextCurrentStep = next.step_number;

      await c.env.DB
        .prepare(
          `
          UPDATE approval_requests
          SET status = 'IN_PROGRESS',
              current_step = ?,
              updated_at = datetime('now')
          WHERE id = ?
          `
        )
        .bind(nextCurrentStep, id)
        .run();

      finalStatus = "IN_PROGRESS";
    } else {
      await c.env.DB
        .prepare(
          `
          UPDATE approval_requests
          SET status = 'APPROVED',
              updated_at = datetime('now')
          WHERE id = ?
          `
        )
        .bind(id)
        .run();

      finalStatus = "APPROVED";
    }
  }

  await c.env.DB
    .prepare(
      `
      INSERT INTO approval_actions (
        id,
        association_id,
        approval_request_id,
        action,
        action_by,
        action_at,
        comments,
        created_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))
      `
    )
    .bind(
      crypto.randomUUID(),
      associationId,
      id,
      action,
      userId,
      now(),
      body.remarks ?? null
    )
    .run();

  return c.json({
    success: true,
    data: {
      id,
      status: finalStatus,
      current_step: nextCurrentStep,
    },
  });
});

export default app;