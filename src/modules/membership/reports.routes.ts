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

async function getAssociationId(c: any): Promise<string | null> {
  const auth: any = await getAuth(c);

  return (
    auth?.associationId ||
    auth?.association_id ||
    c.get("associationId") ||
    c.get("tenantId") ||
    c.req.header("x-tenant-id") ||
    null
  );
}

async function requireAssociationId(c: any): Promise<string | Response> {
  const associationId = await getAssociationId(c);

  if (!associationId) {
    return c.json(fail("Association context is required"), 400);
  }

  return associationId;
}

reportsRoutes.get(
  "/summary",
  authMiddleware,
  permissionMiddleware("membership.view"),
  async (c) => {
    const associationIdOrResponse = await requireAssociationId(c);

    if (typeof associationIdOrResponse !== "string") {
      return associationIdOrResponse;
    }

    const associationId = associationIdOrResponse;

    const [members, renewals, experts, contacts, documents] =
      await Promise.all([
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
    JOIN companies c
      ON c.id = mc.organization_id
    WHERE c.association_id = ?
    `
  )
  .bind(associationId)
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
      (sum: number, r: any) => sum + Number(r.amount_due || 0),
      0
    );

    const amountCollected = renewalRows.reduce(
      (sum: number, r: any) => sum + Number(r.amount_paid || 0),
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
        (expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24);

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

reportsRoutes.get(
  "/membership-register",
  authMiddleware,
  permissionMiddleware("membership.view"),
  async (c) => {
    const associationIdOrResponse = await requireAssociationId(c);

    if (typeof associationIdOrResponse !== "string") {
      return associationIdOrResponse;
    }

    const associationId = associationIdOrResponse;

    const result = await c.env.DB
      .prepare(
        `
        SELECT
          c.id,
          c.company_name,
          c.membership_number,
          c.status,
          c.email,
          c.phone,
          c.city,
          c.state,
          c.country,
          c.created_at,
          mc.category_code,
          mc.category_name,
          c.incorporation_type,
          ic.category_name AS industry_category_name,
          isc.subcategory_name AS industry_subcategory_name,
          ia.activity_name AS industry_activity_name
        FROM companies c
        LEFT JOIN membership_categories mc
          ON mc.id = c.membership_category_id
        LEFT JOIN industry_categories ic
          ON ic.id = c.industry_category_id
        LEFT JOIN industry_subcategories isc
          ON isc.id = c.industry_subcategory_id
        LEFT JOIN industry_activities ia
          ON ia.id = c.industry_activity_id
        WHERE c.association_id = ?
        ORDER BY c.company_name ASC
        `
      )
      .bind(associationId)
      .all();

    return c.json(ok(result.results || []));
  }
);

reportsRoutes.get(
  "/renewals",
  authMiddleware,
  permissionMiddleware("membership.view"),
  async (c) => {
    const associationIdOrResponse = await requireAssociationId(c);

    if (typeof associationIdOrResponse !== "string") {
      return associationIdOrResponse;
    }

    const associationId = associationIdOrResponse;

    const result = await c.env.DB
      .prepare(
        `
        SELECT
  mr.id,
  mr.company_id,
  mr.renewal_year,
  mr.due_date,
  mr.paid_date,
  mr.amount_due,
  mr.amount_paid,
  mr.payment_reference,
  mr.payment_mode,
  mr.status,
  mr.created_at,
  c.company_name,
  c.membership_number,
  c.status AS member_status,
  mc.category_code,
  mc.category_name
FROM membership_renewals mr
JOIN companies c
  ON c.id = mr.company_id
LEFT JOIN membership_categories mc
  ON mc.id = c.membership_category_id
WHERE mr.association_id = ?
ORDER BY mr.due_date ASC, c.company_name ASC
        `
      )
      .bind(associationId)
      .all();

    return c.json(ok(result.results || []));
  }
);

reportsRoutes.get(
  "/document-compliance",
  authMiddleware,
  permissionMiddleware("membership.view"),
  async (c) => {
    const associationIdOrResponse = await requireAssociationId(c);

    if (typeof associationIdOrResponse !== "string") {
      return associationIdOrResponse;
    }

    const associationId = associationIdOrResponse;

    const result = await c.env.DB
      .prepare(
        `
        SELECT
          md.id,
          md.company_id,
          md.document_name,
          md.document_type,
          md.status,
          md.issue_date,
          md.expiry_date,
          md.created_at,
          c.company_name,
          c.membership_number,
          c.status AS member_status,
          mc.category_code,
          mc.category_name
        FROM member_documents md
        JOIN companies c
          ON c.id = md.company_id
        LEFT JOIN membership_categories mc
          ON mc.id = c.membership_category_id
        WHERE md.association_id = ?
        ORDER BY
          CASE
            WHEN md.expiry_date IS NULL THEN 1
            ELSE 0
          END,
          md.expiry_date ASC,
          c.company_name ASC
        `
      )
      .bind(associationId)
      .all();

    return c.json(ok(result.results || []));
  }
);

reportsRoutes.get(
  "/expert-members",
  authMiddleware,
  permissionMiddleware("membership.view"),
  async (c) => {
    const associationIdOrResponse = await requireAssociationId(c);

    if (typeof associationIdOrResponse !== "string") {
      return associationIdOrResponse;
    }

    const associationId = associationIdOrResponse;

    const result = await c.env.DB
      .prepare(
        `
        SELECT
          em.id,
          em.company_id,
          TRIM(em.first_name || ' ' || COALESCE(em.last_name, '')) AS expert_name,
          em.email,
          em.phone,
          em.designation,
          em.expertise_area,
          em.status,
          em.created_at,
          c.company_name,
          c.membership_number,
          mc.category_code,
          mc.category_name
        FROM expert_members em
        JOIN companies c
          ON c.id = em.company_id
        LEFT JOIN membership_categories mc
          ON mc.id = c.membership_category_id
        WHERE em.association_id = ?
        ORDER BY c.company_name ASC, em.first_name ASC, em.last_name ASC
        `
      )
      .bind(associationId)
      .all();

    return c.json(ok(result.results || []));
  }
);

reportsRoutes.get(
  "/applications",
  authMiddleware,
  permissionMiddleware("membership.view"),
  async (c) => {
    const associationIdOrResponse = await requireAssociationId(c);

    if (typeof associationIdOrResponse !== "string") {
      return associationIdOrResponse;
    }

    const associationId = associationIdOrResponse;

    const result = await c.env.DB
      .prepare(
        `
        SELECT
          ma.id,
          ma.application_number,
          ma.organization_name,
          ma.contact_person_name AS applicant_name,
          ma.email,
          ma.phone,
          ma.status,
          ma.submitted_at,
          ma.approved_at,
          ma.approved_company_id AS converted_company_id,
          ma.created_at,
          mc.category_code,
          mc.category_name
        FROM membership_applications ma
        LEFT JOIN membership_categories mc
          ON mc.id = ma.membership_category_id
        WHERE ma.association_id = ?
        ORDER BY ma.created_at DESC
        `
      )
      .bind(associationId)
      .all();

    return c.json(ok(result.results || []));
  }
);

reportsRoutes.get(
  "/communications",
  authMiddleware,
  permissionMiddleware("membership.view"),
  async (c) => {
    const associationIdOrResponse = await requireAssociationId(c);

    if (typeof associationIdOrResponse !== "string") {
      return associationIdOrResponse;
    }

    const associationId = associationIdOrResponse;

    const result = await c.env.DB
      .prepare(
        `
        SELECT
          mcx.id,
          mcx.company_id,
          mcx.communication_type,
          mcx.communication_channel,
          mcx.subject,
          mcx.recipient_name,
          mcx.recipient_email,
          mcx.recipient_phone,
          mcx.status,
          mcx.sent_at,
          mcx.created_at,
          c.company_name,
          c.membership_number,
          mcat.category_code,
          mcat.category_name
        FROM member_communications mcx
        JOIN companies c
          ON c.id = mcx.company_id
        LEFT JOIN membership_categories mcat
          ON mcat.id = c.membership_category_id
        WHERE mcx.association_id = ?
        ORDER BY mcx.created_at DESC
        `
      )
      .bind(associationId)
      .all();

    return c.json(ok(result.results || []));
  }
);

export default reportsRoutes;