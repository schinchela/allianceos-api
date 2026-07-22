import { Hono } from "hono";
import { authMiddleware } from "../../shared/middleware/authMiddleware";
import { Bindings } from "../../types/env";

const app = new Hono<{ Bindings: Bindings }>();

// GET ACTIVITIES
app.get("/", authMiddleware, async (c) => {
  try {
    const associationId = c.get("associationId");

    const { results } = await c.env.DB.prepare(`
      SELECT
        id,
        association_id,
        industry_subcategory_id,
        COALESCE(activity_code, code) AS activity_code,
        COALESCE(activity_name, name) AS activity_name,
        COALESCE(code, activity_code) AS code,
        COALESCE(name, activity_name) AS name,
        description,
        is_active,
        sort_order,
        created_at,
        updated_at
      FROM industry_activities
      WHERE (association_id = ? OR association_id IS NULL)
        AND is_active = 1
      ORDER BY sort_order ASC, activity_name ASC
    `)
      .bind(associationId)
      .all();

    return c.json({
      success: true,
      data: results || [],
    });
  } catch (err) {
    console.error(err);

    return c.json(
      {
        success: false,
        error: {
          message: "Failed to fetch activities",
        },
      },
      500
    );
  }
});

export default app;