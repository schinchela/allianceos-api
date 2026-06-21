import { Hono } from "hono";
import { ok, fail } from "../../shared/responses/apiResponse";
import { verifyToken } from "../../shared/auth/token";
import { authMiddleware } from "../../shared/middleware/authMiddleware";
import { permissionMiddleware } from "../../shared/middleware/permissionMiddleware";
import { createTimelineEntry } from "../../shared/services/timeline.service";

type Bindings = {
  DB: D1Database;
  JWT_SECRET: string;
};

const memberDocumentsRoutes = new Hono<{ Bindings: Bindings }>();

async function getAuth(c: any) {
  const authHeader = c.req.header("Authorization");

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }

  const token = authHeader.substring(7);
  return verifyToken(token, c.env.JWT_SECRET);
}

function documentLabel(document: any) {
  return `${document?.document_type || "Document"}: ${
    document?.document_name || ""
  }`.trim();
}

memberDocumentsRoutes.get(
  "/company/:companyId",
  authMiddleware,
  permissionMiddleware("membership.view"),
  async (c) => {
    const companyId = c.req.param("companyId");

    const result = await c.env.DB
      .prepare(
        `
        SELECT *
        FROM member_documents
        WHERE company_id = ?
        ORDER BY uploaded_at DESC
        `
      )
      .bind(companyId)
      .all();

    return c.json(ok(result.results ?? []));
  }
);

memberDocumentsRoutes.post(
  "/",
  authMiddleware,
  permissionMiddleware("membership.manage"),
  async (c) => {
    const auth = await getAuth(c);
    const userId = c.get("userId") || auth?.sub || null;

    if (!auth?.associationId) {
      return c.json(fail("Association context is required"), 400);
    }

    const body = await c.req.json<any>();

    if (!body.company_id || !body.document_type || !body.document_name) {
      return c.json(
        fail("Member, document type and document name are required"),
        400
      );
    }

    const company = await c.env.DB
      .prepare(
        `
        SELECT id
        FROM companies
        WHERE id = ?
          AND association_id = ?
        LIMIT 1
        `
      )
      .bind(body.company_id, auth.associationId)
      .first();

    if (!company) {
      return c.json(fail("Member not found"), 404);
    }

    const id = `doc_${crypto.randomUUID()}`;

    await c.env.DB
      .prepare(
        `
        INSERT INTO member_documents (
          id,
          association_id,
          company_id,
          document_type,
          document_name,
          file_url,
          file_name,
          file_size,
          mime_type,
          issue_date,
          expiry_date,
          status,
          notes,
          uploaded_by_user_id,
          uploaded_at,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'), datetime('now'))
        `
      )
      .bind(
        id,
        auth.associationId,
        body.company_id,
        body.document_type,
        body.document_name,
        body.file_url || null,
        body.file_name || null,
        Number(body.file_size || 0),
        body.mime_type || null,
        body.issue_date || null,
        body.expiry_date || null,
        body.status || "UPLOADED",
        body.notes || null,
        userId
      )
      .run();

    await createTimelineEntry(c.env.DB, {
      organizationId: body.company_id,
      eventType: "DOCUMENT_UPLOADED",
      eventTitle: "Document uploaded",
      eventDescription: documentLabel(body),
      sourceModule: "membership.documents",
      sourceRecordId: id,
      createdBy: userId,
    });

    return c.json(ok({ id }), 201);
  }
);

