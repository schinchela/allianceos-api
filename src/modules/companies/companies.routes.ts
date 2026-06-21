import { Hono } from "hono";
import { authMiddleware } from "../../shared/middleware/authMiddleware";
import { Bindings } from "../../types/env";

const app = new Hono<{ Bindings: Bindings }>();

// GET ALL MEMBERS / COMPANIES
app.get("/", authMiddleware, async (c) => {
  try {
    const associationId = c.get("associationId");

    const search = c.req.query("search")?.trim() || "";
    const status = c.req.query("status")?.trim() || "";
    const renewalFilter = c.req.query("renewalFilter")?.trim() || "";
    const industryCategoryId = c.req.query("industryCategoryId")?.trim() || "";
    const industrySubcategoryId =
      c.req.query("industrySubcategoryId")?.trim() || "";
    const industryActivityId = c.req.query("industryActivityId")?.trim() || "";

    const where: string[] = ["c.association_id = ?"];
    const params: any[] = [associationId];

    if (search) {
      where.push(`
        (
          c.company_name LIKE ?
          OR c.trade_name LIKE ?
          OR c.membership_number LIKE ?
          OR c.email LIKE ?
          OR c.phone LIKE ?
          OR c.city LIKE ?
        )
      `);

      const like = `%${search}%`;
      params.push(like, like, like, like, like, like);
    }

    if (status) {
      where.push("c.status = ?");
      params.push(status);
    }
    if (renewalFilter === "DUE") {
  where.push(`
    EXISTS (
      SELECT 1
      FROM membership_renewals mr
      WHERE mr.company_id = c.id
        AND mr.association_id = c.association_id
        AND mr.status = 'DUE'
    )
  `);
}

if (renewalFilter === "OVERDUE") {
  where.push(`
    EXISTS (
      SELECT 1
      FROM membership_renewals mr
      WHERE mr.company_id = c.id
        AND mr.association_id = c.association_id
        AND mr.status <> 'PAID'
        AND date(mr.due_date) < date('now')
    )
  `);
}

if (renewalFilter === "DOC_EXPIRING") {
  where.push(`
    EXISTS (
      SELECT 1
      FROM member_documents md
      WHERE md.company_id = c.id
        AND md.association_id = c.association_id
        AND md.expiry_date IS NOT NULL
        AND date(md.expiry_date) >= date('now')
        AND date(md.expiry_date) <= date('now', '+30 days')
    )
  `);
}

if (renewalFilter === "DOC_EXPIRED") {
  where.push(`
    EXISTS (
      SELECT 1
      FROM member_documents md
      WHERE md.company_id = c.id
        AND md.association_id = c.association_id
        AND md.expiry_date IS NOT NULL
        AND date(md.expiry_date) < date('now')
    )
  `);
}

    if (industryCategoryId) {
      where.push("c.industry_category_id = ?");
      params.push(industryCategoryId);
    }

    if (industrySubcategoryId) {
      where.push("c.industry_subcategory_id = ?");
      params.push(industrySubcategoryId);
    }

    if (industryActivityId) {
      where.push("c.industry_activity_id = ?");
      params.push(industryActivityId);
    }

    const { results } = await c.env.DB.prepare(`
      SELECT
        c.*,

        mc.category_code AS membership_category_code,
        mc.category_name AS membership_category_name,

        ic.id AS industry_category_id,
        ic.category_code AS industry_category_code,
        ic.category_name AS industry_category_name,

        isc.id AS industry_subcategory_id,
        isc.subcategory_code AS industry_subcategory_code,
        isc.subcategory_name AS industry_subcategory_name,

        ia.id AS industry_activity_id,
ia.activity_code AS industry_activity_code,
ia.activity_name AS industry_activity_name,

(
  SELECT COUNT(*)
  FROM expert_members em
  WHERE em.company_id = c.id
    AND em.status = 'ACTIVE'
) AS active_expert_count,

(
  SELECT COUNT(*)
  FROM member_contacts cnt
  WHERE cnt.organization_id = c.id
    AND cnt.status = 'ACTIVE'
) AS contact_count,

(
  SELECT mr.status
  FROM membership_renewals mr
  WHERE mr.company_id = c.id
  ORDER BY mr.due_date DESC
  LIMIT 1
) AS latest_renewal_status,

(
  SELECT mr.due_date
  FROM membership_renewals mr
  WHERE mr.company_id = c.id
  ORDER BY mr.due_date DESC
  LIMIT 1
) AS latest_renewal_due_date


      FROM companies c

      LEFT JOIN membership_categories mc
        ON mc.id = c.membership_category_id

      LEFT JOIN industry_categories ic
        ON ic.id = c.industry_category_id

      LEFT JOIN industry_subcategories isc
        ON isc.id = c.industry_subcategory_id

      LEFT JOIN industry_activities ia
        ON ia.id = c.industry_activity_id

      WHERE ${where.join(" AND ")}

      ORDER BY c.created_at DESC
    `)
    
      .bind(...params)
      .all();

    return c.json({ success: true, data: results || [] });
  } catch (err) {
    console.error("Failed to fetch members:", err);

    return c.json(
      { success: false, error: { message: "Failed to fetch members" } },
      500
    );
  }
});


