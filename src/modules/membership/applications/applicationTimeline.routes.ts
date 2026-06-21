import { Hono } from "hono";

import { ok, fail } from "../../../shared/responses/apiResponse";
import { authMiddleware } from "../../../shared/middleware/authMiddleware";
import { permissionMiddleware } from "../../../shared/middleware/permissionMiddleware";

type Bindings = {
  DB: D1Database;
};

const routes = new Hono<{ Bindings: Bindings }>();

routes.get(
  "/:applicationId",
  authMiddleware,
  permissionMiddleware("membership.view"),
  async (c) => {
    const applicationId = String(c.req.param("applicationId"));
    const associationId = c.get("associationId");

    if (!associationId) {
      return c.json(fail("Association context missing"), 400);
    }

    const application = await c.env.DB
      .prepare(
        `
        SELECT *
        FROM membership_applications
        WHERE id = ?
          AND association_id = ?
        LIMIT 1
        `
      )
      .bind(applicationId, associationId)
      .first<any>();

    if (!application) {
      return c.json(fail("Application not found"), 404);
    }

    const events = [
      {
        id: "created",
        event_type: "APPLICATION_CREATED",
        event_title: "Application Created",
        event_description: application.organization_name || null,
        event_date: application.created_at,
      },
      {
        id: "submitted",
        event_type: "APPLICATION_SUBMITTED",
        event_title: "Application Submitted",
        event_description: application.application_number || null,
        event_date: application.submitted_at,
      },
      {
        id: "reviewed",
        event_type: "APPLICATION_UNDER_REVIEW",
        event_title: "Moved to Review",
        event_description: application.review_notes || null,
        event_date: application.reviewed_at,
      },
      {
        id: "approved",
        event_type: "APPLICATION_APPROVED",
        event_title: "Application Approved",
        event_description: application.approved_company_id || null,
        event_date: application.approved_at,
      },
      {
        id: "rejected",
        event_type: "APPLICATION_REJECTED",
        event_title: "Application Rejected",
        event_description:
          application.rejection_reason || application.review_notes || null,
        event_date: application.rejected_at,
      },
    ].filter((event) => Boolean(event.event_date));

    return c.json(ok(events));
  }
);

export default routes;