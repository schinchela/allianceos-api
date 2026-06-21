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

  const rows = await c.env.DB
    .prepare(`
      SELECT *
      FROM hr_holidays
      WHERE association_id = ?
      ORDER BY holiday_date ASC
    `)
    .bind(associationId)
    .all();

  return c.json({ success: true, data: rows.results || [] });
});

app.post("/", async (c) => {
  const associationId = getAssociationId(c);
  const body = await c.req.json<any>();

  const id = crypto.randomUUID();

  await c.env.DB
    .prepare(`
      INSERT INTO hr_holidays (
        id, association_id, holiday_name, holiday_date, holiday_type,
        description, is_optional, is_active, created_at, updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
    `)
    .bind(
      id,
      associationId,
      body.holiday_name,
      body.holiday_date,
      body.holiday_type || "PUBLIC",
      body.description || null,
      body.is_optional === 1 ? 1 : 0,
      body.is_active === 0 ? 0 : 1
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
      UPDATE hr_holidays
      SET
        holiday_name = ?,
        holiday_date = ?,
        holiday_type = ?,
        description = ?,
        is_optional = ?,
        updated_at = datetime('now')
      WHERE id = ?
      AND association_id = ?
    `)
    .bind(
      body.holiday_name,
      body.holiday_date,
      body.holiday_type || "PUBLIC",
      body.description || null,
      body.is_optional === 1 ? 1 : 0,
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
      UPDATE hr_holidays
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
      DELETE FROM hr_holidays
      WHERE id = ?
      AND association_id = ?
    `)
    .bind(id, associationId)
    .run();

  return c.json({ success: true, data: { id } });
});

export default app;