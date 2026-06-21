import { Hono } from "hono";

type Bindings = {
  DB: D1Database;
};

const app = new Hono<{ Bindings: Bindings }>();

function getAssociationId(c: any) {
  return c.get("associationId") || "assoc_utkal_chamber";
}

function makeCode(name: string) {
  return String(name || "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
}

app.get("/", async (c) => {
  const associationId = getAssociationId(c);

  const rows = await c.env.DB
    .prepare(`
      SELECT *
      FROM hr_leave_types
      WHERE association_id = ?
      ORDER BY sort_order, leave_name
    `)
    .bind(associationId)
    .all();

  return c.json({ success: true, data: rows.results || [] });
});

app.post("/", async (c) => {
  const associationId = getAssociationId(c);
  const body = await c.req.json<any>();

  if (!body.leave_name) {
    return c.json(
      { success: false, error: { message: "Leave type name is required" } },
      400
    );
  }

  const id = crypto.randomUUID();

  await c.env.DB
    .prepare(`
      INSERT INTO hr_leave_types (
        id,
        association_id,
        leave_code,
        leave_name,
        annual_quota,
        carry_forward_allowed,
        requires_approval,
        is_active,
        sort_order,
        created_at,
        updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
    `)
    .bind(
      id,
      associationId,
      body.leave_code || makeCode(body.leave_name),
      body.leave_name,
      Number(body.annual_quota || 0),
      body.carry_forward_allowed === true || body.carry_forward_allowed === 1 ? 1 : 0,
      body.requires_approval === false || body.requires_approval === 0 ? 0 : 1,
      body.is_active === 0 ? 0 : 1,
      Number(body.sort_order || 0)
    )
    .run();

  return c.json({ success: true, data: { id } });
});

app.put("/:id", async (c) => {
  const associationId = getAssociationId(c);
  const id = c.req.param("id");
  const body = await c.req.json<any>();

  await c.env.DB
    .prepare(`
      UPDATE hr_leave_types
      SET
        leave_code = ?,
        leave_name = ?,
        annual_quota = ?,
        carry_forward_allowed = ?,
        requires_approval = ?,
        sort_order = ?,
        updated_at = datetime('now')
      WHERE id = ?
      AND association_id = ?
    `)
    .bind(
      body.leave_code || makeCode(body.leave_name),
      body.leave_name,
      Number(body.annual_quota || 0),
      body.carry_forward_allowed === true || body.carry_forward_allowed === 1 ? 1 : 0,
      body.requires_approval === false || body.requires_approval === 0 ? 0 : 1,
      Number(body.sort_order || 0),
      id,
      associationId
    )
    .run();

  return c.json({ success: true, data: { id } });
});

app.patch("/:id/status", async (c) => {
  const associationId = getAssociationId(c);
  const id = c.req.param("id");
  const body = await c.req.json<any>();

  const active = body.is_active === true || body.is_active === 1 ? 1 : 0;

  await c.env.DB
    .prepare(`
      UPDATE hr_leave_types
      SET is_active = ?, updated_at = datetime('now')
      WHERE id = ?
      AND association_id = ?
    `)
    .bind(active, id, associationId)
    .run();

  return c.json({ success: true, data: { id, is_active: active } });
});

app.delete("/:id", async (c) => {
  const associationId = getAssociationId(c);
  const id = c.req.param("id");

  await c.env.DB
    .prepare(`
      DELETE FROM hr_leave_types
      WHERE id = ?
      AND association_id = ?
    `)
    .bind(id, associationId)
    .run();

  return c.json({ success: true, data: { id } });
});

export default app;