import { Hono } from "hono";
import { ok } from "../../shared/responses/apiResponse";
import { authMiddleware } from "../../shared/middleware/authMiddleware";
import { permissionMiddleware } from "../../shared/middleware/permissionMiddleware";

type Bindings = {
  DB: D1Database;
  JWT_SECRET: string;
};

const usersRoutes = new Hono<{ Bindings: Bindings }>();

usersRoutes.get(
  "/",
  authMiddleware,
  permissionMiddleware("users.manage"),
  async (c) => {
    const result = await c.env.DB
      .prepare(`
        SELECT
          id,
          name,
          email,
          user_type,
          status,
          created_at
        FROM users
        ORDER BY created_at DESC
      `)
      .all();

    return c.json(ok(result.results ?? []));
  }
);

export default usersRoutes;