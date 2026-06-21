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
          FROM communication_templates
          WHERE association_id = ?
          ORDER BY created_at DESC
          `
        )
        .bind(associationId)
        .all();

      return c.json(ok(result.results || []));
    } catch (err: any) {
      return c.json(fail(err?.message || "Failed to load templates"), 500);
    }
  }
);

routes.get(
  "/:id",
  authMiddleware,
  permissionMiddleware("membership.view"),
  async (c) => {
    try {
      const associationId = requireAssociationId(c);
      const id = String(c.req.param("id"));

      const template = await c.env.DB
        .prepare(
          `
          SELECT *
          FROM communication_templates
          WHERE id = ?
            AND association_id = ?
          LIMIT 1
          `
        )
        .bind(id, associationId)
        .first<any>();

      if (!template) {
        return c.json(fail("Template not found"), 404);
      }

      return c.json(ok(template));
    } catch (err: any) {
      return c.json(fail(err?.message || "Failed to load template"), 500);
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

      if (!body.template_name || !body.channel || !body.body) {
        return c.json(fail("Template name, channel and body are required"), 400);
      }

      const id = crypto.randomUUID();

      await c.env.DB
        .prepare(
          `
          INSERT INTO communication_templates (
            id,
            association_id,
            template_name,
            template_code,
            channel,
            subject,
            body,
            category,
            is_system,
            status,
            created_at,
            updated_at
          )
          VALUES (
            ?,?,?,?,?,?,?,?,?,?,
            datetime('now'),
            datetime('now')
          )
          `
        )
        .bind(
          id,
          associationId,
          body.template_name,
          body.template_code || null,
          String(body.channel || "").toUpperCase(),
          body.subject || null,
          body.body,
          body.category || "GENERAL",
          0,
          "ACTIVE"
        )
        .run();

      return c.json(ok({ id }), 201);
    } catch (err: any) {
      return c.json(fail(err?.message || "Failed to create template"), 500);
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
      const id = String(c.req.param("id"));
      const body = await c.req.json<any>();

      await c.env.DB
        .prepare(
          `
          UPDATE communication_templates
          SET
            template_name = ?,
            template_code = ?,
            channel = ?,
            subject = ?,
            body = ?,
            category = ?,
            updated_at = datetime('now')
          WHERE id = ?
            AND association_id = ?
          `
        )
        .bind(
          body.template_name,
          body.template_code || null,
          String(body.channel || "").toUpperCase(),
          body.subject || null,
          body.body,
          body.category || "GENERAL",
          id,
          associationId
        )
        .run();

      return c.json(ok({ id }));
    } catch (err: any) {
      return c.json(fail(err?.message || "Failed to update template"), 500);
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
      const id = String(c.req.param("id"));
      const body = await c.req.json<any>();

      const status = body.status === "INACTIVE" ? "INACTIVE" : "ACTIVE";

      await c.env.DB
        .prepare(
          `
          UPDATE communication_templates
          SET
            status = ?,
            updated_at = datetime('now')
          WHERE id = ?
            AND association_id = ?
          `
        )
        .bind(status, id, associationId)
        .run();

      return c.json(ok({ id, status }));
    } catch (err: any) {
      return c.json(fail(err?.message || "Failed to update status"), 500);
    }
  }
);

routes.delete(
  "/:id",
  authMiddleware,
  permissionMiddleware("membership.manage"),
  async (c) => {
    try {
      const associationId = requireAssociationId(c);
      const id = String(c.req.param("id"));

      await c.env.DB
        .prepare(
          `
          DELETE FROM communication_templates
          WHERE id = ?
            AND association_id = ?
            AND COALESCE(is_system, 0) = 0
          `
        )
        .bind(id, associationId)
        .run();

      return c.json(ok({ id }));
    } catch (err: any) {
      return c.json(fail(err?.message || "Failed to delete template"), 500);
    }
  }
);

export default routes;