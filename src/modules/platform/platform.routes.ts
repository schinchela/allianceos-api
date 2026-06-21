import { Hono } from "hono";
import { ok } from "../../shared/responses/apiResponse";

import associationsRoutes from "./associations.routes";
import usersRoutes from "./users.routes";
import rolesRoutes from "./roles.routes";
import modulesRoutes from "./modules.routes";
import auditRoutes from "./audit.routes";
import settingsRoutes from "./settings.routes";
import approvalsRoutes from "./approvals.routes";

const platformRoutes = new Hono();

platformRoutes.get("/ping", (c) => {
  return c.json(
    ok({
      module: "platform",
      status: "ready",
    })
  );
});

platformRoutes.route("/associations", associationsRoutes);
platformRoutes.route("/users", usersRoutes);
platformRoutes.route("/roles", rolesRoutes);
platformRoutes.route("/modules", modulesRoutes);
platformRoutes.route("/audit", auditRoutes);
platformRoutes.route("/settings", settingsRoutes);
platformRoutes.route("/approvals", approvalsRoutes);

export default platformRoutes;