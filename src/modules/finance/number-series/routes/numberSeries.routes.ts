import { Hono } from "hono";

import { BaseFinanceRoute } from "../../shared/base/BaseFinanceRoute";

import { NumberSeriesService } from "../services/numberSeries.service";

import {
  validateCreateNumberSeriesDto,
  validateUpdateNumberSeriesDto,
} from "../validators/numberSeries.validator";

type FinanceBindings = {
  DB: D1Database;
};

type FinanceVariables = {
  tenantId?: string;
  userId?: string;
};

class NumberSeriesRoutes extends BaseFinanceRoute {}

const handler = new NumberSeriesRoutes();

export const numberSeriesRoutes =
  new Hono<{
    Bindings: FinanceBindings;
    Variables: FinanceVariables;
  }>();

function financeTenantId(
  c: any,
): string {
  return (
    c.req.header(
      "x-finance-tenant-id",
    ) ||
    c.req.query(
      "financeTenantId",
    ) ||
    ""
  );
}

function userId(
  c: any,
): string {
  return handler.userId(c) || "SYSTEM";
}

function context(c: any) {
  return {
    tenantId:
      handler.tenantCode(c),

    financeTenantId:
      financeTenantId(c),

    organizationId:
      handler.organizationId(c),
  };
}

numberSeriesRoutes.get(
  "/",
  async (c) =>
    handler.execute(async () => {
      const service =
        new NumberSeriesService(
          c.env.DB,
        );

      const numberSeries =
        await service.list({
          ...context(c),

          status:
            c.req.query("status") ||
            undefined,
        });

      return handler.ok({
        numberSeries,
      });
    }),
);

numberSeriesRoutes.get(
  "/:id",
  async (c) =>
    handler.execute(async () => {
      const service =
        new NumberSeriesService(
          c.env.DB,
        );

      const numberSeries =
        await service.get({
          ...context(c),

          id: handler.pathId(
            c,
            "id",
          ),
        });

      return handler.ok({
        numberSeries,
      });
    }),
);

numberSeriesRoutes.get(
  "/:id/preview",
  async (c) =>
    handler.execute(async () => {
      const service =
        new NumberSeriesService(
          c.env.DB,
        );

      const preview =
        await service.preview({
          ...context(c),

          id: handler.pathId(
            c,
            "id",
          ),
        });

      return handler.ok({
        preview,
      });
    }),
);

numberSeriesRoutes.post(
  "/:id/allocate",
  async (c) =>
    handler.execute(async () => {
      const service =
        new NumberSeriesService(
          c.env.DB,
        );

      const allocation =
        await service.allocate({
          ...context(c),

          id: handler.pathId(
            c,
            "id",
          ),

          userId: userId(c),
        });

      return handler.ok({
        allocation,
      });
    }),
);

numberSeriesRoutes.post(
  "/",
  async (c) =>
    handler.execute(async () => {
      const service =
        new NumberSeriesService(
          c.env.DB,
        );

      const dto =
        validateCreateNumberSeriesDto(
          await handler.json(c),
        );

      const numberSeries =
        await service.create({
          tenantId:
            handler.tenantCode(c),

          financeTenantId:
            financeTenantId(c),

          userId: userId(c),

          dto,
        });

      return handler.created({
        numberSeries,
      });
    }),
);

numberSeriesRoutes.put(
  "/:id",
  async (c) =>
    handler.execute(async () => {
      const service =
        new NumberSeriesService(
          c.env.DB,
        );

      const dto =
        validateUpdateNumberSeriesDto(
          await handler.json(c),
        );

      const numberSeries =
        await service.update({
          ...context(c),

          id: handler.pathId(
            c,
            "id",
          ),

          userId: userId(c),

          dto,
        });

      return handler.ok({
        numberSeries,
      });
    }),
);

numberSeriesRoutes.delete(
  "/:id",
  async (c) =>
    handler.execute(async () => {
      const service =
        new NumberSeriesService(
          c.env.DB,
        );

      await service.delete({
        ...context(c),

        id: handler.pathId(
          c,
          "id",
        ),
      });

      return handler.ok({
        deleted: true,
      });
    }),
);

numberSeriesRoutes.post(
  "/:id/activate",
  async (c) =>
    handler.execute(async () => {
      const service =
        new NumberSeriesService(
          c.env.DB,
        );

      const numberSeries =
        await service.activate({
          ...context(c),

          id: handler.pathId(
            c,
            "id",
          ),

          userId: userId(c),
        });

      return handler.ok({
        numberSeries,
      });
    }),
);

numberSeriesRoutes.post(
  "/:id/deactivate",
  async (c) =>
    handler.execute(async () => {
      const service =
        new NumberSeriesService(
          c.env.DB,
        );

      const numberSeries =
        await service.deactivate({
          ...context(c),

          id: handler.pathId(
            c,
            "id",
          ),

          userId: userId(c),
        });

      return handler.ok({
        numberSeries,
      });
    }),
);

numberSeriesRoutes.post(
  "/:id/archive",
  async (c) =>
    handler.execute(async () => {
      const service =
        new NumberSeriesService(
          c.env.DB,
        );

      const numberSeries =
        await service.archive({
          ...context(c),

          id: handler.pathId(
            c,
            "id",
          ),

          userId: userId(c),
        });

      return handler.ok({
        numberSeries,
      });
    }),
);