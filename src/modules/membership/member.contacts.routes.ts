import { Hono } from "hono";
import { ok, fail } from "../../shared/responses/apiResponse";
import { authMiddleware } from "../../shared/middleware/authMiddleware";
import { permissionMiddleware } from "../../shared/middleware/permissionMiddleware";
import { createTimelineEntry } from "../../shared/services/timeline.service";

type Bindings = {
  DB: D1Database;
  JWT_SECRET: string;
};

const memberContactsRoutes = new Hono<{ Bindings: Bindings }>();

async function ensureMemberOrganization(c: any, companyId: string) {
  const existing = await c.env.DB
    .prepare(
      `
      SELECT id
      FROM member_organizations
      WHERE id = ?
      LIMIT 1
      `
    )
    .bind(companyId)
    .first();

  if (existing) return;

  const company = (await c.env.DB
    .prepare(
      `
      SELECT *
      FROM companies
      WHERE id = ?
      LIMIT 1
      `
    )
    .bind(companyId)
    .first()) as any;

  if (!company) {
    throw new Error("Member company not found");
  }

  await c.env.DB
    .prepare(
      `
      INSERT INTO member_organizations (
        id,
        membership_number,
        membership_category_id,
        organization_name,
        trade_name,
        industry_category_id,
        industry_subcategory_id,
        industry_activity_id,
        incorporation_type,
        registration_number,
        gstin,
        pan,
        website,
        turnover_amount,
        employee_count,
        membership_start_date,
        membership_end_date,
        entrance_fee,
        annual_subscription,
        status,
        remarks,
        created_at,
        updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
      `
    )
    .bind(
      company.id,
      company.membership_number || null,
      company.membership_category_id || null,
      company.company_name || "Unnamed Member",
      company.trade_name || null,
      company.industry_category_id || null,
      company.industry_subcategory_id || null,
      company.industry_activity_id || null,
      company.incorporation_type || null,
      company.registration_number || null,
      company.gstin || null,
      company.pan || null,
      company.website || null,
      company.turnover_amount ?? null,
      company.employee_count ?? null,
      company.joined_date || null,
      company.renewal_date || null,
      0,
      0,
      company.status || "ACTIVE",
      "Auto-created compatibility record for member contacts"
    )
    .run();
}

async function clearOtherPrimaryContacts(
  db: D1Database,
  organizationId: string,
  excludeContactId?: string
) {
  if (!organizationId) return;

  if (excludeContactId) {
    await db
      .prepare(
        `
        UPDATE member_contacts
        SET
          is_primary = 0,
          updated_at = datetime('now')
        WHERE organization_id = ?
          AND id <> ?
        `
      )
      .bind(organizationId, excludeContactId)
      .run();

    return;
  }

  await db
    .prepare(
      `
      UPDATE member_contacts
      SET
        is_primary = 0,
        updated_at = datetime('now')
      WHERE organization_id = ?
      `
    )
    .bind(organizationId)
    .run();
}

memberContactsRoutes.get(
  "/company/:companyId",
  authMiddleware,
  permissionMiddleware("membership.view"),
  async (c) => {
    const companyId = c.req.param("companyId");

    const result = await c.env.DB
      .prepare(
        `
        SELECT *
        FROM member_contacts
        WHERE organization_id = ?
        ORDER BY is_primary DESC, created_at DESC
        `
      )
      .bind(companyId)
      .all();

    return c.json(ok(result.results ?? []));
  }
);

memberContactsRoutes.post(
  "/",
  authMiddleware,
  permissionMiddleware("membership.manage"),
  async (c) => {
    try {
      const body = await c.req.json<any>();
      const userId = c.get("userId") || null;

      if (!body.organization_id || !body.contact_type || !body.first_name) {
        return c.json(
          fail("Member, contact type and first name are required"),
          400
        );
      }

      await ensureMemberOrganization(c, body.organization_id);

      const id = `con_${crypto.randomUUID()}`;
      const isPrimary = Number(body.is_primary || 0);

      if (isPrimary === 1) {
        await clearOtherPrimaryContacts(c.env.DB, body.organization_id);
      }

      await c.env.DB
        .prepare(
          `
          INSERT INTO member_contacts (
            id,
            organization_id,
            contact_type,
            first_name,
            last_name,
            designation,
            email,
            mobile,
            phone,
            is_primary,
            status,
            created_at,
            updated_at
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
          `
        )
        .bind(
          id,
          body.organization_id,
          body.contact_type,
          body.first_name,
          body.last_name || null,
          body.designation || null,
          body.email || null,
          body.mobile || null,
          body.phone || null,
          isPrimary,
          body.status || "ACTIVE"
        )
        .run();

      await createTimelineEntry(c.env.DB, {
        organizationId: body.organization_id,
        eventType: "CONTACT_ADDED",
        eventTitle: "Contact added",
        eventDescription: `${body.first_name} ${body.last_name || ""}`.trim(),
        sourceModule: "membership.contacts",
        sourceRecordId: id,
        createdBy: userId,
      });

      if (isPrimary === 1) {
        await createTimelineEntry(c.env.DB, {
          organizationId: body.organization_id,
          eventType: "PRIMARY_CONTACT_CHANGED",
          eventTitle: "Primary contact changed",
          eventDescription: `${body.first_name} ${body.last_name || ""}`.trim(),
          sourceModule: "membership.contacts",
          sourceRecordId: id,
          createdBy: userId,
        });
      }

      return c.json(ok({ id }), 201);
    } catch (err) {
      console.error("Failed to create contact:", err);
      return c.json(fail("Failed to create contact"), 500);
    }
  }
);

