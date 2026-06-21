import { Hono } from "hono";
import { ok } from "../../shared/responses/apiResponse";
import { authMiddleware } from "../../shared/middleware/authMiddleware";
import { permissionMiddleware } from "../../shared/middleware/permissionMiddleware";

type Bindings = {
  DB: D1Database;
  JWT_SECRET: string;
};

const settingsRoutes = new Hono<{ Bindings: Bindings }>();

settingsRoutes.get(
  "/",
  authMiddleware,
  permissionMiddleware("platform.manage"),
  async (c) => {
    return c.json(
      ok({
        platformName: "AllianceOS",
        platformDomain: "allianceos.schinchela.com",
        supportEmail: "admin@schinchela.com",
        version: "1.0.0",
        environment: "local",
      })
    );
  }
);

export default settingsRoutes;