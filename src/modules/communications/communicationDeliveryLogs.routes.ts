import { Hono } from "hono";

import { ok, fail } from "../../shared/responses/apiResponse";
import { authMiddleware } from "../../shared/middleware/authMiddleware";

type Bindings = {
  DB: D1Database;
};

const routes = new Hono<{ Bindings: Bindings }>();

function associationId(c: any) {
  const id = c.get("associationId");

  if (!id) {
    throw new Error("Association context missing");
  }

  return String(id);
}

routes.get(
  "/",
  authMiddleware,
  async (c) => {
    try {
      const assocId = associationId(c);

      const result = await c.env.DB
        .prepare(`
          SELECT *
          FROM communication_delivery_logs
          WHERE association_id = ?
          ORDER BY created_at DESC
        `)
        .bind(assocId)
        .all();

      return c.json(ok(result.results || []));
    } catch (err: any) {
      return c.json(
        fail(err?.message || "Failed to load logs"),
        500
      );
    }
  }
);

routes.get(
  "/:id",
  authMiddleware,
  async (c) => {
    try {
      const assocId = associationId(c);
      const id = c.req.param("id");

      const row = await c.env.DB
        .prepare(`
          SELECT *
          FROM communication_delivery_logs
          WHERE id = ?
          AND association_id = ?
          LIMIT 1
        `)
        .bind(id, assocId)
        .first();

      if (!row) {
        return c.json(fail("Log not found"), 404);
      }

      return c.json(ok(row));
    } catch (err: any) {
      return c.json(
        fail(err?.message || "Failed to load log"),
        500
      );
    }
  }
);

export default routes;