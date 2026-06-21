import { Hono } from "hono";
import { ok, fail } from "../../shared/responses/apiResponse";
import { createId } from "../../shared/utils/id";
import { authMiddleware } from "../../shared/middleware/authMiddleware";
import { permissionMiddleware } from "../../shared/middleware/permissionMiddleware";

type Bindings = {
  DB: D1Database;
  JWT_SECRET: string;
};

const categoryRoutes = new Hono<{ Bindings: Bindings }>();

// =====================================================
// GET ALL CATEGORIES
// =====================================================
categoryRoutes.get("/", authMiddleware, async (c) => {
  const result = await c.env.DB
    .prepare(
      `
      SELECT
        id,
        category_group,
        category_name,
        category_code,
        criteria,
        entrance_fee,
        annual_subscription,
        represented_by,
        expert_members_allowed,
        is_active,
        sort_order,
        effective_from,
        effective_to,
        created_at,
        updated_at
      FROM membership_categories
      ORDER BY sort_order, category_code
      `
    )
    .all();

  return c.json(ok(result.results ?? []));
});

// =====================================================
// CREATE
// =====================================================
categoryRoutes.post(
  "/",
  authMiddleware,
  permissionMiddleware("membership.manage"),
  async (c) => {
    const body = await c.req.json<any>();

    if (!body.category_name || !body.category_code) {
      return c.json(fail("Category name and code are required"), 400);
    }

    const id = createId("cat");

    await c.env.DB
      .prepare(
        `
        INSERT INTO membership_categories (
          id,
          category_group,
          category_name,
          category_code,
          criteria,
          entrance_fee,
          annual_subscription,
          represented_by,
          expert_members_allowed,
          is_active,
          sort_order,
          effective_from,
          effective_to,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
        `
      )
      .bind(
        id,
        body.category_group || "Corporate Member",
        body.category_name,
        body.category_code,
        body.criteria || null,
        Number(body.entrance_fee || 0),
        Number(body.annual_subscription || 0),
        body.represented_by || null,
        body.expert_members_allowed === "" ||
          body.expert_members_allowed === undefined
          ? null
          : Number(body.expert_members_allowed),
        body.is_active ?? 1,
        Number(body.sort_order || 0),
        body.effective_from || null,
        body.effective_to || null
      )
      .run();

    return c.json(ok({ id }), 201);
  }
);

// =====================================================
// UPDATE
// =====================================================
categoryRoutes.put(
  "/:id",
  authMiddleware,
  permissionMiddleware("membership.manage"),
  async (c) => {
    const id = c.req.param("id");
    const body = await c.req.json<any>();

    await c.env.DB
      .prepare(
        `
        UPDATE membership_categories
        SET
          category_group = ?,
          category_name = ?,
          category_code = ?,
          criteria = ?,
          entrance_fee = ?,
          annual_subscription = ?,
          represented_by = ?,
          expert_members_allowed = ?,
          is_active = ?,
          sort_order = ?,
          effective_from = ?,
          effective_to = ?,
          updated_at = datetime('now')
        WHERE id = ?
        `
      )
      .bind(
        body.category_group || "Corporate Member",
        body.category_name,
        body.category_code,
        body.criteria || null,
        Number(body.entrance_fee || 0),
        Number(body.annual_subscription || 0),
        body.represented_by || null,
        body.expert_members_allowed === "" ||
          body.expert_members_allowed === undefined
          ? null
          : Number(body.expert_members_allowed),
        body.is_active ?? 1,
        Number(body.sort_order || 0),
        body.effective_from || null,
        body.effective_to || null,
        id
      )
      .run();

    return c.json(ok({ id }));
  }
);

// =====================================================
// STATUS
// =====================================================
categoryRoutes.patch(
  "/:id/status",
  authMiddleware,
  permissionMiddleware("membership.manage"),
  async (c) => {
    const id = c.req.param("id");
    const body = await c.req.json<{ is_active: number }>();

    await c.env.DB
      .prepare(
        `
        UPDATE membership_categories
        SET is_active = ?,
            updated_at = datetime('now')
        WHERE id = ?
        `
      )
      .bind(body.is_active, id)
      .run();

    return c.json(
      ok({
        id,
        is_active: body.is_active,
      })
    );
  }
);

export default categoryRoutes;