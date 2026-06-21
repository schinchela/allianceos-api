import { Hono } from "hono";

import { ok } from "../../../shared/responses/apiResponse";
import { authMiddleware } from "../../../shared/middleware/authMiddleware";
import { permissionMiddleware } from "../../../shared/middleware/permissionMiddleware";

type Bindings = {
  DB: D1Database;
};

const routes = new Hono<{ Bindings: Bindings }>();

// =====================================================
// LIST NOTES
// =====================================================

routes.get(
  "/:applicationId",
  authMiddleware,
  permissionMiddleware("membership.view"),
  async (c) => {
    const applicationId = c.req.param("applicationId");

    const result = await c.env.DB
      .prepare(
        `
        SELECT *
        FROM membership_application_notes
        WHERE application_id = ?
        ORDER BY created_at DESC
        `
      )
      .bind(applicationId)
      .all();

    return c.json(ok(result.results || []));
  }
);

// =====================================================
// CREATE NOTE
// =====================================================

routes.post(
  "/:applicationId",
  authMiddleware,
  permissionMiddleware("membership.manage"),
  async (c) => {
    const applicationId = c.req.param("applicationId");

    const body = await c.req.json<any>();

    const id = crypto.randomUUID();

    await c.env.DB
      .prepare(
        `
        INSERT INTO membership_application_notes (
          id,
          application_id,
          note_text,
          created_by_user_id,
          created_at
        )
        VALUES (
          ?,
          ?,
          ?,
          null,
          datetime('now')
        )
        `
      )
      .bind(
        id,
        applicationId,
        body.note_text
      )
      .run();

    return c.json(
      ok({
        id,
      })
    );
  }
);

export default routes;