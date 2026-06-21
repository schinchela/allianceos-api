import { Hono } from "hono";
import { ok, fail } from "../../shared/responses/apiResponse";
import { verifyToken } from "../../shared/auth/token";
import { authMiddleware } from "../../shared/middleware/authMiddleware";
import { permissionMiddleware } from "../../shared/middleware/permissionMiddleware";

type Bindings = {
  DB: D1Database;
  JWT_SECRET: string;
};

const documentComplianceRoutes = new Hono<{ Bindings: Bindings }>();

async function getAuth(c: any) {
  const authHeader = c.req.header("Authorization");

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }

  const token = authHeader.substring(7);
  return verifyToken(token, c.env.JWT_SECRET);
}

documentComplianceRoutes.get(
  "/",
  authMiddleware,
  permissionMiddleware("membership.view"),
  async (c) => {
    const auth = await getAuth(c);

    if (!auth?.associationId) {
      return c.json(fail("Association context is required"), 400);
    }

    const status = c.req.query("status")?.trim() || "";
    const search = c.req.query("search")?.trim() || "";

    const where: string[] = ["md.association_id = ?"];
    const params: any[] = [auth.associationId];

    if (status === "EXPIRING") {
      where.push(`
        md.expiry_date IS NOT NULL
        AND date(md.expiry_date) >= date('now')
        AND date(md.expiry_date) <= date('now', '+30 days')
      `);
    }

    if (status === "EXPIRED") {
      where.push(`
        md.expiry_date IS NOT NULL
        AND date(md.expiry_date) < date('now')
      `);
    }

    if (status === "VALID") {
      where.push(`
        (
          md.expiry_date IS NULL
          OR date(md.expiry_date) > date('now', '+30 days')
        )
      `);
    }

    if (search) {
      where.push(`
        (
          co.company_name LIKE ?
          OR co.membership_number LIKE ?
          OR md.document_name LIKE ?
          OR md.document_type LIKE ?
        )
      `);

      const like = `%${search}%`;
      params.push(like, like, like, like);
    }

    const result = await c.env.DB
      .prepare(
        `
        SELECT
          md.*,
          co.company_name,
          co.membership_number,
          co.status AS member_status,
          co.email,
          co.phone,
          mc.category_code,
          mc.category_name
        FROM member_documents md
        JOIN companies co
          ON co.id = md.company_id
        LEFT JOIN membership_categories mc
          ON mc.id = co.membership_category_id
        WHERE ${where.join(" AND ")}
        ORDER BY
          CASE
            WHEN md.expiry_date IS NOT NULL
              AND date(md.expiry_date) < date('now') THEN 0
            WHEN md.expiry_date IS NOT NULL
              AND date(md.expiry_date) <= date('now', '+30 days') THEN 1
            ELSE 2
          END,
          md.expiry_date ASC,
          md.created_at DESC
        `
      )
      .bind(...params)
      .all();

    return c.json(ok(result.results ?? []));
  }
);

documentComplianceRoutes.get(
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
        SELECT status, expiry_date
        FROM member_documents
        WHERE association_id = ?
        `
      )
      .bind(auth.associationId)
      .all();

    const rows = result.results ?? [];
    const today = new Date();

    const expired = rows.filter((d: any) => {
      if (!d.expiry_date) return false;
      return new Date(d.expiry_date) < today;
    }).length;

    const expiringSoon = rows.filter((d: any) => {
      if (!d.expiry_date) return false;

      const expiry = new Date(d.expiry_date);
      const days =
        (expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24);

      return days >= 0 && days <= 30;
    }).length;

    const valid = rows.length - expired - expiringSoon;

    return c.json(
      ok({
        total: rows.length,
        valid,
        expiringSoon,
        expired,
      })
    );
  }
);

export default documentComplianceRoutes;