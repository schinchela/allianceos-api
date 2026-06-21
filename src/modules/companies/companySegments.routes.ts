import { Hono } from "hono";
import { ok } from "../../shared/responses/apiResponse";
import { authMiddleware } from "../../shared/middleware/authMiddleware";
import { permissionMiddleware } from "../../shared/middleware/permissionMiddleware";

type Bindings = {
  DB: D1Database;
};

const routes = new Hono<{ Bindings: Bindings }>();

// ================= GET ALL SEGMENTS =================
routes.get(
  "/",
  authMiddleware,
  permissionMiddleware("membership.view"),
  async (c) => {
    const associationId = c.get("associationId");

    const result = await c.env.DB
      .prepare(
        `
        SELECT *
        FROM company_segments
        WHERE association_id = ?
        ORDER BY created_at DESC
        `
      )
      .bind(associationId)
      .all();

    return c.json(ok(result.results || []));
  }
);

// ================= CREATE SEGMENT =================
routes.post(
  "/",
  authMiddleware,
  permissionMiddleware("membership.manage"),
  async (c) => {
    const associationId = c.get("associationId");
    const body = await c.req.json<any>();

    const id = crypto.randomUUID();

    await c.env.DB
      .prepare(
        `
        INSERT INTO company_segments (
          id,
          association_id,
          segment_name,
          industry_category_id,
          industry_subcategory_id,
          industry_activity_id,
          status,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
        `
      )
      .bind(
        id,
        associationId,
        body.segment_name,

        body.industry_category_id || null,
        body.industry_subcategory_id || null,
        body.industry_activity_id || null,

        body.status || "ACTIVE"
      )
      .run();

    return c.json(ok({ id }));
  }
);

// ================= DELETE SEGMENT =================
routes.delete(
  "/:id",
  authMiddleware,
  permissionMiddleware("membership.manage"),
  async (c) => {
    const associationId = c.get("associationId");
    const id = c.req.param("id");

    await c.env.DB
      .prepare(
        `
        DELETE FROM company_segments
        WHERE id = ?
          AND association_id = ?
        `
      )
      .bind(id, associationId)
      .run();

    return c.json(ok({ id }));
  }
);

export default routes;