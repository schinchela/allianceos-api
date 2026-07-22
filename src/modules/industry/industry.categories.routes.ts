import { Hono } from "hono";
import { authMiddleware } from "../../shared/middleware/authMiddleware";
import { Bindings } from "../../types/env";

const app = new Hono<{ Bindings: Bindings }>();

app.get("/", authMiddleware, async (c) => {
  try {
    const associationId = c.get("associationId");

    const { results } = await c.env.DB.prepare(`
      SELECT
        id,
        association_id,
        COALESCE(category_code, code) AS category_code,
        COALESCE(category_name, name) AS category_name,
        COALESCE(code, category_code) AS code,
        COALESCE(name, category_name) AS name,
        description,
        is_active,
        sort_order,
        created_at,
        updated_at
      FROM industry_categories
      WHERE (association_id = ? OR association_id IS NULL)
        AND is_active = 1
      ORDER BY sort_order ASC, category_name ASC
    `)
      .bind(associationId)
      .all();

    return c.json({ success: true, data: results || [] });
  } catch (err) {
    return c.json(
      { success: false, error: { message: "Failed to fetch categories" } },
      500
    );
  }
});

export default app;