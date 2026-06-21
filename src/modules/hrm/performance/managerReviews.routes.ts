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

function calculateOverall(body: any) {
  const scores = [
    Number(body.leadership_score || 0),
    Number(body.productivity_score || 0),
    Number(body.quality_score || 0),
    Number(body.teamwork_score || 0),
    Number(body.communication_score || 0),
  ];

  return Math.round(
    scores.reduce((sum, value) => sum + value, 0) / scores.length
  );
}

function ratingFromScore(score: number) {
  if (score >= 90) return "OUTSTANDING";
  if (score >= 75) return "EXCEEDS_EXPECTATIONS";
  if (score >= 60) return "MEETS_EXPECTATIONS";
  if (score >= 40) return "NEEDS_IMPROVEMENT";
  return "UNSATISFACTORY";
}

routes.get("/", async (c) => {
  const associationId = getAssociationId(c);

  const res = await c.env.DB
    .prepare(
      `
      SELECT
        mr.*,
        e.employee_number,
        e.display_name,
        pc.cycle_name,
        mgr.display_name AS manager_name
      FROM hr_manager_reviews mr
      LEFT JOIN hr_employees e ON e.id = mr.employee_id
      LEFT JOIN hr_employees mgr ON mgr.id = mr.manager_id
      LEFT JOIN hr_performance_cycles pc ON pc.id = mr.cycle_id
      WHERE mr.association_id = ?
      ORDER BY mr.created_at DESC
      `
    )
    .bind(associationId)
    .all();

  return c.json({ success: true, data: res.results || [] });
});

routes.get("/:id", async (c) => {
  const associationId = getAssociationId(c);
  const id = c.req.param("id");

  const row = await c.env.DB
    .prepare(
      `
      SELECT *
      FROM hr_manager_reviews
      WHERE association_id = ?
        AND id = ?
      LIMIT 1
      `
    )
    .bind(associationId, id)
    .first();

  return c.json({ success: true, data: row });
});

routes.post("/", async (c) => {
  const associationId = getAssociationId(c);
  const body = await c.req.json<any>();

  if (!body.self_appraisal_id) {
    return c.json({ success: false, error: "Self appraisal is required" }, 400);
  }

  if (!body.cycle_id || !body.employee_id) {
    return c.json(
      { success: false, error: "Cycle and employee are required" },
      400
    );
  }

  const id = crypto.randomUUID();
  const overallScore = calculateOverall(body);
  const overallRating = body.overall_rating || ratingFromScore(overallScore);
  const status = body.status || "DRAFT";

  await c.env.DB
    .prepare(
      `
      INSERT INTO hr_manager_reviews (
        id,
        association_id,
        self_appraisal_id,
        cycle_id,
        employee_id,
        manager_id,
        leadership_score,
        productivity_score,
        quality_score,
        teamwork_score,
        communication_score,
        overall_score,
        overall_rating,
        strengths,
        improvement_areas,
        manager_comments,
        status,
        reviewed_at,
        created_at,
        updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
      `
    )
    .bind(
      id,
      associationId,
      body.self_appraisal_id,
      body.cycle_id,
      body.employee_id,
      body.manager_id || null,
      Number(body.leadership_score || 0),
      Number(body.productivity_score || 0),
      Number(body.quality_score || 0),
      Number(body.teamwork_score || 0),
      Number(body.communication_score || 0),
      overallScore,
      overallRating,
      body.strengths || null,
      body.improvement_areas || null,
      body.manager_comments || null,
      status,
      status === "SUBMITTED" ? new Date().toISOString() : null
    )
    .run();

  return c.json({ success: true, data: { id } });
});

routes.put("/:id", async (c) => {
  const associationId = getAssociationId(c);
  const id = c.req.param("id");
  const body = await c.req.json<any>();

  const overallScore = calculateOverall(body);
  const overallRating = body.overall_rating || ratingFromScore(overallScore);
  const status = body.status || "DRAFT";

  await c.env.DB
    .prepare(
      `
      UPDATE hr_manager_reviews
      SET
        manager_id = ?,
        leadership_score = ?,
        productivity_score = ?,
        quality_score = ?,
        teamwork_score = ?,
        communication_score = ?,
        overall_score = ?,
        overall_rating = ?,
        strengths = ?,
        improvement_areas = ?,
        manager_comments = ?,
        status = ?,
        reviewed_at = ?,
        updated_at = datetime('now')
      WHERE association_id = ?
        AND id = ?
      `
    )
    .bind(
      body.manager_id || null,
      Number(body.leadership_score || 0),
      Number(body.productivity_score || 0),
      Number(body.quality_score || 0),
      Number(body.teamwork_score || 0),
      Number(body.communication_score || 0),
      overallScore,
      overallRating,
      body.strengths || null,
      body.improvement_areas || null,
      body.manager_comments || null,
      status,
      status === "SUBMITTED" ? new Date().toISOString() : body.reviewed_at || null,
      associationId,
      id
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
      DELETE FROM hr_manager_reviews
      WHERE association_id = ?
        AND id = ?
      `
    )
    .bind(associationId, id)
    .run();

  return c.json({ success: true, data: { id } });
});

export default routes;