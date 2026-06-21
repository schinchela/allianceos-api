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

const renewalsRoutes = new Hono<{ Bindings: Bindings }>();

async function getAuth(c: any) {
  const authHeader = c.req.header("Authorization");

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }

  const token = authHeader.substring(7);
  return verifyToken(token, c.env.JWT_SECRET);
}

renewalsRoutes.get("/", authMiddleware, permissionMiddleware("membership.view"), async (c) => {
  const result = await c.env.DB
    .prepare(
      `
      SELECT
        mr.*,
        co.company_name,
        co.membership_number,
        mc.category_code,
        mc.category_name
      FROM membership_renewals mr
      JOIN companies co
        ON co.id = mr.company_id
      LEFT JOIN membership_categories mc
        ON mc.id = co.membership_category_id
      ORDER BY mr.due_date DESC
      `
    )
    .all();

  return c.json(ok(result.results ?? []));
});

renewalsRoutes.get(
  "/company/:companyId",
  authMiddleware,
  permissionMiddleware("membership.view"),
  async (c) => {
    const companyId = c.req.param("companyId");

    const result = await c.env.DB
      .prepare(
        `
        SELECT *
        FROM membership_renewals
        WHERE company_id = ?
        ORDER BY due_date DESC
        `
      )
      .bind(companyId)
      .all();

    return c.json(ok(result.results ?? []));
  }
);

renewalsRoutes.get(
  "/status-history/:companyId",
  authMiddleware,
  permissionMiddleware("membership.view"),
  async (c) => {
    const companyId = c.req.param("companyId");

    const result = await c.env.DB
      .prepare(
        `
        SELECT *
        FROM membership_status_history
        WHERE company_id = ?
        ORDER BY created_at DESC
        `
      )
      .bind(companyId)
      .all();

    return c.json(ok(result.results ?? []));
  }
);

renewalsRoutes.post(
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

    if (!body.company_id || !body.due_date) {
      return c.json(fail("Member and due date are required"), 400);
    }

    const company = (await c.env.DB
      .prepare(
        `
        SELECT
          c.id,
          c.company_name,
          c.status,
          c.renewal_date,
          mc.annual_subscription
        FROM companies c
        LEFT JOIN membership_categories mc
          ON mc.id = c.membership_category_id
        WHERE c.id = ?
          AND c.association_id = ?
        LIMIT 1
        `
      )
      .bind(body.company_id, auth.associationId)
      .first()) as any;

    if (!company) {
      return c.json(fail("Member not found"), 404);
    }

    const id = `ren_${crypto.randomUUID()}`;
    const renewalYear =
      body.renewal_year || new Date(body.due_date).getFullYear().toString();
    const amountDue = Number(body.amount_due ?? company.annual_subscription ?? 0);
    const status = body.status || "DUE";

    await c.env.DB
      .prepare(
        `
        INSERT INTO membership_renewals (
          id,
          association_id,
          company_id,
          renewal_year,
          due_date,
          paid_date,
          amount_due,
          amount_paid,
          payment_reference,
          payment_mode,
          status,
          notes,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, NULL, ?, 0, NULL, NULL, ?, ?, datetime('now'), datetime('now'))
        `
      )
      .bind(
        id,
        auth.associationId,
        body.company_id,
        renewalYear,
        body.due_date,
        amountDue,
        status,
        body.notes || null
      )
      .run();

    await createTimelineEntry(c.env.DB, {
      organizationId: body.company_id,
      eventType: "RENEWAL_CREATED",
      eventTitle: "Renewal created",
      eventDescription: `${renewalYear} renewal created. Due: ${body.due_date}. Amount due: ₹${amountDue}`,
      sourceModule: "membership.renewals",
      sourceRecordId: id,
      createdBy: userId,
    });

    return c.json(ok({ id }), 201);
  }
);

