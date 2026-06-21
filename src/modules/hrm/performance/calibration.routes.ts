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
        cal.*,
        e.employee_number,
        e.display_name,
        pc.cycle_name
      FROM hr_performance_calibrations cal
      LEFT JOIN hr_employees e ON e.id = cal.employee_id
      LEFT JOIN hr_performance_cycles pc ON pc.id = cal.cycle_id
      WHERE cal.association_id = ?
      ORDER BY cal.created_at DESC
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
  const status = body.status || "DRAFT";

  await c.env.DB
    .prepare(
      `
      INSERT INTO hr_performance_calibrations (
        id, association_id, cycle_id, employee_id,
        manager_review_id, hr_review_id,
        manager_score, manager_rating,
        hr_score, hr_rating,
        calibrated_score, calibrated_rating,
        calibration_reason, calibration_comments,
        approved_by, approved_at, status,
        created_at, updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
      `
    )
    .bind(
      id,
      associationId,
      body.cycle_id,
      body.employee_id,
      body.manager_review_id || null,
      body.hr_review_id || null,
      Number(body.manager_score || 0),
      body.manager_rating || null,
      Number(body.hr_score || 0),
      body.hr_rating || null,
      Number(body.calibrated_score || 0),
      body.calibrated_rating || null,
      body.calibration_reason || null,
      body.calibration_comments || null,
      body.approved_by || null,
      status === "APPROVED" ? new Date().toISOString() : null,
      status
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
      DELETE FROM hr_performance_calibrations
      WHERE association_id = ?
      AND id = ?
      `
    )
    .bind(associationId, id)
    .run();

  return c.json({ success: true, data: { id } });
});

export default routes;