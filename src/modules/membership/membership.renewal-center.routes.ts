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

const renewalCenterRoutes = new Hono<{ Bindings: Bindings }>();

async function getAuth(c: any) {
  const authHeader = c.req.header("Authorization");

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }

  const token = authHeader.substring(7);
  return verifyToken(token, c.env.JWT_SECRET);
}

renewalCenterRoutes.get(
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

    const where: string[] = ["mr.association_id = ?"];
    const params: any[] = [auth.associationId];

    if (status === "DUE") {
      where.push("mr.status = 'DUE'");
    }

    if (status === "OVERDUE") {
      where.push("mr.status <> 'PAID' AND date(mr.due_date) < date('now')");
    }

    if (status === "PAID") {
      where.push("mr.status = 'PAID'");
    }

    if (search) {
      where.push(`
        (
          co.company_name LIKE ?
          OR co.membership_number LIKE ?
          OR mr.renewal_year LIKE ?
        )
      `);

      const like = `%${search}%`;
      params.push(like, like, like);
    }

    const result = await c.env.DB
      .prepare(
        `
        SELECT
          mr.*,
          co.company_name,
          co.membership_number,
          co.status AS member_status,
          co.email,
          co.phone,
          mc.category_code,
          mc.category_name
        FROM membership_renewals mr
        JOIN companies co
          ON co.id = mr.company_id
        LEFT JOIN membership_categories mc
          ON mc.id = co.membership_category_id
        WHERE ${where.join(" AND ")}
        ORDER BY
          CASE
            WHEN mr.status <> 'PAID' AND date(mr.due_date) < date('now') THEN 0
            WHEN mr.status = 'DUE' THEN 1
            WHEN mr.status = 'PAID' THEN 2
            ELSE 3
          END,
          mr.due_date ASC
        `
      )
      .bind(...params)
      .all();

    return c.json(ok(result.results ?? []));
  }
);

renewalCenterRoutes.get(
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
          status,
          due_date,
          amount_due,
          amount_paid
        FROM membership_renewals
        WHERE association_id = ?
        `
      )
      .bind(auth.associationId)
      .all();

    const rows = result.results ?? [];
    const today = new Date();

    const due = rows.filter((r: any) => r.status === "DUE").length;

    const overdue = rows.filter((r: any) => {
      if (!r.due_date) return false;
      return r.status !== "PAID" && new Date(r.due_date) < today;
    }).length;

    const paid = rows.filter((r: any) => r.status === "PAID").length;

    const amountDue = rows.reduce(
      (sum: number, r: any) => sum + Number(r.amount_due || 0),
      0
    );

    const amountCollected = rows.reduce(
      (sum: number, r: any) => sum + Number(r.amount_paid || 0),
      0
    );

    return c.json(
      ok({
        total: rows.length,
        due,
        overdue,
        paid,
        amountDue,
        amountCollected,
        outstanding: Math.max(amountDue - amountCollected, 0),
      })
    );
  }
);

renewalCenterRoutes.post(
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
        VALUES (?, ?, ?, ?, 'ACTIVE', ?, ?, 'RENEWAL_CENTER_PAYMENT', datetime('now'))
        `
      )
      .bind(
        `msh_${crypto.randomUUID()}`,
        auth.associationId,
        renewal.company_id,
        oldStatus,
        body.notes || "Renewal payment recorded from Renewal Center",
        userId
      )
      .run();

    await createTimelineEntry(c.env.DB, {
      organizationId: renewal.company_id,
      eventType: "RENEWAL_PAID",
      eventTitle: "Renewal payment recorded",
      eventDescription: `Paid ₹${amountPaid} on ${paidDate}. New renewal date: ${newRenewalDate}`,
      sourceModule: "membership.renewal_center",
      sourceRecordId: renewalId,
      createdBy: userId,
    });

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

export default renewalCenterRoutes;