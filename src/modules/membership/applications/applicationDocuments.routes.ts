import { Hono } from "hono";

import { ok, fail } from "../../../shared/responses/apiResponse";
import { authMiddleware } from "../../../shared/middleware/authMiddleware";
import { permissionMiddleware } from "../../../shared/middleware/permissionMiddleware";

type Bindings = {
  DB: D1Database;
};

const routes = new Hono<{ Bindings: Bindings }>();

routes.get(
  "/:applicationId",
  authMiddleware,
  permissionMiddleware("membership.view"),
  async (c) => {
    const applicationId = String(c.req.param("applicationId"));
    const associationId = c.get("associationId");

    if (!associationId) {
      return c.json(fail("Association context missing"), 400);
    }

    const result = await c.env.DB
      .prepare(
        `
        SELECT *
        FROM membership_application_documents
        WHERE application_id = ?
        ORDER BY created_at DESC
        `
      )
      .bind(applicationId)
      .all();

    return c.json(ok(result.results || []));
  }
);

routes.post(
  "/:applicationId",
  authMiddleware,
  permissionMiddleware("membership.manage"),
  async (c) => {
    const applicationId = String(c.req.param("applicationId"));
    const associationId = c.get("associationId");
    const body = await c.req.json<any>();

    if (!associationId) {
      return c.json(fail("Association context missing"), 400);
    }

    if (!body.document_name) {
      return c.json(fail("Document name is required"), 400);
    }

    const id = crypto.randomUUID();

    await c.env.DB
      .prepare(
        `
        INSERT INTO membership_application_documents (
          id,
          application_id,
          document_name,
          document_type,
          file_url,
          status,
          remarks,
          created_at,
          updated_at
        )
        VALUES (
          ?,
          ?,
          ?,
          ?,
          ?,
          'UPLOADED',
          ?,
          datetime('now'),
          datetime('now')
        )
        `
      )
      .bind(
        id,
        applicationId,
        body.document_name,
        body.document_type || null,
        body.file_url || null,
        body.remarks || null
      )
      .run();

    return c.json(ok({ id }), 201);
  }
);

routes.patch(
  "/:documentId/status",
  authMiddleware,
  permissionMiddleware("membership.manage"),
  async (c) => {
    const documentId = String(c.req.param("documentId"));
    const associationId = c.get("associationId");
    const body = await c.req.json<any>();

    if (!associationId) {
      return c.json(fail("Association context missing"), 400);
    }

    const status = String(body.status || "").toUpperCase();

    if (!["UPLOADED", "VERIFIED", "REJECTED", "PENDING"].includes(status)) {
      return c.json(fail("Invalid document status"), 400);
    }

    await c.env.DB
      .prepare(
        `
        UPDATE membership_application_documents
        SET
          status = ?,
          remarks = ?,
          updated_at = datetime('now')
        WHERE id = ?
        `
      )
      .bind(status, body.remarks || null, documentId)
      .run();

    return c.json(ok({ id: documentId, status }));
  }
);

routes.delete(
  "/:documentId",
  authMiddleware,
  permissionMiddleware("membership.manage"),
  async (c) => {
    const documentId = String(c.req.param("documentId"));
    const associationId = c.get("associationId");

    if (!associationId) {
      return c.json(fail("Association context missing"), 400);
    }

    await c.env.DB
      .prepare(
        `
        DELETE FROM membership_application_documents
        WHERE id = ?
        `
      )
      .bind(documentId)
      .run();

    return c.json(ok({ id: documentId }));
  }
);

export default routes;