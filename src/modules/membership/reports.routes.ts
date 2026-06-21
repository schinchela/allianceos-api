import { Hono } from "hono";
import { ok, fail } from "../../shared/responses/apiResponse";
import { verifyToken } from "../../shared/auth/token";
import { authMiddleware } from "../../shared/middleware/authMiddleware";
import { permissionMiddleware } from "../../shared/middleware/permissionMiddleware";

type Bindings = {
  DB: D1Database;
  JWT_SECRET: string;
};

const reportsRoutes = new Hono<{ Bindings: Bindings }>();

async function getAuth(c: any) {
  const authHeader = c.req.header("Authorization");

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }

  const token = authHeader.substring(7);
  return verifyToken(token, c.env.JWT_SECRET);
}

reportsRoutes.get(
  "/summary",
  authMiddleware,
  permissionMiddleware("membership.view"),
  async (c) => {
    const auth = await getAuth(c);

    if (!auth?.associationId) {
      return c.json(fail("Association context is required"), 400);
    }

    const associationId = auth.associationId;

    const [
      members,
      renewals,
      experts,
      contacts,
      documents,
    ] = await Promise.all([
      c.env.DB
        .prepare(
          `
          SELECT status
          FROM companies
          WHERE association_id = ?
          `
        )
        .bind(associationId)
        .all(),

      c.env.DB
        .prepare(
          `
          SELECT
            status,
            amount_due,
            amount_paid,
            due_date
          FROM membership_renewals
          WHERE association_id = ?
          `
        )
        .bind(associationId)
        .all(),

      c.env.DB
        .prepare(
          `
          SELECT status
          FROM expert_members
          WHERE association_id = ?
          `
        )
        .bind(associationId)
        .all(),

      c.env.DB
        .prepare(
          `
          SELECT mc.id
          FROM member_contacts mc
          JOIN member_organizations mo
            ON mo.id = mc.organization_id
          `
        )
        .all(),

      c.env.DB
        .prepare(
          `
          SELECT
            status,
            expiry_date
          FROM member_documents
          WHERE association_id = ?
          `
        )
        .bind(associationId)
        .all(),
    ]);

    const memberRows = members.results || [];
    const renewalRows = renewals.results || [];
    const expertRows = experts.results || [];
    const contactRows = contacts.results || [];
    const documentRows = documents.results || [];

    const today = new Date();

    const activeMembers = memberRows.filter(
      (m: any) => m.status === "ACTIVE"
    ).length;

    const inactiveMembers = memberRows.filter(
      (m: any) => m.status === "INACTIVE"
    ).length;

    const pendingMembers = memberRows.filter(
      (m: any) => m.status === "PENDING"
    ).length;

    const renewalsDue = renewalRows.filter((r: any) => {
      return r.status !== "PAID";
    }).length;

    const renewalsOverdue = renewalRows.filter((r: any) => {
      if (!r.due_date || r.status === "PAID") return false;
      return new Date(r.due_date) < today;
    }).length;

    const amountDue = renewalRows.reduce(
      (sum: number, r: any) =>
        sum + Number(r.amount_due || 0),
      0
    );

    const amountCollected = renewalRows.reduce(
      (sum: number, r: any) =>
        sum + Number(r.amount_paid || 0),
      0
    );

    const activeExperts = expertRows.filter(
      (e: any) => e.status === "ACTIVE"
    ).length;

    const expiredDocuments = documentRows.filter((d: any) => {
      if (!d.expiry_date) return false;
      return new Date(d.expiry_date) < today;
    }).length;

    const expiringDocuments = documentRows.filter((d: any) => {
      if (!d.expiry_date) return false;

      const expiry = new Date(d.expiry_date);

      const days =
        (expiry.getTime() - today.getTime()) /
        (1000 * 60 * 60 * 24);

      return days >= 0 && days <= 30;
    }).length;

    return c.json(
      ok({
        totalMembers: memberRows.length,
        activeMembers,
        inactiveMembers,
        pendingMembers,

        totalContacts: contactRows.length,

        activeExperts,

        renewalsDue,
        renewalsOverdue,

        amountDue,
        amountCollected,

        expiredDocuments,
        expiringDocuments,
      })
    );
  }
);

export default reportsRoutes;