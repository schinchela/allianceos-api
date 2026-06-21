import { Hono } from "hono";
import { ok, fail } from "../../shared/responses/apiResponse";
import { verifyToken } from "../../shared/auth/token";
import { authMiddleware } from "../../shared/middleware/authMiddleware";
import { permissionMiddleware } from "../../shared/middleware/permissionMiddleware";

type Bindings = {
  DB: D1Database;
  JWT_SECRET: string;
};

const communicationsCenterRoutes = new Hono<{ Bindings: Bindings }>();

async function getAuth(c: any) {
  const authHeader = c.req.header("Authorization");

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }

  const token = authHeader.substring(7);
  return verifyToken(token, c.env.JWT_SECRET);
}

communicationsCenterRoutes.get(
  "/",
  authMiddleware,
  permissionMiddleware("membership.view"),
  async (c) => {
    const auth = await getAuth(c);

    if (!auth?.associationId) {
      return c.json(fail("Association context is required"), 400);
    }

    const status = c.req.query("status")?.trim() || "";
    const channel = c.req.query("channel")?.trim() || "";
    const search = c.req.query("search")?.trim() || "";

    const where: string[] = ["mcx.association_id = ?"];
    const params: any[] = [auth.associationId];

    if (status) {
      where.push("mcx.status = ?");
      params.push(status);
    }

    if (channel) {
      where.push("mcx.communication_channel = ?");
      params.push(channel);
    }

    if (search) {
      where.push(`
        (
          co.company_name LIKE ?
          OR co.membership_number LIKE ?
          OR mcx.subject LIKE ?
          OR mcx.message LIKE ?
          OR mcx.recipient_name LIKE ?
          OR mcx.recipient_email LIKE ?
          OR mcx.recipient_phone LIKE ?
        )
      `);

      const like = `%${search}%`;
      params.push(like, like, like, like, like, like, like);
    }

    const result = await c.env.DB
      .prepare(
        `
        SELECT
          mcx.*,
          co.company_name,
          co.membership_number,
          co.status AS member_status,
          co.email AS company_email,
          co.phone AS company_phone,
          mcat.category_code,
          mcat.category_name
        FROM member_communications mcx
        JOIN companies co
          ON co.id = mcx.company_id
        LEFT JOIN membership_categories mcat
          ON mcat.id = co.membership_category_id
        WHERE ${where.join(" AND ")}
        ORDER BY
          CASE
            WHEN mcx.status = 'DRAFT' THEN 0
            WHEN mcx.status = 'FAILED' THEN 1
            WHEN mcx.status = 'SENT' THEN 2
            ELSE 3
          END,
          mcx.created_at DESC
        `
      )
      .bind(...params)
      .all();

    return c.json(ok(result.results ?? []));
  }
);

communicationsCenterRoutes.get(
  "/summary",
  authMiddleware,
  permissionMiddleware("membership.view"),
  async (c) => {
    const auth = await getAuth(c);

    if (!auth?.associationId) {
      return c.json(fail("Association context is required"), 400);
    }

    const result = await c.env.DB
      .prepare(
        `
        SELECT
          communication_channel,
          status
        FROM member_communications
        WHERE association_id = ?
        `
      )
      .bind(auth.associationId)
      .all();

    const rows = result.results ?? [];

    return c.json(
      ok({
        total: rows.length,
        drafts: rows.filter((r: any) => r.status === "DRAFT").length,
        sent: rows.filter((r: any) => r.status === "SENT").length,
        failed: rows.filter((r: any) => r.status === "FAILED").length,
        emails: rows.filter(
          (r: any) => r.communication_channel === "EMAIL"
        ).length,
        whatsapps: rows.filter(
          (r: any) => r.communication_channel === "WHATSAPP"
        ).length,
      })
    );
  }
);

communicationsCenterRoutes.patch(
  "/:id/status",
  authMiddleware,
  permissionMiddleware("membership.manage"),
  async (c) => {
    const auth = await getAuth(c);

    if (!auth?.associationId) {
      return c.json(fail("Association context is required"), 400);
    }

    const id = c.req.param("id");
    const body = await c.req.json<{ status?: string }>();

    const status = (body.status || "").toUpperCase();

    if (!["DRAFT", "SENT", "FAILED", "CANCELLED"].includes(status)) {
      return c.json(fail("Invalid communication status"), 400);
    }

    const existing = await c.env.DB
      .prepare(
        `
        SELECT id
        FROM member_communications
        WHERE id = ?
          AND association_id = ?
        LIMIT 1
        `
      )
      .bind(id, auth.associationId)
      .first();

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

    return c.json(ok({ id, status }));
  }
);

export default communicationsCenterRoutes;