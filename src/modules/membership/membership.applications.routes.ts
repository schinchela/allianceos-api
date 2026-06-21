import { Hono } from "hono";
import { ok, fail } from "../../shared/responses/apiResponse";
import { authMiddleware } from "../../shared/middleware/authMiddleware";
import { permissionMiddleware } from "../../shared/middleware/permissionMiddleware";
import { ApprovalEngineService } from "../administration/approval-engine/approvalEngine.service";

type Bindings = {
  DB: D1Database;
};

const routes = new Hono<{ Bindings: Bindings }>();

async function createApplicationApprovalRequest(
  db: D1Database,
  input: {
    associationId: string;
    applicationId: string;
    applicationNumber: string;
    organizationName: string;
    requestedBy?: string | null;
    email?: string | null;
    contactPersonName?: string | null;
  }
) {
  const existing = await db
    .prepare(
      `
      SELECT id
      FROM approval_engine_requests
      WHERE association_id = ?
        AND module_key = 'MEMBERSHIP'
        AND entity_type = 'MEMBERSHIP_APPLICATION'
        AND entity_id = ?
        AND status IN ('PENDING', 'IN_PROGRESS')
      LIMIT 1
      `
    )
    .bind(input.associationId, input.applicationId)
    .first<any>();

  if (existing) return existing;

  const approvalEngine = new ApprovalEngineService(db);

  try {
    return await approvalEngine.createRequestFromPolicy(input.associationId, {
      module_key: "MEMBERSHIP",
      entity_type: "MEMBERSHIP_APPLICATION",
      entity_id: input.applicationId,
      title: `Membership Application: ${input.organizationName}`,
      description: `Application ${input.applicationNumber} requires membership approval.`,
      requested_by: input.requestedBy || null,
      priority: "NORMAL",
      source_payload_json: JSON.stringify({
        application_id: input.applicationId,
        application_number: input.applicationNumber,
        organization_name: input.organizationName,
        contact_person_name: input.contactPersonName || null,
        email: input.email || null,
      }),
    });
  } catch (error: any) {
    console.warn("Approval request not created:", error?.message);
    return null;
  }
}

async function approveMembershipApplication(
  db: D1Database,
  associationId: string,
  id: string
) {
  const app = await db
    .prepare(
      `
      SELECT *
      FROM membership_applications
      WHERE id = ? AND association_id = ?
      `
    )
    .bind(id, associationId)
    .first<any>();

  if (!app) throw new Error("Application not found");

  if (app.approved_company_id) {
    await db
      .prepare(
        `
        UPDATE membership_applications
        SET status = 'APPROVED',
            updated_at = datetime('now')
        WHERE id = ?
          AND association_id = ?
        `
      )
      .bind(id, associationId)
      .run();

    return { companyId: app.approved_company_id };
  }

  const companyId = crypto.randomUUID();

  await db
    .prepare(
      `
      INSERT INTO companies (
        id,
        association_id,
        company_name,
        trade_name,
        membership_category_id,
        industry_category_id,
        industry_subcategory_id,
        industry_activity_id,
        email,
        phone,
        status,
        created_at,
        updated_at
      )
      VALUES (
        ?,?,?,?,?,?,
        ?,?,?,?,
        'ACTIVE',
        datetime('now'),
        datetime('now')
      )
      `
    )
    .bind(
      companyId,
      associationId,
      app.organization_name,
      app.trade_name,
      app.membership_category_id,
      app.industry_category_id,
      app.industry_subcategory_id,
      app.industry_activity_id,
      app.email,
      app.phone
    )
    .run();

  await db
    .prepare(
      `
      UPDATE membership_applications
      SET status = 'APPROVED',
          approved_company_id = ?,
          updated_at = datetime('now')
      WHERE id = ?
        AND association_id = ?
      `
    )
    .bind(companyId, id, associationId)
    .run();

  return { companyId };
}

