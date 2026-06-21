import { Hono } from "hono";

type Bindings = {
  DB: D1Database;
};

const app = new Hono<{ Bindings: Bindings }>();

function getAssociationId(c: any) {
  return c.get("associationId") || "assoc_utkal_chamber";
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

  return rows.results || [];
}

app.get("/", async (c) => {
  const associationId = getAssociationId(c);
  const employeeId = c.req.query("employee_id");

  let sql = `
    SELECT
      es.*,
      e.employee_number,
      e.display_name,
      s.shift_code,
      s.shift_name,
      s.shift_type,
      s.start_time,
      s.end_time,
      s.grace_minutes,
      s.full_day_minutes,
      s.half_day_after_minutes
    FROM hr_employee_shifts es
    LEFT JOIN hr_employees e ON e.id = es.employee_id
    LEFT JOIN hr_shifts s ON s.id = es.shift_id
    WHERE es.association_id = ?
  `;

  const params: any[] = [associationId];

  if (employeeId) {
    sql += ` AND es.employee_id = ?`;
    params.push(employeeId);
  }

  sql += `
    ORDER BY es.is_primary DESC, es.effective_from DESC
  `;

  const rows = await c.env.DB.prepare(sql).bind(...params).all();

  const data = [];

  for (const row of (rows.results || []) as any[]) {
    data.push({
      ...row,
      sessions: row.shift_id
        ? await getShiftSessions(c.env.DB, associationId, row.shift_id)
        : [],
    });
  }

  return c.json({
    success: true,
    data,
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

  if (!body.shift_id) {
    return c.json(
      { success: false, error: { message: "Shift is required" } },
      400
    );
  }

  if (!body.effective_from) {
    return c.json(
      { success: false, error: { message: "Effective from date is required" } },
      400
    );
  }

  const id = crypto.randomUUID();

  if (body.is_primary === true || body.is_primary === 1) {
    await c.env.DB
      .prepare(`
        UPDATE hr_employee_shifts
        SET
          is_primary = 0,
          updated_at = datetime('now')
        WHERE association_id = ?
        AND employee_id = ?
      `)
      .bind(associationId, body.employee_id)
      .run();
  }

  await c.env.DB
    .prepare(`
      INSERT INTO hr_employee_shifts (
        id,
        association_id,
        employee_id,
        shift_id,
        effective_from,
        effective_to,
        is_primary,
        is_active,
        created_at,
        updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
    `)
    .bind(
      id,
      associationId,
      body.employee_id,
      body.shift_id,
      body.effective_from,
      body.effective_to || null,
      body.is_primary === false || body.is_primary === 0 ? 0 : 1,
      body.is_active === 0 ? 0 : 1
    )
    .run();

  return c.json({
    success: true,
    data: { id },
  });
});

app.put("/:id", async (c) => {
  const associationId = getAssociationId(c);
  const id = c.req.param("id");
  const body = await c.req.json<any>();

  if (body.is_primary === true || body.is_primary === 1) {
    await c.env.DB
      .prepare(`
        UPDATE hr_employee_shifts
        SET
          is_primary = 0,
          updated_at = datetime('now')
        WHERE association_id = ?
        AND employee_id = ?
        AND id != ?
      `)
      .bind(associationId, body.employee_id, id)
      .run();
  }

  await c.env.DB
    .prepare(`
      UPDATE hr_employee_shifts
      SET
        employee_id = ?,
        shift_id = ?,
        effective_from = ?,
        effective_to = ?,
        is_primary = ?,
        is_active = ?,
        updated_at = datetime('now')
      WHERE id = ?
      AND association_id = ?
    `)
    .bind(
      body.employee_id,
      body.shift_id,
      body.effective_from,
      body.effective_to || null,
      body.is_primary === false || body.is_primary === 0 ? 0 : 1,
      body.is_active === 0 ? 0 : 1,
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

  const active = body.is_active === true || body.is_active === 1 ? 1 : 0;

  await c.env.DB
    .prepare(`
      UPDATE hr_employee_shifts
      SET
        is_active = ?,
        updated_at = datetime('now')
      WHERE id = ?
      AND association_id = ?
    `)
    .bind(active, id, associationId)
    .run();

  return c.json({
    success: true,
    data: { id, is_active: active },
  });
});

app.delete("/:id", async (c) => {
  const associationId = getAssociationId(c);
  const id = c.req.param("id");

  await c.env.DB
    .prepare(`
      DELETE FROM hr_employee_shifts
      WHERE id = ?
      AND association_id = ?
    `)
    .bind(id, associationId)
    .run();

  return c.json({
    success: true,
    data: { id },
  });
});

export default app;