renewalsRoutes.post(
  "/:id/pay",
  authMiddleware,
  permissionMiddleware("membership.manage"),
  async (c) => {
    const auth = await getAuth(c);
    const userId = c.get("userId") || auth?.sub || null;

    if (!auth?.associationId) {
      return c.json(fail("Association context is required"), 400);
    }

    const renewalId = c.req.param("id");
    const body = await c.req.json<any>();

    const renewal = (await c.env.DB
      .prepare(
        `
        SELECT *
        FROM membership_renewals
        WHERE id = ?
          AND association_id = ?
        LIMIT 1
        `
      )
      .bind(renewalId, auth.associationId)
      .first()) as any;

    if (!renewal) {
      return c.json(fail("Renewal not found"), 404);
    }

    const company = (await c.env.DB
      .prepare(
        `
        SELECT id, status, renewal_date
        FROM companies
        WHERE id = ?
          AND association_id = ?
        LIMIT 1
        `
      )
      .bind(renewal.company_id, auth.associationId)
      .first()) as any;

    if (!company) {
      return c.json(fail("Member not found"), 404);
    }

    const amountPaid = Number(body.amount_paid ?? renewal.amount_due ?? 0);
    const paidDate = body.paid_date || new Date().toISOString().slice(0, 10);
    const oldStatus = company.status || null;

    const currentRenewalDate = company.renewal_date || renewal.due_date;
    const currentDate = new Date(currentRenewalDate);
    currentDate.setFullYear(currentDate.getFullYear() + 1);
    const newRenewalDate = currentDate.toISOString().slice(0, 10);

    await c.env.DB
      .prepare(
        `
        UPDATE membership_renewals
        SET
          paid_date = ?,
          amount_paid = ?,
          payment_reference = ?,
          payment_mode = ?,
          status = 'PAID',
          notes = COALESCE(?, notes),
          updated_at = datetime('now')
        WHERE id = ?
          AND association_id = ?
        `
      )
      .bind(
        paidDate,
        amountPaid,
        body.payment_reference || null,
        body.payment_mode || null,
        body.notes || null,
        renewalId,
        auth.associationId
      )
      .run();

    await c.env.DB
      .prepare(
        `
        UPDATE companies
        SET status = 'ACTIVE',
            renewal_date = ?,
            updated_at = datetime('now')
        WHERE id = ?
          AND association_id = ?
        `
      )
      .bind(newRenewalDate, renewal.company_id, auth.associationId)
      .run();

    await c.env.DB
      .prepare(
        `
        INSERT INTO membership_status_history (
          id,
          association_id,
          company_id,
          old_status,
          new_status,
          reason,
          changed_by_user_id,
          change_source,
          created_at
        )
        VALUES (?, ?, ?, ?, 'ACTIVE', ?, ?, 'RENEWAL_PAYMENT', datetime('now'))
        `
      )
      .bind(
        `msh_${crypto.randomUUID()}`,
        auth.associationId,
        renewal.company_id,
        oldStatus,
        body.notes || "Renewal payment recorded",
        userId
      )
      .run();

    await createTimelineEntry(c.env.DB, {
      organizationId: renewal.company_id,
      eventType: "RENEWAL_PAID",
      eventTitle: "Renewal payment recorded",
      eventDescription: `Paid ₹${amountPaid} on ${paidDate}. New renewal date: ${newRenewalDate}`,
      sourceModule: "membership.renewals",
      sourceRecordId: renewalId,
      createdBy: userId,
    });

    if (oldStatus !== "ACTIVE") {
      await createTimelineEntry(c.env.DB, {
        organizationId: renewal.company_id,
        eventType: "MEMBERSHIP_STATUS_CHANGED",
        eventTitle: "Membership status changed",
        eventDescription: `${oldStatus || "UNKNOWN"} → ACTIVE`,
        sourceModule: "membership.renewals",
        sourceRecordId: renewalId,
        createdBy: userId,
      });
    }

    return c.json(
      ok({
        renewal_id: renewalId,
        company_id: renewal.company_id,
        status: "PAID",
        member_status: "ACTIVE",
        renewal_date: newRenewalDate,
      })
    );
  }
);

renewalsRoutes.patch(
  "/status/:companyId",
  authMiddleware,
  permissionMiddleware("membership.manage"),
  async (c) => {
    const auth = await getAuth(c);
    const userId = c.get("userId") || auth?.sub || null;

    if (!auth?.associationId) {
      return c.json(fail("Association context is required"), 400);
    }

    const companyId = c.req.param("companyId");
    const body = await c.req.json<{ status?: string; reason?: string }>();

    const newStatus = (body.status || "").toUpperCase();

    const allowedStatuses = [
      "PENDING_APPROVAL",
      "ACTIVE",
      "GRACE_PERIOD",
      "INACTIVE",
      "SUSPENDED",
      "TERMINATED",
    ];

    if (!allowedStatuses.includes(newStatus)) {
      return c.json(fail("Invalid member status"), 400);
    }

    const company = (await c.env.DB
      .prepare(
        `
        SELECT id, status
        FROM companies
        WHERE id = ?
          AND association_id = ?
        LIMIT 1
        `
      )
      .bind(companyId, auth.associationId)
      .first()) as any;

    if (!company) {
      return c.json(fail("Member not found"), 404);
    }

    await c.env.DB
      .prepare(
        `
        UPDATE companies
        SET status = ?,
            updated_at = datetime('now')
        WHERE id = ?
          AND association_id = ?
        `
      )
      .bind(newStatus, companyId, auth.associationId)
      .run();

    await c.env.DB
      .prepare(
        `
        INSERT INTO membership_status_history (
          id,
          association_id,
          company_id,
          old_status,
          new_status,
          reason,
          changed_by_user_id,
          change_source,
          created_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, 'MANUAL', datetime('now'))
        `
      )
      .bind(
        `msh_${crypto.randomUUID()}`,
        auth.associationId,
        companyId,
        company.status || null,
        newStatus,
        body.reason || null,
        userId
      )
      .run();

    await createTimelineEntry(c.env.DB, {
      organizationId: String(companyId),
      eventType: "MEMBERSHIP_STATUS_CHANGED",
      eventTitle: "Membership status changed",
      eventDescription: `${company.status || "UNKNOWN"} → ${newStatus}${
        body.reason ? ` — ${body.reason}` : ""
      }`,
      sourceModule: "membership.renewals",
      sourceRecordId: companyId,
      createdBy: userId,
    });

    return c.json(ok({ company_id: companyId, status: newStatus }));
  }
);

export default renewalsRoutes;