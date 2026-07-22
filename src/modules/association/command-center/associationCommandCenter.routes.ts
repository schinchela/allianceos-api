import { Hono } from "hono";
import { AssociationCommandCenterService } from "./associationCommandCenter.service";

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
  const service = new AssociationCommandCenterService(c.env.DB);
  const data = await service.getSummary(getAssociationId(c));

  return c.json({
    success: true,
    data,
  });
});

export default routes;