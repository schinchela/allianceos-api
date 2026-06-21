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
        hr.*,
        e.employee_number,
        e.display_name,
        pc.cycle_name,
        reviewer.display_name AS hr_reviewer_name,
        mr.overall_score AS manager_score,
        mr.overall_rating AS manager_rating
      FROM hr_hr_reviews hr
      LEFT JOIN hr_employees e ON e.id = hr.employee_id
      LEFT JOIN hr_employees reviewer ON reviewer.id = hr.hr_reviewer_id
      LEFT JOIN hr_performance_cycles pc ON pc.id = hr.cycle_id
      LEFT JOIN hr_manager_reviews mr ON mr.id = hr.manager_review_id
      WHERE hr.association_id = ?
      ORDER BY hr.created_at DESC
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
      FROM hr_hr_reviews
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

  if (!body.manager_review_id) {
    return c.json({ success: false, error: "Manager review is required" }, 400);
  }

  if (!body.cycle_id || !body.employee_id) {
    return c.json(
      { success: false, error: "Cycle and employee are required" },
      400
    );
  }

  const id = crypto.randomUUID();
  const finalScore = Number(body.final_score || 0);
  const finalRating = body.final_rating || ratingFromScore(finalScore);
  const status = body.status || "DRAFT";

  await c.env.DB
    .prepare(
      `
      INSERT INTO hr_hr_reviews (
        id,
        association_id,
        manager_review_id,
        cycle_id,
        employee_id,
        hr_reviewer_id,
        final_score,
        final_rating,
        compensation_recommendation,
        promotion_recommendation,
        training_recommendation,
        hr_comments,
        status,
        reviewed_at,
        created_at,
        updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
      `
    )
    .bind(
      id,
      associationId,
      body.manager_review_id,
      body.cycle_id,
      body.employee_id,
      body.hr_reviewer_id || null,
      finalScore,
      finalRating,
      body.compensation_recommendation || null,
      body.promotion_recommendation || null,
      body.training_recommendation || null,
      body.hr_comments || null,
      status,
      status === "FINALIZED" ? new Date().toISOString() : null
    )
    .run();

  return c.json({ success: true, data: { id } });
});

routes.put("/:id", async (c) => {
  const associationId = getAssociationId(c);
  const id = c.req.param("id");
  const body = await c.req.json<any>();

  const finalScore = Number(body.final_score || 0);
  const finalRating = body.final_rating || ratingFromScore(finalScore);
  const status = body.status || "DRAFT";

  await c.env.DB
    .prepare(
      `
      UPDATE hr_hr_reviews
      SET
        hr_reviewer_id = ?,
        final_score = ?,
        final_rating = ?,
        compensation_recommendation = ?,
        promotion_recommendation = ?,
        training_recommendation = ?,
        hr_comments = ?,
        status = ?,
        reviewed_at = ?,
        updated_at = datetime('now')
      WHERE association_id = ?
        AND id = ?
      `
    )
    .bind(
      body.hr_reviewer_id || null,
      finalScore,
      finalRating,
      body.compensation_recommendation || null,
      body.promotion_recommendation || null,
      body.training_recommendation || null,
      body.hr_comments || null,
      status,
      status === "FINALIZED" ? new Date().toISOString() : body.reviewed_at || null,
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
      DELETE FROM hr_hr_reviews
      WHERE association_id = ?
        AND id = ?
      `
    )
    .bind(associationId, id)
    .run();

  return c.json({ success: true, data: { id } });
});

export default routes;