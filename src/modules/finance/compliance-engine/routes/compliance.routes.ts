import { Hono } from "hono";

import { directTaxRoutes } from "../direct-tax-engine";
import { bootstrapComplianceRegistry } from "../registry";
import { ComplianceService } from "../services";

type Bindings = {
  DB: D1Database;
};

export const complianceRoutes = new Hono<{ Bindings: Bindings }>();

complianceRoutes.route("/direct-tax", directTaxRoutes);

complianceRoutes.get("/adapters", async (c) => {
  bootstrapComplianceRegistry();

  const service = new ComplianceService();

  return c.json({
    success: true,
    data: service.listAdapters(),
  });
});

complianceRoutes.get("/countries", async (c) => {
  bootstrapComplianceRegistry();

  const service = new ComplianceService();

  return c.json({
    success: true,
    data: service.listCountries(),
  });
});

complianceRoutes.get("/packs", async (c) => {
  bootstrapComplianceRegistry();

  const service = new ComplianceService();

  return c.json({
    success: true,
    data: service.listInstalledPacks({
      countryCode: c.req.query("countryCode") as any,
    }),
  });
});

complianceRoutes.get("/laws", async (c) => {
  bootstrapComplianceRegistry();

  const service = new ComplianceService();

  return c.json({
    success: true,
    data: service.listLaws(c.req.query("countryCode") as any),
  });
});

complianceRoutes.get("/rules", async (c) => {
  bootstrapComplianceRegistry();

  const service = new ComplianceService();

  return c.json({
    success: true,
    data: service.listRules({
      countryCode: c.req.query("countryCode") as any,
      lawCode: c.req.query("lawCode") || undefined,
      lawVersion: c.req.query("lawVersion") || undefined,
    }),
  });
});

complianceRoutes.get("/simulations", async (c) => {
  bootstrapComplianceRegistry();

  const service = new ComplianceService();

  return c.json({
    success: true,
    data: service.listSimulations({
      countryCode: c.req.query("countryCode") as any,
      lawCode: c.req.query("lawCode") || undefined,
    }),
  });
});

complianceRoutes.post("/calculate", async (c) => {
  try {
    bootstrapComplianceRegistry();

    const body = await c.req.json();
    const service = new ComplianceService();

    const result = await service.calculate(body);

    return c.json({
      success: true,
      data: result,
    });
  } catch (error) {
    return c.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to calculate compliance.",
      },
      400,
    );
  }
});