routes.get(
  "/",
  authMiddleware,
  permissionMiddleware("membership.view"),
  async (c) => {
    const associationId = c.get("associationId");

    const result = await c.env.DB
      .prepare(
        `
        SELECT *
        FROM membership_applications
        WHERE association_id = ?
        ORDER BY created_at DESC
        `
      )
      .bind(associationId)
      .all();

    return c.json(ok(result.results || []));
  }
);

routes.post(
  "/",
  authMiddleware,
  permissionMiddleware("membership.manage"),
  async (c) => {
    const associationId = c.get("associationId");
    const body = await c.req.json<any>();

    const id = crypto.randomUUID();
    const applicationNumber = "APP-" + Date.now();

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
          created_at,
          updated_at
        )
        VALUES (
          ?,?,?,?,?,?,
          ?,?,?,
          ?,?,?,?,?,?,
          ?,?,
          ?,?,?,?,?,?,
          ?,?,?,?,
          ?,datetime('now'),datetime('now')
        )
        `
      )
      .bind(
        id,
        associationId,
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
        body.contact_person_phone || null,
        "SUBMITTED"
      )
      .run();

    await createApplicationApprovalRequest(c.env.DB, {
      associationId,
      applicationId: id,
      applicationNumber,
      organizationName: body.organization_name || "Membership Applicant",
      requestedBy: c.get("userId") || null,
      email: body.email || null,
      contactPersonName: body.contact_person_name || null,
    });

    return c.json(ok({ id, applicationNumber }));
  }
);

routes.post(
  "/:id/submit",
  authMiddleware,
  permissionMiddleware("membership.manage"),
  async (c) => {
    const associationId = c.get("associationId");
    const id = c.req.param("id")!;

    if (!id) return c.json(fail("Application id is required"), 400);

    const app = await c.env.DB
      .prepare(
        `
        SELECT *
        FROM membership_applications
        WHERE id = ?
          AND association_id = ?
        LIMIT 1
        `
      )
      .bind(id, associationId)
      .first<any>();

    if (!app) return c.json(fail("Application not found"), 404);

    await c.env.DB
      .prepare(
        `
        UPDATE membership_applications
        SET status = 'SUBMITTED',
            submitted_at = COALESCE(submitted_at, datetime('now')),
            updated_at = datetime('now')
        WHERE id = ?
          AND association_id = ?
        `
      )
      .bind(id, associationId)
      .run();

    await createApplicationApprovalRequest(c.env.DB, {
      associationId,
      applicationId: id,
      applicationNumber: app.application_number,
      organizationName: app.organization_name,
      requestedBy: c.get("userId") || null,
      email: app.email || null,
      contactPersonName: app.contact_person_name || null,
    });

    return c.json(ok({ id, status: "SUBMITTED" }));
  }
);

routes.post(
  "/:id/review",
  authMiddleware,
  permissionMiddleware("membership.manage"),
  async (c) => {
    const associationId = c.get("associationId");
    const id = c.req.param("id")!;

    if (!id) return c.json(fail("Application id is required"), 400);

    await c.env.DB
      .prepare(
        `
        UPDATE membership_applications
        SET status = 'UNDER_REVIEW',
            updated_at = datetime('now')
        WHERE id = ?
          AND association_id = ?
        `
      )
      .bind(id, associationId)
      .run();

    return c.json(ok({ id, status: "UNDER_REVIEW" }));
  }
);

routes.post(
  "/:id/request-documents",
  authMiddleware,
  permissionMiddleware("membership.manage"),
  async (c) => {
    const associationId = c.get("associationId");
    const id = c.req.param("id")!;

    if (!id) return c.json(fail("Application id is required"), 400);

    await c.env.DB
      .prepare(
        `
        UPDATE membership_applications
        SET status = 'DOCUMENTS_REQUIRED',
            updated_at = datetime('now')
        WHERE id = ?
          AND association_id = ?
        `
      )
      .bind(id, associationId)
      .run();

    return c.json(ok({ id, status: "DOCUMENTS_REQUIRED" }));
  }
);

routes.post(
  "/:id/reject",
  authMiddleware,
  permissionMiddleware("membership.manage"),
  async (c) => {
    const associationId = c.get("associationId");
    const id = c.req.param("id")!;

    if (!id) return c.json(fail("Application id is required"), 400);

    const body = await c.req.json<any>().catch(() => ({}));

    await c.env.DB
      .prepare(
        `
        UPDATE membership_applications
        SET status = 'REJECTED',
            review_notes = ?,
            updated_at = datetime('now')
        WHERE id = ?
          AND association_id = ?
        `
      )
      .bind(body.review_notes || null, id, associationId)
      .run();

    return c.json(ok({ id, status: "REJECTED" }));
  }
);

routes.post(
  "/:id/withdraw",
  authMiddleware,
  permissionMiddleware("membership.manage"),
  async (c) => {
    const associationId = c.get("associationId");
    const id = c.req.param("id")!;

    if (!id) return c.json(fail("Application id is required"), 400);

    await c.env.DB
      .prepare(
        `
        UPDATE membership_applications
        SET status = 'WITHDRAWN',
            updated_at = datetime('now')
        WHERE id = ?
          AND association_id = ?
        `
      )
      .bind(id, associationId)
      .run();

    return c.json(ok({ id, status: "WITHDRAWN" }));
  }
);

routes.post(
  "/:id/approve",
  authMiddleware,
  permissionMiddleware("membership.manage"),
  async (c) => {
    const associationId = c.get("associationId");
    const id = c.req.param("id")!;

    if (!id) return c.json(fail("Application id is required"), 400);

    try {
      const result = await approveMembershipApplication(c.env.DB, associationId, id);
      return c.json(ok(result));
    } catch (error: any) {
      return c.json(fail(error.message || "Application approval failed"), 400);
    }
  }
);

routes.get(
  "/:id/360",
  authMiddleware,
  permissionMiddleware("membership.view"),
  async (c) => {
    const associationId = c.get("associationId");
    const id = c.req.param("id");

    const application: any = await c.env.DB
      .prepare(
        `
        SELECT *
        FROM membership_applications
        WHERE id = ?
          AND association_id = ?
        `
      )
      .bind(id, associationId)
      .first();

    if (!application) return c.json(fail("Application not found"), 404);

    const approval: any = await c.env.DB
      .prepare(
        `
        SELECT *
        FROM approval_engine_requests
        WHERE association_id = ?
          AND entity_type = 'MEMBERSHIP_APPLICATION'
          AND entity_id = ?
        ORDER BY created_at DESC
        LIMIT 1
        `
      )
      .bind(associationId, id)
      .first();

    const approvalSteps = approval
      ? await c.env.DB
          .prepare(
            `
            SELECT *
            FROM approval_engine_steps
            WHERE association_id = ?
              AND approval_request_id = ?
            ORDER BY step_number ASC
            `
          )
          .bind(associationId, approval.id)
          .all()
      : { results: [] };

    const audit = await c.env.DB
      .prepare(
        `
        SELECT *
        FROM administration_audit_log
        WHERE association_id = ?
          AND entity_type = 'MEMBERSHIP_APPLICATION'
          AND entity_id = ?
        ORDER BY created_at DESC
        `
      )
      .bind(associationId, id)
      .all();

    const company = application.approved_company_id
      ? await c.env.DB
          .prepare(
            `
            SELECT *
            FROM companies
            WHERE id = ?
            `
          )
          .bind(application.approved_company_id)
          .first()
      : null;

    return c.json(
      ok({
        application,
        approval,
        approvalSteps: approvalSteps.results || [],
        audit: audit.results || [],
        company,
        documents: [],
        notes: [],
        timeline: [],
      })
    );
  }
);

routes.get(
  "/:id",
  authMiddleware,
  permissionMiddleware("membership.view"),
  async (c) => {
    const associationId = c.get("associationId");
    const id = c.req.param("id");

    const application = await c.env.DB
      .prepare(
        `
        SELECT *
        FROM membership_applications
        WHERE id = ?
          AND association_id = ?
        `
      )
      .bind(id, associationId)
      .first();

    if (!application) return c.json(fail("Application not found"), 404);

    return c.json(ok(application));
  }
);

export default routes;