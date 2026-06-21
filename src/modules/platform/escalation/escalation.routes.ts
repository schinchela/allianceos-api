import { Hono } from "hono";
import { EscalationService } from "./escalation.service";

type Bindings = {
  DB: D1Database;
};

export const escalationRoutes = new Hono<{ Bindings: Bindings }>();

const getTenant = (c: any) =>
  c.get("tenantId") || c.req.header("x-tenant-id") || "default_tenant";

const service = (c: any) => new EscalationService(c.env.DB);

/**
 * GET POLICIES
 */
escalationRoutes.get("/policies", async (c) => {
  const tenantId = getTenant(c);

  const res = await c.env.DB
    .prepare(
      `SELECT * FROM approvals_escalation_policies
       WHERE tenant_id = ?
       ORDER BY created_at DESC`
    )
    .bind(tenantId)
    .all();

  return c.json({ success: true, data: res.results });
});

/**
 * TOGGLE POLICY
 */
escalationRoutes.post("/toggle", async (c) => {
  const body = await c.req.json();
  const tenantId = getTenant(c);

  const id = await service(c).togglePolicy(
    tenantId,
    body.module,
    body.entityType,
    body.enabled
  );

  return c.json({ success: true, data: { policyId: id } });
});

/**
 * UPDATE MODE
 */
escalationRoutes.post("/mode", async (c) => {
  const body = await c.req.json();

  await c.env.DB
    .prepare(
      `UPDATE approvals_escalation_policies
       SET execution_mode = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`
    )
    .bind(body.mode, body.policyId)
    .run();

  return c.json({ success: true });
});

/**
 * CREATE RULE
 */
escalationRoutes.post("/rules", async (c) => {
  const body = await c.req.json();

  const id = await service(c).createRule(body.policyId, body.rule);

  return c.json({ success: true, data: { ruleId: id } });
});

/**
 * START INSTANCE
 */
escalationRoutes.post("/instance/start", async (c) => {
  const body = await c.req.json();
  const tenantId = getTenant(c);

  const id = await service(c).createInstance(
    tenantId,
    body.policyId,
    body.entityType,
    body.entityId
  );

  return c.json({ success: true, data: { instanceId: id } });
});


/**
 * GET ESCALATION BY ENTITY
 */
escalationRoutes.get("/entity/:entityType/:entityId", async (c) => {
  const tenantId = getTenant(c);
  const entityType = c.req.param("entityType");
  const entityId = c.req.param("entityId");

  const instance: any = await c.env.DB
    .prepare(
      `SELECT *
       FROM approvals_escalation_instances
       WHERE tenant_id = ?
       AND entity_type = ?
       AND entity_id = ?
       ORDER BY created_at DESC
       LIMIT 1`
    )
    .bind(tenantId, entityType, entityId)
    .first();

  if (!instance) {
    return c.json({
      success: true,
      data: {
        instance: null,
        events: [],
      },
    });
  }

  const events = await c.env.DB
    .prepare(
      `SELECT *
       FROM approvals_escalation_events
       WHERE instance_id = ?
       ORDER BY created_at DESC`
    )
    .bind(instance.id)
    .all();

  return c.json({
    success: true,
    data: {
      instance,
      events: events.results || [],
    },
  });
});

/**
 * GET INSTANCES
 */
escalationRoutes.get("/instances", async (c) => {
  const tenantId = getTenant(c);

  const res = await c.env.DB
    .prepare(
      `SELECT * FROM approvals_escalation_instances
       WHERE tenant_id = ?
       ORDER BY created_at DESC`
    )
    .bind(tenantId)
    .all();

  return c.json({ success: true, data: res.results });
});

/**
 * INTELLIGENCE SUMMARY (FINAL VERSION)
 */
escalationRoutes.get("/intelligence/summary", async (c) => {
  const tenantId = getTenant(c);
  const now = new Date().toISOString();

  const total = await c.env.DB
    .prepare(
      `SELECT COUNT(*) as count
       FROM approvals_escalation_instances
       WHERE tenant_id = ?`
    )
    .bind(tenantId)
    .first<any>();

  const active = await c.env.DB
    .prepare(
      `SELECT COUNT(*) as count
       FROM approvals_escalation_instances
       WHERE tenant_id = ?
       AND status = 'ACTIVE'`
    )
    .bind(tenantId)
    .first<any>();

  const breached = await c.env.DB
    .prepare(
      `SELECT COUNT(*) as count
       FROM approvals_escalation_instances
       WHERE tenant_id = ?
       AND status = 'ACTIVE'
       AND next_trigger_at <= ?`
    )
    .bind(tenantId, now)
    .first<any>();

  const avg = await c.env.DB
    .prepare(
      `SELECT AVG(current_level) as avg_level
       FROM approvals_escalation_instances
       WHERE tenant_id = ?`
    )
    .bind(tenantId)
    .first<any>();

  return c.json({
    success: true,
    data: {
      total_instances: total?.count || 0,
      active_instances: active?.count || 0,
      breached_instances: breached?.count || 0,
      avg_escalation_level: avg?.avg_level || 0,
    },
  });
});

/**
 * CRON RUN
 */
escalationRoutes.post("/cron/run", async (c) => {
  const processed = await service(c).run();

  return c.json({
    success: true,
    data: { processed },
  });
});

export default escalationRoutes;