// GET MEMBERSHIP DASHBOARD SUMMARY
app.get("/dashboard/summary", authMiddleware, async (c) => {
  try {
    const associationId = c.get("associationId");

    const [members, renewals, experts, contacts, documents] = await Promise.all([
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
          SELECT status, amount_due, amount_paid, due_date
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
        ).all(),
        c.env.DB
  .prepare(
    `
    SELECT status, expiry_date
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

    const renewalsOverdue = renewalRows.filter((r: any) => {
      if (!r.due_date) return false;
      return r.status !== "PAID" && new Date(r.due_date) < today;
    }).length;

    const expiredDocuments = documentRows.filter((d: any) => {
  if (!d.expiry_date) return false;
  return new Date(d.expiry_date) < today;
}).length;

const expiringSoonDocuments = documentRows.filter((d: any) => {
  if (!d.expiry_date) return false;

  const expiry = new Date(d.expiry_date);
  const days =
    (expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24);

  return days >= 0 && days <= 30;
}).length;

const validDocuments =
  documentRows.length - expiredDocuments - expiringSoonDocuments;

    return c.json({
      success: true,
      data: {
        totalMembers: memberRows.length,
        activeMembers: memberRows.filter((m: any) => m.status === "ACTIVE")
          .length,
        inactiveMembers: memberRows.filter((m: any) => m.status === "INACTIVE")
          .length,
        pendingMembers: memberRows.filter(
          (m: any) => m.status === "PENDING_APPROVAL" || m.status === "PENDING"
        ).length,

        renewalsDue: renewalRows.filter((r: any) => r.status === "DUE").length,
        renewalsOverdue,

        amountDue: renewalRows.reduce(
          (sum: number, r: any) => sum + Number(r.amount_due || 0),
          0
        ),
        amountCollected: renewalRows.reduce(
          (sum: number, r: any) => sum + Number(r.amount_paid || 0),
          0
        ),

        activeExperts: expertRows.filter((e: any) => e.status === "ACTIVE")
          .length,
        totalContacts: contactRows.length,
        totalDocuments: documentRows.length,
        validDocuments,
        expiringSoonDocuments,
        expiredDocuments,
      },
    });
  } catch (err) {
    console.error("Dashboard summary failed:", err);

    return c.json(
      {
        success: false,
        error: { message: "Failed to load dashboard summary" },
      },
      500
    );
  }
});



// GET MEMBER 360
app.get("/:id/360", authMiddleware, async (c) => {
  try {
    const id = c.req.param("id");
    const associationId = c.get("associationId");

    const company = await c.env.DB.prepare(`
      SELECT
        c.*,

        mc.category_code,
        mc.category_name,
        mc.criteria,
        mc.entrance_fee,
        mc.annual_subscription,
        mc.represented_by,
        mc.expert_members_allowed,

        ic.id AS industry_category_id,
        ic.category_code AS industry_category_code,
        ic.category_name AS industry_category_name,

        isc.id AS industry_subcategory_id,
        isc.subcategory_code AS industry_subcategory_code,
        isc.subcategory_name AS industry_subcategory_name,

        ia.id AS industry_activity_id,
        ia.activity_code AS industry_activity_code,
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

      WHERE c.id = ? AND c.association_id = ?
    `)
      .bind(id, associationId)
      .first<any>();

    if (!company) {
      return c.json(
        { success: false, error: { message: "Member not found" } },
        404
      );
    }

    const contacts = await c.env.DB.prepare(`
      SELECT *
      FROM member_contacts
      WHERE organization_id = ?
      ORDER BY is_primary DESC, created_at DESC
    `)
      .bind(id)
      .all();

    const expertMembers = await c.env.DB.prepare(`
      SELECT *
      FROM expert_members
      WHERE company_id = ?
        AND association_id = ?
      ORDER BY is_primary DESC, created_at DESC
    `)
      .bind(id, associationId)
      .all();

    const renewals = await c.env.DB.prepare(`
      SELECT *
      FROM membership_renewals
      WHERE company_id = ?
        AND association_id = ?
      ORDER BY created_at DESC
    `)
      .bind(id, associationId)
      .all();

    const communications = await c.env.DB.prepare(`
      SELECT *
      FROM member_communications
      WHERE company_id = ?
        AND association_id = ?
      ORDER BY created_at DESC
    `)
      .bind(id, associationId)
      .all();

    const documents = await c.env.DB.prepare(`
      SELECT *
      FROM member_documents
      WHERE company_id = ?
        AND association_id = ?
      ORDER BY uploaded_at DESC, created_at DESC
    `)
      .bind(id, associationId)
      .all();

    const notes = await c.env.DB.prepare(`
      SELECT *
      FROM member_notes
      WHERE organization_id = ?
      ORDER BY created_at DESC
    `)
      .bind(id)
      .all();

    const timeline = await c.env.DB.prepare(`
      SELECT *
      FROM member_timeline
      WHERE organization_id = ?
      ORDER BY created_at DESC
      LIMIT 50
    `)
      .bind(id)
      .all();

    const activeExpertCount = (expertMembers.results || []).filter(
      (item: any) => item.status === "ACTIVE"
    ).length;

    return c.json({
      success: true,
      data: {
        company,
        contacts: contacts.results || [],
        expertMembers: expertMembers.results || [],
        renewals: renewals.results || [],
        communications: communications.results || [],
        documents: documents.results || [],
        notes: notes.results || [],
        timeline: timeline.results || [],
        expertSummary: {
          activeCount: activeExpertCount,
          allowed: company.expert_members_allowed,
        },
      },
    });
  } catch (err) {
    console.error("Failed to fetch member 360:", err);

    return c.json(
      { success: false, error: { message: "Failed to fetch member profile" } },
      500
    );
  }
});

// GET MEMBER / COMPANY BY ID
app.get("/:id", authMiddleware, async (c) => {
  try {
    const id = c.req.param("id");
    const associationId = c.get("associationId");

    const company = await c.env.DB.prepare(`
      SELECT *
      FROM companies
      WHERE id = ? AND association_id = ?
    `)
      .bind(id, associationId)
      .first();

    if (!company) {
      return c.json(
        { success: false, error: { message: "Member not found" } },
        404
      );
    }

    return c.json({ success: true, data: company });
  } catch (err) {
    return c.json(
      { success: false, error: { message: "Failed to fetch member" } },
      500
    );
  }
});

// UPDATE MEMBER / COMPANY
app.put("/:id", authMiddleware, async (c) => {
  try {
    const id = c.req.param("id");
    const associationId = c.get("associationId");
    const body = await c.req.json<any>();

    if (!body.company_name) {
      return c.json(
        { success: false, error: { message: "Member name is required" } },
        400
      );
    }

    const existing = await c.env.DB.prepare(`
      SELECT id
      FROM companies
      WHERE id = ? AND association_id = ?
      LIMIT 1
    `)
      .bind(id, associationId)
      .first();

    if (!existing) {
      return c.json(
        { success: false, error: { message: "Member not found" } },
        404
      );
    }

    await c.env.DB.prepare(`
      UPDATE companies
      SET
        membership_number = ?,
        membership_category_id = ?,

        company_name = ?,
        trade_name = ?,

        industry_category_id = ?,
        industry_subcategory_id = ?,
        industry_activity_id = ?,

        incorporation_type = ?,
        registration_number = ?,
        gstin = ?,
        pan = ?,
        website = ?,

        email = ?,
        phone = ?,

        turnover_amount = ?,
        employee_count = ?,

        joined_date = ?,
        renewal_date = ?,

        status = ?,

        address_line_1 = ?,
        address_line_2 = ?,
        city = ?,
        state = ?,
        country = ?,
        postal_code = ?,

        member_profile_type = ?,
        firm_type = ?,
        professional_type = ?,
        individual_name = ?,

        updated_at = datetime('now')
      WHERE id = ?
        AND association_id = ?
    `)
      .bind(
        body.membership_number || null,
        body.membership_category_id || null,

        body.company_name,
        body.trade_name || null,

        body.industry_category_id || null,
        body.industry_subcategory_id || null,
        body.industry_activity_id || null,

        body.incorporation_type || null,
        body.registration_number || null,
        body.gstin || null,
        body.pan || null,
        body.website || null,

        body.email || null,
        body.phone || null,

        body.turnover_amount === "" || body.turnover_amount === undefined
          ? null
          : Number(body.turnover_amount),
        body.employee_count === "" || body.employee_count === undefined
          ? null
          : Number(body.employee_count),

        body.joined_date || null,
        body.renewal_date || null,

        body.status || "ACTIVE",

        body.address_line_1 || null,
        body.address_line_2 || null,
        body.city || null,
        body.state || null,
        body.country || null,
        body.postal_code || null,

        body.member_profile_type || "COMPANY",
        body.firm_type || null,
        body.professional_type || null,
        body.individual_name || null,

        id,
        associationId
      )
      .run();

    return c.json({
      success: true,
      data: {
        id,
      },
    });
  } catch (err) {
    console.error("Failed to update member:", err);

    return c.json(
      { success: false, error: { message: "Failed to update member" } },
      500
    );
  }
});

export default app;