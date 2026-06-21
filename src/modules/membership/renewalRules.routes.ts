import { Hono } from "hono";

import { ok, fail } from "../../shared/responses/apiResponse";
import { authMiddleware } from "../../shared/middleware/authMiddleware";
import { permissionMiddleware } from "../../shared/middleware/permissionMiddleware";

type Bindings = {
  DB: D1Database;
};

const routes = new Hono<{ Bindings: Bindings }>();

function requireAssociationId(c: any): string {
  const associationId = c.get("associationId");

  if (!associationId) {
    throw new Error("Association context missing");
  }

  return String(associationId);
}

routes.get("/", authMiddleware, permissionMiddleware("membership.view"), async (c) => {
  try {
    const associationId = requireAssociationId(c);

    const result = await c.env.DB
      .prepare(
        `
        SELECT *
        FROM renewal_rules
        WHERE association_id = ?
        ORDER BY category_name ASC
        `
      )
      .bind(associationId)
      .all();

    return c.json(ok(result.results || []));
  } catch (err: any) {
    return c.json(fail(err?.message || "Failed to load renewal rules"), 500);
  }
});

routes.post("/", authMiddleware, permissionMiddleware("membership.manage"), async (c) => {
  try {
    const associationId = requireAssociationId(c);
    const body = await c.req.json<any>();

    if (!body.category_name) {
      return c.json(fail("Category name is required"), 400);
    }

    const id = crypto.randomUUID();

    await c.env.DB
      .prepare(
        `
        INSERT INTO renewal_rules (
          id,
          association_id,
          category_id,
          category_name,
          renewal_frequency_months,
          grace_period_days,
          reminder_1_days_before,
          reminder_2_days_before,
          reminder_3_days_before,
          late_fee_amount,
          is_active,
          created_at,
          updated_at
        )
        VALUES (
          ?,?,?,?,?,?,?,?,?,?,1,
          datetime('now'),
          datetime('now')
        )
        `
      )
      .bind(
        id,
        associationId,
        body.category_id || null,
        body.category_name,
        Number(body.renewal_frequency_months || 12),
        Number(body.grace_period_days || 30),
        Number(body.reminder_1_days_before || 90),
        Number(body.reminder_2_days_before || 30),
        Number(body.reminder_3_days_before || 7),
        Number(body.late_fee_amount || 0)
      )
      .run();

    return c.json(ok({ id }), 201);
  } catch (err: any) {
    return c.json(fail(err?.message || "Failed to create renewal rule"), 500);
  }
});

routes.put("/:id", authMiddleware, permissionMiddleware("membership.manage"), async (c) => {
  try {
    const associationId = requireAssociationId(c);
    const id = c.req.param("id");
    const body = await c.req.json<any>();

    await c.env.DB
      .prepare(
        `
        UPDATE renewal_rules
        SET
          category_id = ?,
          category_name = ?,
          renewal_frequency_months = ?,
          grace_period_days = ?,
          reminder_1_days_before = ?,
          reminder_2_days_before = ?,
          reminder_3_days_before = ?,
          late_fee_amount = ?,
          updated_at = datetime('now')
        WHERE id = ?
          AND association_id = ?
        `
      )
      .bind(
        body.category_id || null,
        body.category_name,
        Number(body.renewal_frequency_months || 12),
        Number(body.grace_period_days || 30),
        Number(body.reminder_1_days_before || 90),
        Number(body.reminder_2_days_before || 30),
        Number(body.reminder_3_days_before || 7),
        Number(body.late_fee_amount || 0),
        id,
        associationId
      )
      .run();

    return c.json(ok({ id }));
  } catch (err: any) {
    return c.json(fail(err?.message || "Failed to update renewal rule"), 500);
  }
});

routes.patch("/:id/status", authMiddleware, permissionMiddleware("membership.manage"), async (c) => {
  try {
    const associationId = requireAssociationId(c);
    const id = c.req.param("id");
    const body = await c.req.json<any>();

    const active = body.is_active === true || body.is_active === 1 ? 1 : 0;

    await c.env.DB
      .prepare(
        `
        UPDATE renewal_rules
        SET is_active = ?, updated_at = datetime('now')
        WHERE id = ?
          AND association_id = ?
        `
      )
      .bind(active, id, associationId)
      .run();

    return c.json(ok({ id, is_active: active }));
  } catch (err: any) {
    return c.json(fail(err?.message || "Failed to update renewal rule status"), 500);
  }
});

export default routes;