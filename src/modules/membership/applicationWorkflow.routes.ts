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
          FROM application_workflow_steps
          WHERE association_id = ?
          ORDER BY sort_order ASC, status_name ASC
          `
        )
        .bind(associationId)
        .all();

      return c.json(ok(result.results || []));
    } catch (err: any) {
      return c.json(fail(err?.message || "Failed to load workflow steps"), 500);
    }
  }
);

routes.post(
  "/",
  authMiddleware,
  permissionMiddleware("membership.manage"),
  async (c) => {
    try {
      const associationId = requireAssociationId(c);
      const body = await c.req.json<any>();

      if (!body.status_name) {
        return c.json(fail("Status name is required"), 400);
      }

      const id = crypto.randomUUID();

      const statusKey =
        body.status_key ||
        String(body.status_name)
          .trim()
          .toUpperCase()
          .replace(/[^A-Z0-9]+/g, "_")
          .replace(/^_|_$/g, "");

      await c.env.DB
        .prepare(
          `
          INSERT INTO application_workflow_steps (
            id,
            association_id,
            status_key,
            status_name,
            description,
            sort_order,
            is_terminal,
            is_active,
            created_at,
            updated_at
          )
          VALUES (
            ?,?,?,?,?,?,?,1,
            datetime('now'),
            datetime('now')
          )
          `
        )
        .bind(
          id,
          associationId,
          statusKey,
          body.status_name,
          body.description || null,
          Number(body.sort_order || 0),
          body.is_terminal === true || body.is_terminal === 1 ? 1 : 0
        )
        .run();

      return c.json(ok({ id }), 201);
    } catch (err: any) {
      return c.json(fail(err?.message || "Failed to create workflow step"), 500);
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
          UPDATE application_workflow_steps
          SET
            status_key = ?,
            status_name = ?,
            description = ?,
            sort_order = ?,
            is_terminal = ?,
            updated_at = datetime('now')
          WHERE id = ?
            AND association_id = ?
          `
        )
        .bind(
          body.status_key,
          body.status_name,
          body.description || null,
          Number(body.sort_order || 0),
          body.is_terminal === true || body.is_terminal === 1 ? 1 : 0,
          id,
          associationId
        )
        .run();

      return c.json(ok({ id }));
    } catch (err: any) {
      return c.json(fail(err?.message || "Failed to update workflow step"), 500);
    }
  }
);

routes.patch(
  "/:id/status",
  authMiddleware,
  permissionMiddleware("membership.manage"),
  async (c) => {
    try {
      const associationId = requireAssociationId(c);
      const id = c.req.param("id");
      const body = await c.req.json<any>();

      const active = body.is_active === true || body.is_active === 1 ? 1 : 0;

      await c.env.DB
        .prepare(
          `
          UPDATE application_workflow_steps
          SET
            is_active = ?,
            updated_at = datetime('now')
          WHERE id = ?
            AND association_id = ?
          `
        )
        .bind(active, id, associationId)
        .run();

      return c.json(ok({ id, is_active: active }));
    } catch (err: any) {
      return c.json(fail(err?.message || "Failed to update workflow status"), 500);
    }
  }
);

export default routes;