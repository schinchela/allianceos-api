import { Hono } from "hono";
import { ActivityCenterService } from "./activityCenter.service";

type Bindings = {
  DB: D1Database;
};

const routes = new Hono<{ Bindings: Bindings }>();

function getAssociationId(c: any) {
  return (
    c.get("associationId") ||
    c.get("tenantId") ||
    c.req.header("x-tenant-id")
  );
}

routes.get("/", async (c) => {
  const service = new ActivityCenterService(c.env.DB);

  const data = await service.getFeed(
    getAssociationId(c),
    Number(c.req.query("limit") || 100)
  );

  return c.json({
    success: true,
    data,
  });
});

export default routes;