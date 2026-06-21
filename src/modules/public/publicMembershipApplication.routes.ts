import { Hono } from "hono";

import { ok, fail } from "../../shared/responses/apiResponse";

type Bindings = {
  DB: D1Database;
};

const routes = new Hono<{ Bindings: Bindings }>();

async function getAssociationBySlug(db: D1Database, slug: string) {
  return db
    .prepare(
      `
      SELECT *
      FROM associations
      WHERE slug = ?
        AND status = 'ACTIVE'
      LIMIT 1
      `
    )
    .bind(slug)
    .first<any>();
}

// ================= ASSOCIATION =================

routes.get("/:slug/association", async (c) => {
  const slug = String(c.req.param("slug"));

  const association = await getAssociationBySlug(c.env.DB, slug);

  if (!association) {
    return c.json(fail("Association not found"), 404);
  }

  return c.json(
    ok({
      id: association.id,
      name: association.association_name || association.name,
      slug: association.slug,
    })
  );
});

// ================= MEMBERSHIP CATEGORIES =================

routes.get("/:slug/membership/categories", async (c) => {
  const slug = String(c.req.param("slug"));

  const association = await getAssociationBySlug(c.env.DB, slug);

  if (!association) {
    return c.json(fail("Association not found"), 404);
  }

  const result = await c.env.DB
    .prepare(
      `
      SELECT *
      FROM membership_categories
      WHERE is_active = 1
      ORDER BY sort_order ASC, category_name ASC
      `
    )
    .all();

  return c.json(ok(result.results || []));
});

// ================= INDUSTRY MASTER =================

routes.get("/:slug/industry/categories", async (c) => {
  const slug = String(c.req.param("slug"));

  const association = await getAssociationBySlug(c.env.DB, slug);

  if (!association) {
    return c.json(fail("Association not found"), 404);
  }

  const result = await c.env.DB
    .prepare(
      `
      SELECT *
      FROM industry_categories
      WHERE is_active = 1
      ORDER BY sort_order ASC, category_name ASC
      `
    )
    .all();

  return c.json(ok(result.results || []));
});

routes.get("/:slug/industry/subcategories", async (c) => {
  const slug = String(c.req.param("slug"));

  const association = await getAssociationBySlug(c.env.DB, slug);

  if (!association) {
    return c.json(fail("Association not found"), 404);
  }

  const result = await c.env.DB
    .prepare(
      `
      SELECT *
      FROM industry_subcategories
      WHERE is_active = 1
      ORDER BY sort_order ASC, subcategory_name ASC
      `
    )
    .all();

  return c.json(ok(result.results || []));
});

routes.get("/:slug/industry/activities", async (c) => {
  const slug = String(c.req.param("slug"));

  const association = await getAssociationBySlug(c.env.DB, slug);

  if (!association) {
    return c.json(fail("Association not found"), 404);
  }

  const result = await c.env.DB
    .prepare(
      `
      SELECT *
      FROM industry_activities
      WHERE is_active = 1
      ORDER BY sort_order ASC, activity_name ASC
      `
    )
    .all();

  return c.json(ok(result.results || []));
});

// ================= SUBMIT APPLICATION =================

routes.post("/:slug/membership-application", async (c) => {
  const slug = String(c.req.param("slug"));
  const body = await c.req.json<any>();

  const association = await getAssociationBySlug(c.env.DB, slug);

  if (!association) {
    return c.json(fail("Association not found"), 404);
  }

  if (!body.organization_name) {
    return c.json(fail("Organization name is required"), 400);
  }

  if (!body.email) {
    return c.json(fail("Organization email is required"), 400);
  }

  if (!body.contact_person_name) {
    return c.json(fail("Contact person name is required"), 400);
  }

  const id = `app_${crypto.randomUUID()}`;
  const applicationNumber = `APP-${Date.now()}`;

  await c.env.DB
    .prepare(
      `
      INSERT INTO membership_applications (
        id,
        association_id,
        application_number,

        organization_name,
        trade_name,
        membership_category_id,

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

        address_line_1,
        address_line_2,
        city,
        state,
        country,
        postal_code,

        contact_person_name,
        contact_person_designation,
        contact_person_email,
        contact_person_phone,

        status,
        source_type,
        submitted_at,

        created_at,
        updated_at
      )
      VALUES (
        ?,?,
        ?,

        ?,?,
        ?,

        ?,?,?,

        ?,?,?,?,
        ?,?,?,

        ?,?,

        ?,?,?,?,?,?,

        ?,?,?,?,

        'SUBMITTED',
        'PUBLIC',
        datetime('now'),

        datetime('now'),
        datetime('now')
      )
      `
    )
    .bind(
      id,
      association.id,
      applicationNumber,

      body.organization_name,
      body.trade_name || null,
      body.membership_category_id || null,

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

      body.turnover_amount || null,
      body.employee_count || null,

      body.address_line_1 || null,
      body.address_line_2 || null,
      body.city || null,
      body.state || null,
      body.country || null,
      body.postal_code || null,

      body.contact_person_name || null,
      body.contact_person_designation || null,
      body.contact_person_email || null,
      body.contact_person_phone || null
    )
    .run();

  return c.json(
    ok({
      id,
      applicationNumber,
      status: "SUBMITTED",
    }),
    201
  );
});

export default routes;