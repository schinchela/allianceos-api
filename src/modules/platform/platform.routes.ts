import { Hono } from "hono";
import { ok } from "../../shared/responses/apiResponse";

import associationsRoutes from "./associations.routes";
import dashboardRoutes from "./dashboard.routes";
import usersRoutes from "./users.routes";
import rolesRoutes from "./roles.routes";
import modulesRoutes from "./modules.routes";
import auditRoutes from "./audit.routes";
import settingsRoutes from "./settings.routes";
import approvalsRoutes from "./approvals.routes";
import accessMatrixRoutes from "./access-matrix/accessMatrix.routes";
import databaseDoctorRoutes from "./database-doctor/databaseDoctor.routes";
import tenantMigrationRoutes from "./tenant-migration/tenantMigration.routes";
import systemMonitoringRoutes from "./system-monitoring/systemMonitoring.routes";
import subscriptionsRoutes from "./subscriptions/subscriptions.routes";
import meRoutes from "./me.routes";
import securityRoutes from "./security/security.routes";
import databaseBackupsRoutes from "./database-backups/databaseBackups.routes";

const platformRoutes = new Hono();

platformRoutes.get("/ping", (c) => {
  return c.json(
    ok({
      module: "platform",
      status: "ready",
    })
  );
});

platformRoutes.route("/dashboard", dashboardRoutes);

platformRoutes.route("/associations", associationsRoutes);
platformRoutes.route("/users", usersRoutes);
platformRoutes.route("/roles", rolesRoutes);
platformRoutes.route("/modules", modulesRoutes);
platformRoutes.route("/audit", auditRoutes);
platformRoutes.route("/settings", settingsRoutes);
platformRoutes.route("/approvals", approvalsRoutes);
platformRoutes.route("/access-matrix", accessMatrixRoutes);
platformRoutes.route("/database-doctor", databaseDoctorRoutes);
platformRoutes.route("/tenant-migration", tenantMigrationRoutes);
platformRoutes.route("/subscriptions", subscriptionsRoutes);
platformRoutes.route("/system-monitoring", systemMonitoringRoutes);
platformRoutes.route("/me", meRoutes);
platformRoutes.route("/security", securityRoutes);
platformRoutes.route("/database-backups", databaseBackupsRoutes);

export default platformRoutes;