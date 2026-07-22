import { Hono } from "hono";
import { PurchaseRequestService } from "../services";
import type {
  PurchaseRequestStatus,
  PurchaseRequestTransition,
} from "../entities";

type Bindings = {
  DB: D1Database;
};

export const purchaseRequestRoutes =
  new Hono<{
    Bindings: Bindings;
  }>();

function getRequiredHeader(
  c: {
    req: {
      header(
        name: string
      ): string | undefined;
    };
  },
  name: string
): string {
  const value = c.req.header(name);

  if (!value) {
    throw new Error(
      `${name} header is required.`
    );
  }

  return value;
}

function context(c: {
  req: {
    header(
      name: string
    ): string | undefined;
  };
}) {
  return {
    tenantId:
      getRequiredHeader(
        c,
        "x-tenant-id"
      ),
    financeTenantId:
      getRequiredHeader(
        c,
        "x-finance-tenant-id"
      ),
    organizationId:
      getRequiredHeader(
        c,
        "x-organization-id"
      ),
    userId:
      c.req.header("x-user-id") ??
      null,
  };
}

purchaseRequestRoutes.post(
  "/",
  async (c) => {
    try {
      const body =
        await c.req.json();

      const ctx = context(c);
      const service =
        new PurchaseRequestService(
          c.env.DB
        );

      const result =
        await service.create({
          tenantId: ctx.tenantId,
          financeTenantId:
            ctx.financeTenantId,
          organizationId:
            ctx.organizationId,
          financialYearId:
            body.financialYearId,
          requestDate:
            body.requestDate,
          requiredByDate:
            body.requiredByDate ??
            null,
          requesterId:
            body.requesterId ??
            ctx.userId,
          departmentId:
            body.departmentId ??
            null,
          priority:
            body.priority ??
            "NORMAL",
          purpose:
            body.purpose ?? null,
          preferredVendorId:
            body.preferredVendorId ??
            null,
          createdBy:
            ctx.userId,
          lines:
            body.lines ?? [],
        });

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
              : "Failed to create Purchase Request.",
        },
        400
      );
    }
  }
);

purchaseRequestRoutes.get(
  "/",
  async (c) => {
    try {
      const ctx = context(c);
      const service =
        new PurchaseRequestService(
          c.env.DB
        );

      const rows =
        await service.list({
          tenantId: ctx.tenantId,
          financeTenantId:
            ctx.financeTenantId,
          organizationId:
            ctx.organizationId,
          status:
            (
              c.req.query("status") ||
              undefined
            ) as
              | PurchaseRequestStatus
              | undefined,
          limit: Number(
            c.req.query("limit") ??
              100
          ),
        });

      return c.json({
        success: true,
        data: rows,
      });
    } catch (error) {
      return c.json(
        {
          success: false,
          error:
            error instanceof Error
              ? error.message
              : "Failed to list Purchase Requests.",
        },
        400
      );
    }
  }
);

purchaseRequestRoutes.get(
  "/:id",
  async (c) => {
    try {
      const ctx = context(c);
      const service =
        new PurchaseRequestService(
          c.env.DB
        );

      const row =
        await service.findById({
          tenantId: ctx.tenantId,
          financeTenantId:
            ctx.financeTenantId,
          organizationId:
            ctx.organizationId,
          purchaseRequestId:
            c.req.param("id"),
        });

      if (!row) {
        return c.json(
          {
            success: false,
            error:
              "Purchase Request not found.",
          },
          404
        );
      }

      return c.json({
        success: true,
        data: row,
      });
    } catch (error) {
      return c.json(
        {
          success: false,
          error:
            error instanceof Error
              ? error.message
              : "Failed to load Purchase Request.",
        },
        400
      );
    }
  }
);

purchaseRequestRoutes.put(
  "/:id",
  async (c) => {
    try {
      const body =
        await c.req.json();

      const ctx = context(c);
      const service =
        new PurchaseRequestService(
          c.env.DB
        );

      const row =
        await service.updateDraft({
          tenantId: ctx.tenantId,
          financeTenantId:
            ctx.financeTenantId,
          organizationId:
            ctx.organizationId,
          purchaseRequestId:
            c.req.param("id"),
          requestDate:
            body.requestDate,
          requiredByDate:
            body.requiredByDate ??
            null,
          requesterId:
            body.requesterId ??
            ctx.userId,
          departmentId:
            body.departmentId ??
            null,
          priority:
            body.priority ??
            "NORMAL",
          purpose:
            body.purpose ?? null,
          preferredVendorId:
            body.preferredVendorId ??
            null,
          updatedBy:
            ctx.userId,
          lines:
            body.lines ?? [],
        });

      return c.json({
        success: true,
        data: row,
      });
    } catch (error) {
      return c.json(
        {
          success: false,
          error:
            error instanceof Error
              ? error.message
              : "Failed to update Purchase Request.",
        },
        400
      );
    }
  }
);

purchaseRequestRoutes.post(
  "/:id/transition",
  async (c) => {
    try {
      const body =
        await c.req.json();

      const ctx = context(c);
      const service =
        new PurchaseRequestService(
          c.env.DB
        );

      const row =
        await service.transition({
          tenantId: ctx.tenantId,
          financeTenantId:
            ctx.financeTenantId,
          organizationId:
            ctx.organizationId,
          purchaseRequestId:
            c.req.param("id"),
          action:
            body.action as
              PurchaseRequestTransition,
          remarks:
            body.remarks ?? null,
          actedBy:
            ctx.userId,
        });

      return c.json({
        success: true,
        data: row,
      });
    } catch (error) {
      return c.json(
        {
          success: false,
          error:
            error instanceof Error
              ? error.message
              : "Failed to transition Purchase Request.",
        },
        400
      );
    }
  }
);

purchaseRequestRoutes.post(
  "/:id/convert-to-order",
  async (c) => {
    try {
      const body =
        await c.req.json();

      const ctx = context(c);
      const service =
        new PurchaseRequestService(
          c.env.DB
        );

      const result =
        await service.convertToPurchaseOrder({
          tenantId: ctx.tenantId,
          financeTenantId:
            ctx.financeTenantId,
          organizationId:
            ctx.organizationId,
          purchaseRequestId:
            c.req.param("id"),
          vendorId:
            body.vendorId ?? null,
          purchaseOrderDate:
            body.purchaseOrderDate,
          convertedBy:
            ctx.userId,
        });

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
              : "Failed to convert Purchase Request.",
        },
        400
      );
    }
  }
);
