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

const memberCommunicationsRoutes = new Hono<{ Bindings: Bindings }>();

async function getAuth(c: any) {
  const authHeader = c.req.header("Authorization");

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }

  const token = authHeader.substring(7);
  return verifyToken(token, c.env.JWT_SECRET);
}

function communicationLabel(item: any) {
  const channel = item?.communication_channel || "Communication";
  const subject = item?.subject || item?.communication_type || item?.message || "";
  return `${channel}: ${subject}`.trim();
}

memberCommunicationsRoutes.get(
  "/company/:companyId",
  authMiddleware,
  permissionMiddleware("membership.view"),
  async (c) => {
    const companyId = c.req.param("companyId");

    const result = await c.env.DB
      .prepare(
        `
        SELECT *
        FROM member_communications
        WHERE company_id = ?
        ORDER BY created_at DESC
        `
      )
      .bind(companyId)
      .all();

    return c.json(ok(result.results ?? []));
  }
);

memberCommunicationsRoutes.post(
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

    if (!body.company_id || !body.communication_channel || !body.message) {
      return c.json(
        fail("Member, communication channel and message are required"),
        400
      );
    }

    const company = (await c.env.DB
      .prepare(
        `
        SELECT id, company_name, email, phone
        FROM companies
        WHERE id = ?
          AND association_id = ?
        LIMIT 1
        `
      )
      .bind(body.company_id, auth.associationId)
      .first()) as any;

    if (!company) {
      return c.json(fail("Member not found"), 404);
    }

    const status = body.status || "DRAFT";
    const sentAt = status === "SENT" ? new Date().toISOString() : null;

    const id = `comm_${crypto.randomUUID()}`;

    await c.env.DB
      .prepare(
        `
        INSERT INTO member_communications (
          id,
          association_id,
          company_id,
          communication_type,
          communication_channel,
          subject,
          message,
          recipient_name,
          recipient_email,
          recipient_phone,
          status,
          sent_by_user_id,
          sent_at,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
        `
      )
      .bind(
        id,
        auth.associationId,
        body.company_id,
        body.communication_type || "GENERAL",
        body.communication_channel,
        body.subject || null,
        body.message,
        body.recipient_name || company.company_name || null,
        body.recipient_email || company.email || null,
        body.recipient_phone || company.phone || null,
        status,
        userId,
        sentAt
      )
      .run();

    await createTimelineEntry(c.env.DB, {
      organizationId: body.company_id,
      eventType:
        status === "SENT" ? "COMMUNICATION_SENT" : "COMMUNICATION_CREATED",
      eventTitle: status === "SENT" ? "Communication sent" : "Communication created",
      eventDescription: communicationLabel(body),
      sourceModule: "membership.communications",
      sourceRecordId: id,
      createdBy: userId,
    });

    return c.json(ok({ id }), 201);
  }
);

memberCommunicationsRoutes.put(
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

    if (!body.communication_channel || !body.message) {
      return c.json(fail("Communication channel and message are required"), 400);
    }

    const existing = (await c.env.DB
      .prepare(
        `
        SELECT id, company_id, communication_channel, subject, communication_type, message, status
        FROM member_communications
        WHERE id = ?
          AND association_id = ?
        LIMIT 1
        `
      )
      .bind(id, auth.associationId)
      .first()) as any;

    if (!existing) {
      return c.json(fail("Communication not found"), 404);
    }

    const status = body.status || "DRAFT";
    const sentAt = status === "SENT" ? new Date().toISOString() : null;

    await c.env.DB
      .prepare(
        `
        UPDATE member_communications
        SET
          communication_type = ?,
          communication_channel = ?,
          subject = ?,
          message = ?,
          recipient_name = ?,
          recipient_email = ?,
          recipient_phone = ?,
          status = ?,
          sent_at = COALESCE(?, sent_at),
          updated_at = datetime('now')
        WHERE id = ?
          AND association_id = ?
        `
      )
      .bind(
        body.communication_type || "GENERAL",
        body.communication_channel,
        body.subject || null,
        body.message,
        body.recipient_name || null,
        body.recipient_email || null,
        body.recipient_phone || null,
        status,
        sentAt,
        id,
        auth.associationId
      )
      .run();

    await createTimelineEntry(c.env.DB, {
      organizationId: existing.company_id,
      eventType: "COMMUNICATION_UPDATED",
      eventTitle: "Communication updated",
      eventDescription: communicationLabel(body),
      sourceModule: "membership.communications",
      sourceRecordId: id,
      createdBy: userId,
    });

    if (existing.status !== status) {
      await createTimelineEntry(c.env.DB, {
        organizationId: existing.company_id,
        eventType: "COMMUNICATION_STATUS_CHANGED",
        eventTitle: "Communication status changed",
        eventDescription: `${communicationLabel(body)} changed from ${
          existing.status
        } to ${status}`,
        sourceModule: "membership.communications",
        sourceRecordId: id,
        createdBy: userId,
      });
    }

    return c.json(ok({ id }));
  }
);

memberCommunicationsRoutes.patch(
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

    if (!["DRAFT", "SENT", "FAILED", "CANCELLED"].includes(status)) {
      return c.json(fail("Invalid communication status"), 400);
    }

    const existing = (await c.env.DB
      .prepare(
        `
        SELECT id, company_id, communication_channel, subject, communication_type, message, status
        FROM member_communications
        WHERE id = ?
          AND association_id = ?
        LIMIT 1
        `
      )
      .bind(id, auth.associationId)
      .first()) as any;

    if (!existing) {
      return c.json(fail("Communication not found"), 404);
    }

    const sentAt = status === "SENT" ? new Date().toISOString() : null;

    await c.env.DB
      .prepare(
        `
        UPDATE member_communications
        SET status = ?,
            sent_at = COALESCE(?, sent_at),
            updated_at = datetime('now')
        WHERE id = ?
          AND association_id = ?
        `
      )
      .bind(status, sentAt, id, auth.associationId)
      .run();

    await createTimelineEntry(c.env.DB, {
      organizationId: existing.company_id,
      eventType: "COMMUNICATION_STATUS_CHANGED",
      eventTitle: "Communication status changed",
      eventDescription: `${communicationLabel(existing)} changed from ${
        existing.status
      } to ${status}`,
      sourceModule: "membership.communications",
      sourceRecordId: id,
      createdBy: userId,
    });

    return c.json(ok({ id, status }));
  }
);

memberCommunicationsRoutes.delete(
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
        SELECT id, company_id, communication_channel, subject, communication_type, message
        FROM member_communications
        WHERE id = ?
          AND association_id = ?
        LIMIT 1
        `
      )
      .bind(id, auth.associationId)
      .first()) as any;

    if (!existing) {
      return c.json(fail("Communication not found"), 404);
    }

    await c.env.DB
      .prepare(
        `
        DELETE FROM member_communications
        WHERE id = ?
          AND association_id = ?
        `
      )
      .bind(id, auth.associationId)
      .run();

    await createTimelineEntry(c.env.DB, {
      organizationId: existing.company_id,
      eventType: "COMMUNICATION_DELETED",
      eventTitle: "Communication deleted",
      eventDescription: communicationLabel(existing),
      sourceModule: "membership.communications",
      sourceRecordId: id,
      createdBy: userId,
    });

    return c.json(ok({ id }));
  }
);

export default memberCommunicationsRoutes;