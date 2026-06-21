import { Hono } from "hono";
import { ok } from "../../shared/responses/apiResponse";
import { authMiddleware } from "../../shared/middleware/authMiddleware";
import { permissionMiddleware } from "../../shared/middleware/permissionMiddleware";

type Bindings = {
  DB: D1Database;
  JWT_SECRET: string;
};

const modulesRoutes = new Hono<{ Bindings: Bindings }>();

modulesRoutes.get(
  "/",
  authMiddleware,
  permissionMiddleware("modules.manage"),
  async (c) => {
    const result = await c.env.DB
      .prepare(
        `
        SELECT
          id,
          module_key,
          module_name,
          description,
          is_core,
          is_active,
          sort_order,
          created_at,
          updated_at
        FROM platform_modules
        ORDER BY sort_order
        `
      )
      .all();

    return c.json(ok(result.results ?? []));
  }
);

export default modulesRoutes;