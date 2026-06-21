import { Hono } from "hono";
import { ok } from "../../shared/responses/apiResponse";
import { authMiddleware } from "../../shared/middleware/authMiddleware";
import { permissionMiddleware } from "../../shared/middleware/permissionMiddleware";

type Bindings = {
  DB: D1Database;
  JWT_SECRET: string;
};

const auditRoutes = new Hono<{ Bindings: Bindings }>();

auditRoutes.get(
  "/",
  authMiddleware,
  permissionMiddleware("audit.view"),
  async (c) => {
    const result = await c.env.DB
      .prepare(
        `
        SELECT
          id,
          association_id,
          actor_user_id,
          action,
          entity_type,
          entity_id,
          old_values_json,
          new_values_json,
          ip_address,
          created_at
        FROM audit_logs
        ORDER BY created_at DESC
        LIMIT 100
        `
      )
      .all();

    return c.json(ok(result.results ?? []));
  }
);

export default auditRoutes;