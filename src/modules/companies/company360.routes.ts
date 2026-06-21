import { Hono } from "hono";
import { ok, fail } from "../../shared/responses/apiResponse";

type Bindings = {
  DB: D1Database;
};

const crm = new Hono<{ Bindings: Bindings }>();

crm.get("/:id/360", async (c) => {
  const id = c.req.param("id");

  const company = await c.env.DB
    .prepare(`SELECT * FROM companies WHERE id = ?`)
    .bind(id)
    .first();

  if (!company) return c.json(fail("Company not found"), 404);

  const [experts, renewals, timeline, documents] = await Promise.all([
    c.env.DB.prepare(`SELECT * FROM expert_members WHERE company_id = ?`)
      .bind(id)
      .all(),

    c.env.DB.prepare(`SELECT * FROM membership_renewals WHERE company_id = ?`)
      .bind(id)
      .all(),

    c.env.DB.prepare(`SELECT * FROM member_timeline WHERE company_id = ?`)
      .bind(id)
      .all(),

    c.env.DB.prepare(`SELECT * FROM member_documents WHERE company_id = ?`)
      .bind(id)
      .all(),
  ]);

  return c.json(
    ok({
      company,
      experts: experts.results || [],
      renewals: renewals.results || [],
      timeline: timeline.results || [],
      documents: documents.results || [],
    })
  );
});

export default crm;