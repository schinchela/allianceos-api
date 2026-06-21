import { Hono } from "hono";

import { ok, fail } from "../../shared/responses/apiResponse";
import { authMiddleware } from "../../shared/middleware/authMiddleware";
import { permissionMiddleware } from "../../shared/middleware/permissionMiddleware";

type Bindings = {
  DB: D1Database;
};

const routes = new Hono<{ Bindings: Bindings }>();

function associationId(c: any): string {
  const id = c.get("associationId");

  if (!id) {
    throw new Error("Association context missing");
  }

  return String(id);
}

/* =======================================================
   GET ALL PROVIDERS
======================================================= */

routes.get(
  "/",
  authMiddleware,
  permissionMiddleware("membership.view"),
  async (c) => {
    try {
      const assocId = associationId(c);

      const result = await c.env.DB
        .prepare(
          `
          SELECT *
          FROM communication_providers
          WHERE association_id = ?
          ORDER BY provider_type, provider_name
          `
        )
        .bind(assocId)
        .all();

      return c.json(
        ok(result.results || [])
      );
    } catch (err: any) {
      return c.json(
        fail(
          err?.message ||
            "Failed to load providers"
        ),
        500
      );
    }
  }
);

/* =======================================================
   CREATE PROVIDER
======================================================= */

routes.post(
  "/",
  authMiddleware,
  permissionMiddleware("membership.manage"),
  async (c) => {
    try {
      const assocId = associationId(c);
      const body = await c.req.json<any>();

      const id = crypto.randomUUID();

      await c.env.DB
        .prepare(
          `
          INSERT INTO communication_providers (
            id,
            association_id,
            provider_type,
            provider_name,
            api_key,
            api_secret,
            sender_name,
            sender_email,
            sender_id,
            is_active,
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
          assocId,
          body.provider_type,
          body.provider_name,
          body.api_key || null,
          body.api_secret || null,
          body.sender_name || null,
          body.sender_email || null,
          body.sender_id || null,
          1
        )
        .run();

      return c.json(
        ok({ id }),
        201
      );
    } catch (err: any) {
      return c.json(
        fail(
          err?.message ||
            "Failed to create provider"
        ),
        500
      );
    }
  }
);

/* =======================================================
   UPDATE PROVIDER
======================================================= */

routes.put(
  "/:id",
  authMiddleware,
  permissionMiddleware("membership.manage"),
  async (c) => {
    try {
      const assocId = associationId(c);

      const id = c.req.param("id");

      const body = await c.req.json<any>();

      await c.env.DB
        .prepare(
          `
          UPDATE communication_providers
          SET
            provider_type = ?,
            provider_name = ?,
            api_key = ?,
            api_secret = ?,
            sender_name = ?,
            sender_email = ?,
            sender_id = ?,
            updated_at = datetime('now')
          WHERE id = ?
          AND association_id = ?
          `
        )
        .bind(
          body.provider_type,
          body.provider_name,
          body.api_key || null,
          body.api_secret || null,
          body.sender_name || null,
          body.sender_email || null,
          body.sender_id || null,
          id,
          assocId
        )
        .run();

      return c.json(
        ok({ id })
      );
    } catch (err: any) {
      return c.json(
        fail(
          err?.message ||
            "Failed to update provider"
        ),
        500
      );
    }
  }
);

/* =======================================================
   ENABLE / DISABLE PROVIDER
======================================================= */

routes.patch(
  "/:id/status",
  authMiddleware,
  permissionMiddleware("membership.manage"),
  async (c) => {
    try {
      const assocId = associationId(c);

      const id = c.req.param("id");

      const body = await c.req.json<any>();

      const active =
        body.is_active === 1 ||
        body.is_active === true
          ? 1
          : 0;

      await c.env.DB
        .prepare(
          `
          UPDATE communication_providers
          SET
            is_active = ?,
            updated_at = datetime('now')
          WHERE id = ?
          AND association_id = ?
          `
        )
        .bind(
          active,
          id,
          assocId
        )
        .run();

      return c.json(
        ok({
          id,
          is_active: active,
        })
      );
    } catch (err: any) {
      return c.json(
        fail(
          err?.message ||
            "Failed to update provider status"
        ),
        500
      );
    }
  }
);

export default routes;