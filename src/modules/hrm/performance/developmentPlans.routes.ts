import { Hono } from "hono";

type Bindings = {
  DB: D1Database;
};

const routes = new Hono<{ Bindings: Bindings }>();

function getAssociationId(c: any) {
  return (
    c.get("associationId") ||
    c.get("tenantId") ||
    c.req.header("x-tenant-id") ||
    "default_tenant"
  );
}

routes.get("/", async (c) => {
  const associationId = getAssociationId(c);

  const res = await c.env.DB
    .prepare(
      `
      SELECT
        dp.*,
        e.employee_number,
        e.display_name,
        pc.cycle_name,
        tp.program_name AS recommended_training_name
      FROM hr_development_plans dp
      LEFT JOIN hr_employees e ON e.id = dp.employee_id
      LEFT JOIN hr_performance_cycles pc ON pc.id = dp.cycle_id
      LEFT JOIN hr_training_programs tp ON tp.id = dp.recommended_training_id
      WHERE dp.association_id = ?
      ORDER BY dp.created_at DESC
      `
    )
    .bind(associationId)
    .all();

  return c.json({ success: true, data: res.results || [] });
});

routes.post("/", async (c) => {
  const associationId = getAssociationId(c);
  const body = await c.req.json<any>();
  const id = crypto.randomUUID();

  await c.env.DB
    .prepare(
      `
      INSERT INTO hr_development_plans (
        id, association_id, employee_id, cycle_id,
        hr_review_id, calibration_id,
        development_area, target_skill,
        current_level, target_level,
        recommended_training_id,
        target_completion_date, actual_completion_date,
        status,
        manager_comments, hr_comments, employee_comments,
        created_at, updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
      `
    )
    .bind(
      id,
      associationId,
      body.employee_id,
      body.cycle_id || null,
      body.hr_review_id || null,
      body.calibration_id || null,
      body.development_area,
      body.target_skill || null,
      Number(body.current_level || 1),
      Number(body.target_level || 3),
      body.recommended_training_id || null,
      body.target_completion_date || null,
      body.actual_completion_date || null,
      body.status || "OPEN",
      body.manager_comments || null,
      body.hr_comments || null,
      body.employee_comments || null
    )
    .run();

  return c.json({ success: true, data: { id } });
});

routes.delete("/:id", async (c) => {
  const associationId = getAssociationId(c);
  const id = c.req.param("id");

  await c.env.DB
    .prepare(
      `
      DELETE FROM hr_development_plans
      WHERE association_id = ?
      AND id = ?
      `
    )
    .bind(associationId, id)
    .run();

  return c.json({ success: true, data: { id } });
});

export default routes;