import { Hono } from "hono";
import { ok } from "../../shared/responses/apiResponse";
import { authMiddleware } from "../../shared/middleware/authMiddleware";
import { permissionMiddleware } from "../../shared/middleware/permissionMiddleware";

type Bindings = {
  DB: D1Database;
  JWT_SECRET: string;
};

const rolesRoutes = new Hono<{ Bindings: Bindings }>();

rolesRoutes.get(
  "/",
  authMiddleware,
  permissionMiddleware("roles.manage"),
  async (c) => {
    const result = await c.env.DB
      .prepare(
        `
        SELECT
          r.id,
          r.association_id,
          r.role_key,
          r.role_name,
          r.is_system,
          r.created_at,
          COUNT(DISTINCT ur.user_id) AS users_count,
          COUNT(DISTINCT rp.permission_key) AS permissions_count
        FROM roles r
        LEFT JOIN user_roles ur
          ON ur.role_id = r.id
        LEFT JOIN role_permissions rp
          ON rp.role_id = r.id
        GROUP BY r.id
        ORDER BY r.is_system DESC, r.role_name
        `
      )
      .all();

    return c.json(ok(result.results ?? []));
  }
);

rolesRoutes.get(
  "/permissions",
  authMiddleware,
  permissionMiddleware("roles.manage"),
  async (c) => {
    const result = await c.env.DB
      .prepare(
        `
        SELECT
          permission_key,
          permission_name,
          module_key
        FROM permissions
        ORDER BY module_key, permission_key
        `
      )
      .all();

    return c.json(ok(result.results ?? []));
  }
);

export default rolesRoutes;