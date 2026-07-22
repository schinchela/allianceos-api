import { Hono } from "hono";
import { ok } from "../../../shared/responses/apiResponse";
import { DatabaseBackupsService } from "./databaseBackups.service";

type Bindings = {
  DB: any;
  STORAGE_BUCKET: any;
};

const databaseBackupsRoutes = new Hono<{ Bindings: Bindings }>();

databaseBackupsRoutes.get("/settings", async (c) => {
  const service = new DatabaseBackupsService(c.env);
  const result = await service.getSettings("platform");

  return c.json(ok(result));
});

databaseBackupsRoutes.put("/settings", async (c) => {
  const body = await c.req.json<any>();
  const service = new DatabaseBackupsService(c.env);
  const result = await service.updateSettings(body);

  return c.json(ok(result));
});

databaseBackupsRoutes.get("/runs", async (c) => {
  const service = new DatabaseBackupsService(c.env);
  const result = await service.listRuns();

  return c.json(ok(result.results || []));
});

databaseBackupsRoutes.post("/run", async (c) => {
  const body = await c.req.json<any>().catch(() => ({}));
  const service = new DatabaseBackupsService(c.env);

  const result = await service.createBackup({
    association_id: body.association_id || "platform",
    backup_type: "MANUAL",
    created_by: c.req.header("x-user-id") || null,
  });

  return c.json(ok(result));
});

databaseBackupsRoutes.get("/restore-runs", async (c) => {
  const service = new DatabaseBackupsService(c.env);
  const result = await service.listRestoreRuns();

  return c.json(ok(result.results || []));
});

export default databaseBackupsRoutes;