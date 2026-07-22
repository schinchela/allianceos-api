import { Hono } from "hono";
import { SkillGapService } from "./skillGap.service";

type Bindings = {
  DB: D1Database;
};

const routes = new Hono<{ Bindings: Bindings }>();

function getAssociationId(c: any) {
  return (
    c.get("associationId") ||
    c.get("tenantId") ||
    c.req.header("x-tenant-id") ||
    "default_tenant"
  );
}

routes.get("/", async (c) => {
  const service = new SkillGapService(c.env.DB, getAssociationId(c));
  const data = await service.getDashboard();

  return c.json({
    success: true,
    data,
  });
});

export default routes;