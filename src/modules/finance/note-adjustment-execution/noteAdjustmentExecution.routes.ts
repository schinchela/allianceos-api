import { Hono } from "hono";
import { NoteAdjustmentExecutionService } from "./noteAdjustmentExecution.service";

type Bindings = { DB: D1Database };
type Variables = { tenantId?: string; userId?: string };

export const noteAdjustmentExecutionRoutes = new Hono<{ Bindings: Bindings; Variables: Variables }>();

function context(c: any) {
  const tenantId = c.get("tenantId") ?? c.req.header("x-tenant-id");
  const financeTenantId = c.req.header("x-finance-tenant-id") ?? c.req.query("financeTenantId");
  const organizationId = c.req.query("organizationId");
  if (!tenantId || !financeTenantId || !organizationId) {
    throw new Error("tenantId, financeTenantId and organizationId are required.");
  }
  return { tenantId, financeTenantId, organizationId, userId: c.get("userId") ?? c.req.header("x-user-id") ?? null };
}

for (const [path, kind] of [["credit-notes", "CREDIT_NOTE"], ["debit-notes", "DEBIT_NOTE"]] as const) {
  noteAdjustmentExecutionRoutes.post(`/${path}/:id/execute`, async (c) => {
    try {
      const body = await c.req.json();
      const data = await new NoteAdjustmentExecutionService(c.env.DB).execute(kind, c.req.param("id"), context(c), body);
      return c.json({ success: true, data });
    } catch (error) {
      return c.json({ success: false, error: error instanceof Error ? error.message : "Adjustment execution failed." }, 400);
    }
  });

  noteAdjustmentExecutionRoutes.post(`/${path}/:id/reverse`, async (c) => {
    try {
      const body = await c.req.json();
      const reason = String(body.reason ?? body.remarks ?? "").trim();
      if (!reason) throw new Error("Reversal reason is required.");
      const data = await new NoteAdjustmentExecutionService(c.env.DB).reverse(kind, c.req.param("id"), context(c), reason);
      return c.json({ success: true, data });
    } catch (error) {
      return c.json({ success: false, error: error instanceof Error ? error.message : "Adjustment reversal failed." }, 400);
    }
  });
}
