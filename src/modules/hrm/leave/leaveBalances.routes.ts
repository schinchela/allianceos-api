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
  const year = c.req.query("year");

  let sql = `
    SELECT
      lb.*,
      e.employee_number,
      e.display_name,
      lt.leave_code,
      lt.leave_name,
      (
        lb.opening_balance +
        lb.allocated_days +
        lb.adjusted_days -
        lb.used_days -
        lb.pending_days
      ) AS available_days
    FROM hr_leave_balances lb
    LEFT JOIN hr_employees e ON e.id = lb.employee_id
    LEFT JOIN hr_leave_types lt ON lt.id = lb.leave_type_id
    WHERE lb.association_id = ?
  `;

  const params: any[] = [associationId];

  if (employeeId) {
    sql += ` AND lb.employee_id = ?`;
    params.push(employeeId);
  }

  if (year) {
    sql += ` AND lb.year = ?`;
    params.push(Number(year));
  }

  sql += ` ORDER BY e.display_name, lt.leave_name`;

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

  if (!body.leave_type_id) {
    return c.json(
      { success: false, error: { message: "Leave type is required" } },
      400
    );
  }

  const id = crypto.randomUUID();

  await c.env.DB
    .prepare(`
      INSERT INTO hr_leave_balances (
        id,
        association_id,
        employee_id,
        leave_type_id,
        year,
        opening_balance,
        allocated_days,
        used_days,
        pending_days,
        adjusted_days,
        created_at,
        updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
    `)
    .bind(
      id,
      associationId,
      body.employee_id,
      body.leave_type_id,
      Number(body.year || new Date().getFullYear()),
      Number(body.opening_balance || 0),
      Number(body.allocated_days || 0),
      Number(body.used_days || 0),
      Number(body.pending_days || 0),
      Number(body.adjusted_days || 0)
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

  await c.env.DB
    .prepare(`
      UPDATE hr_leave_balances
      SET
        employee_id = ?,
        leave_type_id = ?,
        year = ?,
        opening_balance = ?,
        allocated_days = ?,
        used_days = ?,
        pending_days = ?,
        adjusted_days = ?,
        updated_at = datetime('now')
      WHERE id = ?
      AND association_id = ?
    `)
    .bind(
      body.employee_id,
      body.leave_type_id,
      Number(body.year || new Date().getFullYear()),
      Number(body.opening_balance || 0),
      Number(body.allocated_days || 0),
      Number(body.used_days || 0),
      Number(body.pending_days || 0),
      Number(body.adjusted_days || 0),
      id,
      associationId
    )
    .run();

  return c.json({
    success: true,
    data: { id },
  });
});

app.delete("/:id", async (c) => {
  const associationId = getAssociationId(c);
  const id = c.req.param("id");

  await c.env.DB
    .prepare(`
      DELETE FROM hr_leave_balances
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