memberContactsRoutes.put(
  "/:id",
  authMiddleware,
  permissionMiddleware("membership.manage"),
  async (c) => {
    const id = c.req.param("id");
    const body = await c.req.json<any>();
    const userId = c.get("userId") || null;

    if (!body.contact_type || !body.first_name) {
      return c.json(fail("Contact type and first name are required"), 400);
    }

    const existing = (await c.env.DB
      .prepare(
        `
        SELECT
          id,
          organization_id,
          is_primary
        FROM member_contacts
        WHERE id = ?
        LIMIT 1
        `
      )
      .bind(id)
      .first()) as any;

    if (!existing) {
      return c.json(fail("Contact not found"), 404);
    }

    const isPrimary = Number(body.is_primary || 0);

    if (isPrimary === 1) {
      await clearOtherPrimaryContacts(c.env.DB, existing.organization_id, id);
    }

    await c.env.DB
      .prepare(
        `
        UPDATE member_contacts
        SET
          contact_type = ?,
          first_name = ?,
          last_name = ?,
          designation = ?,
          email = ?,
          mobile = ?,
          phone = ?,
          is_primary = ?,
          status = ?,
          updated_at = datetime('now')
        WHERE id = ?
        `
      )
      .bind(
        body.contact_type,
        body.first_name,
        body.last_name || null,
        body.designation || null,
        body.email || null,
        body.mobile || null,
        body.phone || null,
        isPrimary,
        body.status || "ACTIVE",
        id
      )
      .run();

    await createTimelineEntry(c.env.DB, {
      organizationId: existing.organization_id,
      eventType: "CONTACT_UPDATED",
      eventTitle: "Contact updated",
      eventDescription: `${body.first_name} ${body.last_name || ""}`.trim(),
      sourceModule: "membership.contacts",
      sourceRecordId: id,
      createdBy: userId,
    });

    if (isPrimary === 1 && Number(existing.is_primary || 0) !== 1) {
      await createTimelineEntry(c.env.DB, {
        organizationId: existing.organization_id,
        eventType: "PRIMARY_CONTACT_CHANGED",
        eventTitle: "Primary contact changed",
        eventDescription: `${body.first_name} ${body.last_name || ""}`.trim(),
        sourceModule: "membership.contacts",
        sourceRecordId: id,
        createdBy: userId,
      });
    }

    return c.json(ok({ id }));
  }
);

memberContactsRoutes.patch(
  "/:id/status",
  authMiddleware,
  permissionMiddleware("membership.manage"),
  async (c) => {
    const id = c.req.param("id");
    const body = await c.req.json<{ status?: string }>();
    const userId = c.get("userId") || null;

    const status = (body.status || "").toUpperCase();

    if (!["ACTIVE", "INACTIVE"].includes(status)) {
      return c.json(fail("Status must be ACTIVE or INACTIVE"), 400);
    }

    const existing = (await c.env.DB
      .prepare(
        `
        SELECT organization_id, first_name, last_name, status
        FROM member_contacts
        WHERE id = ?
        LIMIT 1
        `
      )
      .bind(id)
      .first()) as any;

    if (!existing) {
      return c.json(fail("Contact not found"), 404);
    }

    await c.env.DB
      .prepare(
        `
        UPDATE member_contacts
        SET status = ?,
            updated_at = datetime('now')
        WHERE id = ?
        `
      )
      .bind(status, id)
      .run();

    await createTimelineEntry(c.env.DB, {
      organizationId: existing.organization_id,
      eventType: "CONTACT_STATUS_CHANGED",
      eventTitle: "Contact status changed",
      eventDescription: `${existing.first_name} ${
        existing.last_name || ""
      } changed from ${existing.status} to ${status}`.trim(),
      sourceModule: "membership.contacts",
      sourceRecordId: id,
      createdBy: userId,
    });

    return c.json(ok({ id, status }));
  }
);

memberContactsRoutes.delete(
  "/:id",
  authMiddleware,
  permissionMiddleware("membership.manage"),
  async (c) => {
    const id = c.req.param("id");
    const userId = c.get("userId") || null;

    const existing = (await c.env.DB
      .prepare(
        `
        SELECT
          organization_id,
          first_name,
          last_name
        FROM member_contacts
        WHERE id = ?
        LIMIT 1
        `
      )
      .bind(id)
      .first()) as any;

    if (!existing) {
      return c.json(fail("Contact not found"), 404);
    }

    await c.env.DB
      .prepare(
        `
        DELETE FROM member_contacts
        WHERE id = ?
        `
      )
      .bind(id)
      .run();

    await createTimelineEntry(c.env.DB, {
      organizationId: existing.organization_id,
      eventType: "CONTACT_DELETED",
      eventTitle: "Contact deleted",
      eventDescription: `${existing.first_name} ${existing.last_name || ""}`.trim(),
      sourceModule: "membership.contacts",
      sourceRecordId: id,
      createdBy: userId,
    });

    return c.json(ok({ id }));
  }
);

export default memberContactsRoutes;