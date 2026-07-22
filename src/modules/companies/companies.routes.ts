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

// IMPORT MEMBERS + EXPERT MEMBERS FROM EXCEL WIZARD
app.post("/import/commit", authMiddleware, async (c) => {
  try {
    const associationId = c.get("associationId");
    const body = await c.req.json<any>();

    const rows = Array.isArray(body.rows) ? body.rows : [];
    const mode = body.mode || "SKIP_DUPLICATES";

    let created = 0;
    let updated = 0;
    let skipped = 0;
    let expertsCreated = 0;
    const errors: any[] = [];

    const groups = new Map<string, any[]>();

    for (const row of rows) {
      const companyName = String(row.company_name || "").trim();
      if (!companyName) continue;

      const key = companyName.toLowerCase();
      groups.set(key, [...(groups.get(key) || []), row]);
    }

    for (const [, companyRows] of groups) {
      try {
        const first = companyRows[0];
        const companyName = String(first.company_name || "").trim();
        const categoryName = String(first.membership_category_name || "").trim();

        const category = await c.env.DB.prepare(
          `
          SELECT id, category_name, category_code, expert_members_allowed
          FROM membership_categories
          WHERE association_id = ?
            AND (
              LOWER(category_name) = LOWER(?)
              OR LOWER(category_code) = LOWER(?)
            )
          LIMIT 1
          `
        )
          .bind(associationId, categoryName, categoryName)
          .first<any>();

        if (!category) {
          errors.push({
            company_name: companyName,
            error: `Membership category not found: ${categoryName}`,
          });
          continue;
        }

        const expertRows = companyRows.filter((row) =>
          String(row.expert_name || "").trim()
        );

        const allowedExperts = Number(category.expert_members_allowed || 0);

        if (expertRows.length > allowedExperts) {
          errors.push({
            company_name: companyName,
            error: `${category.category_name} allows maximum ${allowedExperts} expert member(s), but ${expertRows.length} were provided.`,
          });
          continue;
        }

        const existing = await c.env.DB.prepare(
          `
          SELECT id
          FROM companies
          WHERE association_id = ?
            AND LOWER(company_name) = LOWER(?)
          LIMIT 1
          `
        )
          .bind(associationId, companyName)
          .first<any>();

        if (existing && mode === "SKIP_DUPLICATES") {
          skipped++;
          continue;
        }

        let companyId = existing?.id || crypto.randomUUID();

        if (existing && mode === "UPDATE_EXISTING") {
          await c.env.DB.prepare(
            `
            UPDATE companies
            SET
              trade_name = ?,
              membership_number = ?,
              membership_category_id = ?,
              email = ?,
              phone = ?,
              website = ?,
              address_line_1 = ?,
              address_line_2 = ?,
              city = ?,
              state = ?,
              country = ?,
              postal_code = ?,
              gstin = ?,
              pan = ?,
              registration_number = ?,
              turnover_amount = ?,
              employee_count = ?,
              joined_date = ?,
              renewal_date = ?,
              status = ?,
              updated_at = datetime('now')
            WHERE id = ?
              AND association_id = ?
            `
          )
            .bind(
              first.trade_name || null,
              first.membership_number || null,
              category.id,
              first.email || null,
              first.phone || null,
              first.website || null,
              first.address_line_1 || null,
              first.address_line_2 || null,
              first.city || null,
              first.state || null,
              first.country || "India",
              first.postal_code || null,
              first.gstin || null,
              first.pan || null,
              first.registration_number || null,
              first.turnover_amount ? Number(first.turnover_amount) : null,
              first.employee_count ? Number(first.employee_count) : null,
              first.joined_date || null,
              first.renewal_date || null,
              first.status || "ACTIVE",
              companyId,
              associationId
            )
            .run();

          updated++;
        }

        if (existing && mode === "CREATE_ONLY") {
          skipped++;
          continue;
        }

        if (!existing) {
          await c.env.DB.prepare(
            `
            INSERT INTO companies (
              id,
              association_id,
              membership_number,
              membership_category_id,
              company_name,
              trade_name,
              industry_category_id,
              industry_subcategory_id,
              industry_activity_id,
              incorporation_type,
              registration_number,
              gstin,
              pan,
              website,
              email,
              phone,
              turnover_amount,
              employee_count,
              joined_date,
              renewal_date,
              status,
              address_line_1,
              address_line_2,
              city,
              state,
              country,
              postal_code,
              member_profile_type,
              firm_type,
              professional_type,
              individual_name,
              created_at,
              updated_at
            )
            VALUES (
              ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
              ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now')
            )
            `
          )
            .bind(
              companyId,
              associationId,
              first.membership_number || null,
              category.id,
              companyName,
              first.trade_name || null,
              first.industry_category_id || null,
              first.industry_subcategory_id || null,
              first.industry_activity_id || null,
              first.incorporation_type || null,
              first.registration_number || null,
              first.gstin || null,
              first.pan || null,
              first.website || null,
              first.email || null,
              first.phone || null,
              first.turnover_amount ? Number(first.turnover_amount) : null,
              first.employee_count ? Number(first.employee_count) : null,
              first.joined_date || null,
              first.renewal_date || null,
              first.status || "ACTIVE",
              first.address_line_1 || null,
              first.address_line_2 || null,
              first.city || null,
              first.state || null,
              first.country || "India",
              first.postal_code || null,
              first.member_profile_type || "COMPANY",
              first.firm_type || null,
              first.professional_type || null,
              first.individual_name || null
            )
            .run();

          created++;
        }

        for (const expert of expertRows) {
          const expertName = String(expert.expert_name || "").trim();
          const nameParts = expertName.split(" ").filter(Boolean);
          const firstName = nameParts[0] || expertName;
          const lastName =
            nameParts.length > 1 ? nameParts.slice(1).join(" ") : null;

          const duplicateExpert = await c.env.DB.prepare(
            `
            SELECT id
            FROM expert_members
            WHERE association_id = ?
              AND company_id = ?
              AND LOWER(email) = LOWER(?)
            LIMIT 1
            `
          )
            .bind(associationId, companyId, expert.expert_email || "")
            .first<any>();

          if (duplicateExpert) continue;

          await c.env.DB.prepare(
            `
            INSERT INTO expert_members (
              id,
              association_id,
              company_id,
              first_name,
              last_name,
              designation,
              department,
              expertise_area,
              email,
              phone,
              is_primary,
              status,
              start_date,
              end_date,
              created_at,
              updated_at
            )
            VALUES (
              ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE', ?, ?, datetime('now'), datetime('now')
            )
            `
          )
            .bind(
              crypto.randomUUID(),
              associationId,
              companyId,
              firstName,
              lastName,
              expert.expert_designation || null,
              expert.expert_department || null,
              expert.expertise_area || null,
              expert.expert_email || null,
              expert.expert_phone || null,
              isYes(expert.is_primary_expert) ? 1 : 0,
              first.joined_date || null,
              null
            )
            .run();

          expertsCreated++;
        }
      } catch (error: any) {
        errors.push({
          company_name: companyRows?.[0]?.company_name || null,
          error: error?.message || "Import failed",
        });
      }
    }

    return c.json({
      success: true,
      data: {
        totalRows: rows.length,
        companiesFound: groups.size,
        created,
        updated,
        skipped,
        expertsCreated,
        failed: errors.length,
        errors,
      },
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: {
          message: error?.message || "Failed to import members",
        },
      },
      400
    );
  }
});

function isYes(value: any) {
  return ["YES", "Y", "TRUE", "1"].includes(
    String(value || "").trim().toUpperCase()
  );
}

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