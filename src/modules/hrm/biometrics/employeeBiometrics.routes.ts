import { Hono } from "hono";
import { EmployeeBiometricsService } from "./employeeBiometrics.service";
import type { EmployeeBiometricInput } from "./employeeBiometrics.service";

type AppBindings = {
  DB: D1Database;
};

const employeeBiometricsRoutes = new Hono<{ Bindings: AppBindings }>();

employeeBiometricsRoutes.get("/", async (c) => {
  const service = new EmployeeBiometricsService(c.env.DB);
  const result = await service.list();

  return c.json({
    success: true,
    data: result.results,
  });
});

employeeBiometricsRoutes.post("/", async (c) => {
  const body = await c.req.json<EmployeeBiometricInput>();
  const service = new EmployeeBiometricsService(c.env.DB);

  const data = await service.create(body);

  return c.json({
    success: true,
    data,
  });
});

employeeBiometricsRoutes.put("/:id", async (c) => {
  const id = c.req.param("id");
  const body = await c.req.json<EmployeeBiometricInput>();
  const service = new EmployeeBiometricsService(c.env.DB);

  const data = await service.update(id, body);

  return c.json({
    success: true,
    data,
  });
});

employeeBiometricsRoutes.delete("/:id", async (c) => {
  const id = c.req.param("id");
  const service = new EmployeeBiometricsService(c.env.DB);

  await service.delete(id);

  return c.json({
    success: true,
  });
});

export default employeeBiometricsRoutes;