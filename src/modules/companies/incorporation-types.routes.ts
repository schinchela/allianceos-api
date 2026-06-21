import { Hono } from "hono";

import { ok, fail } from "../../shared/responses/apiResponse";
import { authMiddleware } from "../../shared/middleware/authMiddleware";
import { permissionMiddleware } from "../../shared/middleware/permissionMiddleware";

type Bindings = {
  DB: D1Database;
};

const routes = new Hono<{ Bindings: Bindings }>();

routes.get(
  "/",
  authMiddleware,
  permissionMiddleware("membership.view"),
  async (c) => {
    const result = await c.env.DB
      .prepare(
        `
        SELECT *
        FROM incorporation_types
        ORDER BY sort_order ASC, type_name ASC
        `
      )
      .all();

    return c.json(ok(result.results || []));
  }
);

routes.post(
  "/",
  authMiddleware,
  permissionMiddleware("membership.manage"),
  async (c) => {
    const body = await c.req.json<any>();

    if (!body.type_name) {
      return c.json(fail("Type name is required"), 400);
    }

    const id = crypto.randomUUID();
    const typeKey =
      body.type_key ||
      String(body.type_name)
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, "_")
        .replace(/^_|_$/g, "");

    await c.env.DB
      .prepare(
        `
        INSERT INTO incorporation_types (
          id,
          type_key,
          type_name,
          is_active,
          sort_order,
          created_at,
          updated_at
        )
        VALUES (
          ?,?,?,?,?,datetime('now'),datetime('now')
        )
        `
      )
      .bind(
        id,
        typeKey,
        body.type_name,
        body.is_active ?? 1,
        Number(body.sort_order || 0)
      )
      .run();

    return c.json(ok({ id }), 201);
  }
);

routes.put(
  "/:id",
  authMiddleware,
  permissionMiddleware("membership.manage"),
  async (c) => {
    const id = c.req.param("id");
    const body = await c.req.json<any>();

    await c.env.DB
      .prepare(
        `
        UPDATE incorporation_types
        SET
          type_key = ?,
          type_name = ?,
          sort_order = ?,
          updated_at = datetime('now')
        WHERE id = ?
        `
      )
      .bind(
        body.type_key,
        body.type_name,
        Number(body.sort_order || 0),
        id
      )
      .run();

    return c.json(ok({ id }));
  }
);

routes.patch(
  "/:id/status",
  authMiddleware,
  permissionMiddleware("membership.manage"),
  async (c) => {
    const id = c.req.param("id");
    const body = await c.req.json<any>();

    const active = body.is_active === true || body.is_active === 1 ? 1 : 0;

    await c.env.DB
      .prepare(
        `
        UPDATE incorporation_types
        SET
          is_active = ?,
          updated_at = datetime('now')
        WHERE id = ?
        `
      )
      .bind(active, id)
      .run();

    return c.json(ok({ id, is_active: active }));
  }
);

export default routes;