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
      SELECT
        d.*,
        dept.department_name
      FROM hr_designations d
      LEFT JOIN hr_departments dept
        ON dept.id = d.department_id
      WHERE d.association_id = ?
      ORDER BY d.sort_order, d.designation_name
    `)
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

  if (!body.designation_name) {
    return c.json(
      { success: false, error: { message: "Designation name is required" } },
      400
    );
  }

  const id = crypto.randomUUID();
  const code = body.designation_code || makeCode(body.designation_name);

  await c.env.DB
    .prepare(`
      INSERT INTO hr_designations (
        id,
        association_id,
        designation_code,
        designation_name,
        department_id,
        level_name,
        description,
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
      code,
      body.designation_name,
      body.department_id || null,
      body.level_name || null,
      body.description || null,
      body.is_active === 0 ? 0 : 1,
      Number(body.sort_order || 0)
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
      UPDATE hr_designations
      SET
        designation_code = ?,
        designation_name = ?,
        department_id = ?,
        level_name = ?,
        description = ?,
        sort_order = ?,
        updated_at = datetime('now')
      WHERE id = ?
      AND association_id = ?
    `)
    .bind(
      body.designation_code || makeCode(body.designation_name),
      body.designation_name,
      body.department_id || null,
      body.level_name || null,
      body.description || null,
      Number(body.sort_order || 0),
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
      UPDATE hr_designations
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
      DELETE FROM hr_designations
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