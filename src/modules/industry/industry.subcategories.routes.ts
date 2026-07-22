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
        COALESCE(subcategory_code, code) AS subcategory_code,
        COALESCE(subcategory_name, name) AS subcategory_name,
        COALESCE(code, subcategory_code) AS code,
        COALESCE(name, subcategory_name) AS name,
        description,
        is_active,
        sort_order,
        created_at,
        updated_at
      FROM industry_subcategories
      WHERE (association_id = ? OR association_id IS NULL)
        AND is_active = 1
      ORDER BY sort_order ASC, subcategory_name ASC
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
          message: "Failed to fetch subcategories",
        },
      },
      500
    );
  }
});

export default app;