memberDocumentsRoutes.put(
  "/:id",
  authMiddleware,
  permissionMiddleware("membership.manage"),
  async (c) => {
    const auth = await getAuth(c);
    const userId = c.get("userId") || auth?.sub || null;

    if (!auth?.associationId) {
      return c.json(fail("Association context is required"), 400);
    }

    const id = c.req.param("id");
    const body = await c.req.json<any>();

    if (!body.document_type || !body.document_name) {
      return c.json(fail("Document type and name are required"), 400);
    }

    const existing = (await c.env.DB
      .prepare(
        `
        SELECT id, company_id, document_type, document_name, status
        FROM member_documents
        WHERE id = ?
          AND association_id = ?
        LIMIT 1
        `
      )
      .bind(id, auth.associationId)
      .first()) as any;

    if (!existing) {
      return c.json(fail("Document not found"), 404);
    }

    await c.env.DB
      .prepare(
        `
        UPDATE member_documents
        SET
          document_type = ?,
          document_name = ?,
          file_url = ?,
          file_name = ?,
          file_size = ?,
          mime_type = ?,
          issue_date = ?,
          expiry_date = ?,
          status = ?,
          notes = ?,
          updated_at = datetime('now')
        WHERE id = ?
          AND association_id = ?
        `
      )
      .bind(
        body.document_type,
        body.document_name,
        body.file_url || null,
        body.file_name || null,
        Number(body.file_size || 0),
        body.mime_type || null,
        body.issue_date || null,
        body.expiry_date || null,
        body.status || "UPLOADED",
        body.notes || null,
        id,
        auth.associationId
      )
      .run();

    await createTimelineEntry(c.env.DB, {
      organizationId: existing.company_id,
      eventType: "DOCUMENT_UPDATED",
      eventTitle: "Document updated",
      eventDescription: documentLabel(body),
      sourceModule: "membership.documents",
      sourceRecordId: id,
      createdBy: userId,
    });

    return c.json(ok({ id }));
  }
);

memberDocumentsRoutes.patch(
  "/:id/status",
  authMiddleware,
  permissionMiddleware("membership.manage"),
  async (c) => {
    const auth = await getAuth(c);
    const userId = c.get("userId") || auth?.sub || null;

    if (!auth?.associationId) {
      return c.json(fail("Association context is required"), 400);
    }

    const id = c.req.param("id");
    const body = await c.req.json<{ status?: string }>();

    const status = (body.status || "").toUpperCase();

    if (
      !["UPLOADED", "VERIFIED", "EXPIRED", "REJECTED", "ARCHIVED"].includes(
        status
      )
    ) {
      return c.json(fail("Invalid document status"), 400);
    }

    const existing = (await c.env.DB
      .prepare(
        `
        SELECT id, company_id, document_type, document_name, status
        FROM member_documents
        WHERE id = ?
          AND association_id = ?
        LIMIT 1
        `
      )
      .bind(id, auth.associationId)
      .first()) as any;

    if (!existing) {
      return c.json(fail("Document not found"), 404);
    }

    await c.env.DB
      .prepare(
        `
        UPDATE member_documents
        SET status = ?,
            updated_at = datetime('now')
        WHERE id = ?
          AND association_id = ?
        `
      )
      .bind(status, id, auth.associationId)
      .run();

    await createTimelineEntry(c.env.DB, {
      organizationId: existing.company_id,
      eventType: "DOCUMENT_STATUS_CHANGED",
      eventTitle: "Document status changed",
      eventDescription: `${documentLabel(existing)} changed from ${
        existing.status
      } to ${status}`,
      sourceModule: "membership.documents",
      sourceRecordId: id,
      createdBy: userId,
    });

    return c.json(ok({ id, status }));
  }
);

memberDocumentsRoutes.delete(
  "/:id",
  authMiddleware,
  permissionMiddleware("membership.manage"),
  async (c) => {
    const auth = await getAuth(c);
    const userId = c.get("userId") || auth?.sub || null;

    if (!auth?.associationId) {
      return c.json(fail("Association context is required"), 400);
    }

    const id = c.req.param("id");

    const existing = (await c.env.DB
      .prepare(
        `
        SELECT id, company_id, document_type, document_name
        FROM member_documents
        WHERE id = ?
          AND association_id = ?
        LIMIT 1
        `
      )
      .bind(id, auth.associationId)
      .first()) as any;

    if (!existing) {
      return c.json(fail("Document not found"), 404);
    }

    await c.env.DB
      .prepare(
        `
        DELETE FROM member_documents
        WHERE id = ?
          AND association_id = ?
        `
      )
      .bind(id, auth.associationId)
      .run();

    await createTimelineEntry(c.env.DB, {
      organizationId: existing.company_id,
      eventType: "DOCUMENT_DELETED",
      eventTitle: "Document deleted",
      eventDescription: documentLabel(existing),
      sourceModule: "membership.documents",
      sourceRecordId: id,
      createdBy: userId,
    });

    return c.json(ok({ id }));
  }
);

export default memberDocumentsRoutes;