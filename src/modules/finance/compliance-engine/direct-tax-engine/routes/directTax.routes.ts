/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * directTax.routes.ts
 *
 * Package:
 * DTX-045G
 */

import { Hono } from "hono";

import {
  directTaxChallanRoutes,
} from "../challan";

import {
  directTaxMappingRoutes,
} from "../mapping";

import {
  directTaxReturnRoutes,
} from "../returns";

import {
  DirectTaxService,
} from "../services";

import {
  directTaxCertificateRoutes,
} from "../certificates/routes";

type Bindings = {
  DB: D1Database;
};

export const directTaxRoutes =
  new Hono<{ Bindings: Bindings }>();

directTaxRoutes.route(
  "/mapping",
  directTaxMappingRoutes,
);

directTaxRoutes.route(
  "/challans",
  directTaxChallanRoutes,
);

directTaxRoutes.route(
  "/returns",
  directTaxReturnRoutes,
);

directTaxRoutes.route(
  "/certificates",
  directTaxCertificateRoutes,
);

directTaxRoutes.get(
  "/providers",
  async (c) => {
    const service =
      new DirectTaxService();



    return c.json({
      success: true,
      data: service.listProviders(),
    });
  },
);

directTaxRoutes.post(
  "/determine",
  async (c) => {
    try {
      const body =
        await c.req.json();

      const service =
        new DirectTaxService(c.env.DB);

      const result =
        await service.determine(
          body,
        );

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
              : "Failed to determine direct tax.",
        },
        400,
      );
    }
  },
);

directTaxRoutes.post(
  "/determine-decision",
  async (c) => {
    try {
      const body =
        await c.req.json();

      const service =
        new DirectTaxService(c.env.DB);

      const result =
        await service.determineDecision(
          body,
        );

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
              : "Failed to determine direct tax decision.",
        },
        400,
      );
    }
  },
);