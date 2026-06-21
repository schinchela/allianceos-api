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
        SELECT
          cd.*,
          ct.template_name,
          ct.channel,
          ct.subject
        FROM communication_defaults cd
        LEFT JOIN communication_templates ct
          ON ct.id = cd.template_id
        WHERE cd.association_id = ?
        ORDER BY cd.default_name ASC
        `
      )
      .bind(associationId)
      .all();

    return c.json(ok(result.results || []));
  } catch (err: any) {
    return c.json(fail(err?.message || "Failed to load communication defaults"), 500);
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
        UPDATE communication_defaults
        SET
          template_id = ?,
          is_active = ?,
          updated_at = datetime('now')
        WHERE id = ?
          AND association_id = ?
        `
      )
      .bind(
        body.template_id || null,
        body.is_active === false || body.is_active === 0 ? 0 : 1,
        id,
        associationId
      )
      .run();

    return c.json(ok({ id }));
  } catch (err: any) {
    return c.json(fail(err?.message || "Failed to update communication default"), 500);
  }
});

export default routes;