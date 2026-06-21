import { Hono } from "hono";
import { authMiddleware } from "../../shared/middleware/authMiddleware";
import { Bindings } from "../../types/env";

const app = new Hono<{ Bindings: Bindings }>();

// GET SUBCATEGORIES
app.get("/", authMiddleware, async (c) => {
  try {
    const associationId = c.get("associationId");

    const { results } = await c.env.DB.prepare(`
      SELECT
        id,
        association_id,
        industry_category_id,
        subcategory_code,
        subcategory_name,
        description,
        is_active,
        sort_order,
        created_at,
        updated_at
      FROM industry_subcategories
      WHERE association_id = ?
      ORDER BY sort_order ASC, subcategory_name ASC
    `)
      .bind(associationId)
      .all();

    return c.json({ success: true, data: results || [] });
  } catch (err) {
    return c.json(
      { success: false, error: { message: "Failed to fetch subcategories" } },
      500
    );
  }
});

export default app;