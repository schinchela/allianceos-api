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

const expertMembersRoutes = new Hono<{ Bindings: Bindings }>();

async function getAssociationId(c: any) {
  const authHeader = c.req.header("Authorization");

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }

  const token = authHeader.substring(7);
  const auth = await verifyToken(token, c.env.JWT_SECRET);

  return auth?.associationId || null;
}

function expertName(item: any) {
  return `${item?.first_name || ""} ${item?.last_name || ""}`.trim();
}

expertMembersRoutes.get(
  "/company/:companyId",
  authMiddleware,
  permissionMiddleware("membership.view"),
  async (c) => {
    const companyId = c.req.param("companyId");

    const result = await c.env.DB
      .prepare(
        `
        SELECT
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
        FROM expert_members
        WHERE company_id = ?
        ORDER BY is_primary DESC, first_name, last_name
        `
      )
      .bind(companyId)
      .all();

    return c.json(ok(result.results ?? []));
  }
);

expertMembersRoutes.post(
  "/",
  authMiddleware,
  permissionMiddleware("membership.manage"),
  async (c) => {
    const associationId = await getAssociationId(c);
    const userId = c.get("userId") || null;

    if (!associationId) {
      return c.json(fail("Association context is required"), 400);
    }

    const body = await c.req.json<any>();

    if (!body.company_id || !body.first_name) {
      return c.json(fail("Member and first name are required"), 400);
    }

    const company = (await c.env.DB
      .prepare(
        `
        SELECT
          c.id,
          c.membership_category_id,
          mc.expert_members_allowed
        FROM companies c
        LEFT JOIN membership_categories mc
          ON mc.id = c.membership_category_id
        WHERE c.id = ?
          AND c.association_id = ?
        LIMIT 1
        `
      )
      .bind(body.company_id, associationId)
      .first()) as any;

    if (!company) {
      return c.json(fail("Member not found"), 404);
    }

    const currentCount = (await c.env.DB
      .prepare(
        `
        SELECT COUNT(*) AS count
        FROM expert_members
        WHERE company_id = ?
          AND status = 'ACTIVE'
        `
      )
      .bind(body.company_id)
      .first()) as any;

    const allowed = company.expert_members_allowed;

    if (
      allowed !== null &&
      allowed !== undefined &&
      Number(currentCount?.count || 0) >= Number(allowed)
    ) {
      return c.json(
        fail(
          `Expert member limit reached for this membership category. Allowed: ${allowed}`
        ),
        400
      );
    }

    const id = `exp_${crypto.randomUUID()}`;

    await c.env.DB
      .prepare(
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
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
        `
      )
      .bind(
        id,
        associationId,
        body.company_id,
        body.first_name,
        body.last_name || null,
        body.designation || null,
        body.department || null,
        body.expertise_area || null,
        body.email || null,
        body.phone || null,
        Number(body.is_primary || 0),
        body.status || "ACTIVE",
        body.start_date || null,
        body.end_date || null
      )
      .run();

    await createTimelineEntry(c.env.DB, {
      organizationId: body.company_id,
      eventType: "EXPERT_ADDED",
      eventTitle: "Expert member added",
      eventDescription: expertName(body),
      sourceModule: "membership.expert_members",
      sourceRecordId: id,
      createdBy: userId,
    });

    return c.json(ok({ id }), 201);
  }
);

expertMembersRoutes.put(
  "/:id",
  authMiddleware,
  permissionMiddleware("membership.manage"),
  async (c) => {
    const associationId = await getAssociationId(c);
    const userId = c.get("userId") || null;
    const id = c.req.param("id");
    const body = await c.req.json<any>();

    if (!associationId) {
      return c.json(fail("Association context is required"), 400);
    }

    if (!body.first_name) {
      return c.json(fail("First name is required"), 400);
    }

    const existing = (await c.env.DB
      .prepare(
        `
        SELECT id, company_id, first_name, last_name, status
        FROM expert_members
        WHERE id = ?
          AND association_id = ?
        LIMIT 1
        `
      )
      .bind(id, associationId)
      .first()) as any;

    if (!existing) {
      return c.json(fail("Expert member not found"), 404);
    }

    await c.env.DB
      .prepare(
        `
        UPDATE expert_members
        SET
          first_name = ?,
          last_name = ?,
          designation = ?,
          department = ?,
          expertise_area = ?,
          email = ?,
          phone = ?,
          is_primary = ?,
          status = ?,
          start_date = ?,
          end_date = ?,
          updated_at = datetime('now')
        WHERE id = ?
          AND association_id = ?
        `
      )
      .bind(
        body.first_name,
        body.last_name || null,
        body.designation || null,
        body.department || null,
        body.expertise_area || null,
        body.email || null,
        body.phone || null,
        Number(body.is_primary || 0),
        body.status || "ACTIVE",
        body.start_date || null,
        body.end_date || null,
        id,
        associationId
      )
      .run();

    await createTimelineEntry(c.env.DB, {
      organizationId: existing.company_id,
      eventType: "EXPERT_UPDATED",
      eventTitle: "Expert member updated",
      eventDescription: expertName(body),
      sourceModule: "membership.expert_members",
      sourceRecordId: id,
      createdBy: userId,
    });

    return c.json(ok({ id }));
  }
);

expertMembersRoutes.patch(
  "/:id/status",
  authMiddleware,
  permissionMiddleware("membership.manage"),
  async (c) => {
    const associationId = await getAssociationId(c);
    const userId = c.get("userId") || null;
    const id = c.req.param("id");
    const body = await c.req.json<{ status?: string }>();

    if (!associationId) {
      return c.json(fail("Association context is required"), 400);
    }

    const status = (body.status || "").toUpperCase();

    if (!["ACTIVE", "INACTIVE"].includes(status)) {
      return c.json(fail("Status must be ACTIVE or INACTIVE"), 400);
    }

    const existing = (await c.env.DB
      .prepare(
        `
        SELECT id, company_id, first_name, last_name, status
        FROM expert_members
        WHERE id = ?
          AND association_id = ?
        LIMIT 1
        `
      )
      .bind(id, associationId)
      .first()) as any;

    if (!existing) {
      return c.json(fail("Expert member not found"), 404);
    }

    await c.env.DB
      .prepare(
        `
        UPDATE expert_members
        SET status = ?,
            updated_at = datetime('now')
        WHERE id = ?
          AND association_id = ?
        `
      )
      .bind(status, id, associationId)
      .run();

    await createTimelineEntry(c.env.DB, {
      organizationId: existing.company_id,
      eventType: "EXPERT_STATUS_CHANGED",
      eventTitle: "Expert member status changed",
      eventDescription: `${expertName(existing)} changed from ${
        existing.status
      } to ${status}`.trim(),
      sourceModule: "membership.expert_members",
      sourceRecordId: id,
      createdBy: userId,
    });

    return c.json(ok({ id, status }));
  }
);

expertMembersRoutes.delete(
  "/:id",
  authMiddleware,
  permissionMiddleware("membership.manage"),
  async (c) => {
    const associationId = await getAssociationId(c);
    const userId = c.get("userId") || null;
    const id = c.req.param("id");

    if (!associationId) {
      return c.json(fail("Association context is required"), 400);
    }

    const existing = (await c.env.DB
      .prepare(
        `
        SELECT id, company_id, first_name, last_name
        FROM expert_members
        WHERE id = ?
          AND association_id = ?
        LIMIT 1
        `
      )
      .bind(id, associationId)
      .first()) as any;

    if (!existing) {
      return c.json(fail("Expert member not found"), 404);
    }

    await c.env.DB
      .prepare(
        `
        DELETE FROM expert_members
        WHERE id = ?
          AND association_id = ?
        `
      )
      .bind(id, associationId)
      .run();

    await createTimelineEntry(c.env.DB, {
      organizationId: existing.company_id,
      eventType: "EXPERT_DELETED",
      eventTitle: "Expert member deleted",
      eventDescription: expertName(existing),
      sourceModule: "membership.expert_members",
      sourceRecordId: id,
      createdBy: userId,
    });

    return c.json(ok({ id }));
  }
);

export default expertMembersRoutes;