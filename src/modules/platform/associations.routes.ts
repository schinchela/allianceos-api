import { Hono } from "hono";
import { ok } from "../../shared/responses/apiResponse";
import { authMiddleware } from "../../shared/middleware/authMiddleware";
import { permissionMiddleware } from "../../shared/middleware/permissionMiddleware";

type Bindings = {
  DB: D1Database;
  JWT_SECRET: string;
};

const associationsRoutes = new Hono<{ Bindings: Bindings }>();

associationsRoutes.get(
  "/",
  authMiddleware,
  permissionMiddleware("associations.manage"),
  async (c) => {
    const result = await c.env.DB
      .prepare(
        `
        SELECT
          id,
          name,
          slug,
          domain,
          status,
          timezone,
          currency,
          created_at,
          updated_at
        FROM associations
        ORDER BY created_at DESC
        `
      )
      .all();

    return c.json(ok(result.results ?? []));
  }
);

export default associationsRoutes;