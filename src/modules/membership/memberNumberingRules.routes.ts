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

routes.get(
  "/",
  authMiddleware,
  permissionMiddleware("membership.view"),
  async (c) => {
    try {
      const associationId = requireAssociationId(c);

      const result = await c.env.DB
        .prepare(
          `
          SELECT *
          FROM member_numbering_rules
          WHERE association_id = ?
          ORDER BY created_at DESC
          `
        )
        .bind(associationId)
        .all();

      return c.json(ok(result.results || []));
    } catch (err: any) {
      return c.json(fail(err?.message || "Failed to load numbering rules"), 500);
    }
  }
);

routes.put(
  "/:id",
  authMiddleware,
  permissionMiddleware("membership.manage"),
  async (c) => {
    try {
      const associationId = requireAssociationId(c);
      const id = c.req.param("id");
      const body = await c.req.json<any>();

      await c.env.DB
        .prepare(
          `
          UPDATE member_numbering_rules
          SET
            rule_name = ?,
            prefix = ?,
            include_year = ?,
            year_format = ?,
            separator = ?,
            next_sequence = ?,
            padding_length = ?,
            is_active = ?,
            updated_at = datetime('now')
          WHERE id = ?
            AND association_id = ?
          `
        )
        .bind(
          body.rule_name,
          body.prefix,
          body.include_year === true || body.include_year === 1 ? 1 : 0,
          body.year_format || "YYYY",
          body.separator || "-",
          Number(body.next_sequence || 1),
          Number(body.padding_length || 4),
          body.is_active === false || body.is_active === 0 ? 0 : 1,
          id,
          associationId
        )
        .run();

      return c.json(ok({ id }));
    } catch (err: any) {
      return c.json(fail(err?.message || "Failed to update numbering rule"), 500);
    }
  }
);

export default routes;