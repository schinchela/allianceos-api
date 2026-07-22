import { Hono } from "hono";

import {
  checkVoucherPipeline,
  findFinanceEvent,
  findFinanceVoucherManifest,
  listFinanceEvents,
  resolveVoucherCapabilities,
} from "..";

export const voucherFrameworkRoutes = new Hono();

voucherFrameworkRoutes.get("/events", (c) => {
  return c.json({
    success: true,
    data: listFinanceEvents(),
  });
});

voucherFrameworkRoutes.get("/events/:eventCode", (c) => {
  const event =
    findFinanceEvent(c.req.param("eventCode"));

  return c.json({
    success: Boolean(event),
    data: event ?? null,
  });
});

voucherFrameworkRoutes.get("/manifests/:eventCode", (c) => {
  const manifest =
    findFinanceVoucherManifest(c.req.param("eventCode"));

  return c.json({
    success: Boolean(manifest),
    data: manifest ?? null,
  });
});

voucherFrameworkRoutes.get("/capabilities/:eventCode", (c) => {
  const capabilities =
    resolveVoucherCapabilities(c.req.param("eventCode"));

  return c.json({
    success: Boolean(capabilities),
    data: capabilities ?? null,
  });
});

voucherFrameworkRoutes.get("/capabilities/:eventCode/:pipelineName", (c) => {
  const result =
    checkVoucherPipeline(
      c.req.param("eventCode"),
      c.req.param("pipelineName") as any,
    );

  return c.json({
    success: Boolean(result),
    data: result ?? null,
  });
});