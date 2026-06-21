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
          FROM document_types
          WHERE association_id = ?
          ORDER BY sort_order ASC, document_name ASC
          `
        )
        .bind(associationId)
        .all();

      return c.json(ok(result.results || []));
    } catch (err: any) {
      return c.json(fail(err?.message || "Failed to load document types"), 500);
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

      if (!body.document_name) {
        return c.json(fail("Document name is required"), 400);
      }

      const id = crypto.randomUUID();
      const documentKey =
        body.document_key ||
        String(body.document_name)
          .trim()
          .toUpperCase()
          .replace(/[^A-Z0-9]+/g, "_")
          .replace(/^_|_$/g, "");

      await c.env.DB
        .prepare(
          `
          INSERT INTO document_types (
            id,
            association_id,
            document_key,
            document_name,
            description,
            applies_to,
            is_required,
            has_expiry,
            is_active,
            sort_order,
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
          documentKey,
          body.document_name,
          body.description || null,
          body.applies_to || "MEMBER",
          body.is_required === true || body.is_required === 1 ? 1 : 0,
          body.has_expiry === true || body.has_expiry === 1 ? 1 : 0,
          1,
          Number(body.sort_order || 0)
        )
        .run();

      return c.json(ok({ id }), 201);
    } catch (err: any) {
      return c.json(fail(err?.message || "Failed to create document type"), 500);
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
          UPDATE document_types
          SET
            document_key = ?,
            document_name = ?,
            description = ?,
            applies_to = ?,
            is_required = ?,
            has_expiry = ?,
            sort_order = ?,
            updated_at = datetime('now')
          WHERE id = ?
            AND association_id = ?
          `
        )
        .bind(
          body.document_key,
          body.document_name,
          body.description || null,
          body.applies_to || "MEMBER",
          body.is_required === true || body.is_required === 1 ? 1 : 0,
          body.has_expiry === true || body.has_expiry === 1 ? 1 : 0,
          Number(body.sort_order || 0),
          id,
          associationId
        )
        .run();

      return c.json(ok({ id }));
    } catch (err: any) {
      return c.json(fail(err?.message || "Failed to update document type"), 500);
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
          UPDATE document_types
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
      return c.json(fail(err?.message || "Failed to update document type status"), 500);
    }
  }
);

export default routes;