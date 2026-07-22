import type {
  D1Database,
} from "@cloudflare/workers-types";
import { Hono } from "hono";

import {
  UnsavedTransactionPreviewService,
  TransactionLifecycleGuardService,
} from "../../../transaction-foundation";
import {
  PurchasePaymentService,
} from "../services/purchasePayment.service";

type Bindings = {
  DB: D1Database;
};

export const purchasePaymentRoutes =
  new Hono<{ Bindings: Bindings }>();

function requiredHeader(
  c: any,
  name: string,
): string {
  const value = c.req.header(name);

  if (!value) {
    throw new Error(
      `${name} header is required.`,
    );
  }

  return value;
}

function lifecycleService(
  c: any,
): TransactionLifecycleGuardService {
  return new TransactionLifecycleGuardService(
    c.env.DB,
  );
}

purchasePaymentRoutes.post("/", async (c) => {
  try {
    const body = await c.req.json();

    const result =
      await new PurchasePaymentService(
        c.env.DB,
      ).create({
        ...body,
        tenantId:
          requiredHeader(c, "x-tenant-id"),
        financeTenantId:
          body.financeTenantId ??
          requiredHeader(
            c,
            "x-finance-tenant-id",
          ),
        organizationId:
          body.organizationId ??
          requiredHeader(
            c,
            "x-organization-id",
          ),
        createdBy:
          c.req.header("x-user-id") ??
          null,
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
            : "Failed to create purchase payment.",
      },
      400,
    );
  }
});

purchasePaymentRoutes.get("/", async (c) => {
  try {
    const data =
      await new PurchasePaymentService(
        c.env.DB,
      ).list({
        tenantId:
          requiredHeader(c, "x-tenant-id"),
        financeTenantId:
          requiredHeader(
            c,
            "x-finance-tenant-id",
          ),
        organizationId:
          requiredHeader(
            c,
            "x-organization-id",
          ),
        limit:
          Number(
            c.req.query("limit") ?? 50,
          ),
      });

    return c.json({
      success: true,
      data,
    });
  } catch (error) {
    return c.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to list purchase payments.",
      },
      400,
    );
  }
});

purchasePaymentRoutes.post("/preview", async (c) => {
  try {
    const input = await c.req.json();

    const tenantId =
      c.req.header("x-tenant-id") ?? "";

    const financeTenantId =
      input.financeTenantId ??
      c.req.header(
        "x-finance-tenant-id",
      ) ??
      "";

    const organizationId =
      input.organizationId ??
      c.req.header(
        "x-organization-id",
      ) ??
      "";

    const impact =
      await new UnsavedTransactionPreviewService(
        c.env.DB,
      ).preview({
        transactionType: "PURCHASE_PAYMENT",
        tenantId,
        financeTenantId,
        organizationId,
        input,
      });

    return c.json({
      success: true,
      data: { impact },
    });
  } catch (error) {
    return c.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to preview unsaved transaction.",
      },
      400,
    );
  }
});

purchasePaymentRoutes.get("/:id", async (c) => {
  try {
    const data =
      await new PurchasePaymentService(
        c.env.DB,
      ).findById({
        tenantId:
          requiredHeader(c, "x-tenant-id"),
        financeTenantId:
          requiredHeader(
            c,
            "x-finance-tenant-id",
          ),
        organizationId:
          requiredHeader(
            c,
            "x-organization-id",
          ),
        paymentId:
          c.req.param("id"),
      });

    if (!data) {
      return c.json(
        {
          success: false,
          error:
            "Purchase payment not found.",
        },
        404,
      );
    }

    return c.json({
      success: true,
      data,
    });
  } catch (error) {
    return c.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to load purchase payment.",
      },
      400,
    );
  }
});

purchasePaymentRoutes.post(
  "/:id/preview",
  async (c) => {
    try {
      const preview =
        await new PurchasePaymentService(
          c.env.DB,
        ).preview({
          tenantId:
            requiredHeader(
              c,
              "x-tenant-id",
            ),
          financeTenantId:
            requiredHeader(
              c,
              "x-finance-tenant-id",
            ),
          organizationId:
            requiredHeader(
              c,
              "x-organization-id",
            ),
          paymentId:
            c.req.param("id"),
        });

      return c.json({
        success: true,
        data: { preview },
      });
    } catch (error) {
      return c.json(
        {
          success: false,
          error:
            error instanceof Error
              ? error.message
              : "Failed to preview purchase payment.",
        },
        400,
      );
    }
  },
);

purchasePaymentRoutes.post(
  "/:id/validate",
  async (c) => {
    try {
      const preview =
        await new PurchasePaymentService(
          c.env.DB,
        ).preview({
          tenantId:
            requiredHeader(
              c,
              "x-tenant-id",
            ),
          financeTenantId:
            requiredHeader(
              c,
              "x-finance-tenant-id",
            ),
          organizationId:
            requiredHeader(
              c,
              "x-organization-id",
            ),
          paymentId:
            c.req.param("id"),
        });

      const blockingWarnings =
        preview.warnings.filter(
          (warning) =>
            warning.severity ===
            "BLOCKING",
        );

      return c.json({
        success: true,
        data: {
          isValid:
            blockingWarnings.length ===
              0 &&
            preview.balanced,
          blockingWarnings,
          preview,
        },
      });
    } catch (error) {
      return c.json(
        {
          success: false,
          error:
            error instanceof Error
              ? error.message
              : "Failed to validate purchase payment.",
        },
        400,
      );
    }
  },
);

purchasePaymentRoutes.post(
  "/:id/post",
  async (c) => {
    try {
      const body =
        await c.req
          .json()
          .catch(() => ({}));

      const tenantId =
        requiredHeader(c, "x-tenant-id");
      const financeTenantId =
        requiredHeader(
          c,
          "x-finance-tenant-id",
        );
      const organizationId =
        requiredHeader(
          c,
          "x-organization-id",
        );
      const paymentId =
        c.req.param("id");
      const userId =
        c.req.header("x-user-id") ??
        null;

      const lifecycle =
        lifecycleService(c);

      const action =
        await lifecycle.beginAction({
          financeTenantId,
          organizationId,
          transactionType:
            "PURCHASE_PAYMENT",
          documentId: paymentId,
          actionType: "POST",
          idempotencyKey:
            typeof body.idempotencyKey ===
              "string"
              ? body.idempotencyKey
              : null,
          userId,
        });

      if (
        action.replay &&
        action.status === "COMPLETED"
      ) {
        const existing =
          await new PurchasePaymentService(
            c.env.DB,
          ).findById({
            tenantId,
            financeTenantId,
            organizationId,
            paymentId,
          });

        return c.json({
          success: true,
          data: {
            document: existing,
            lifecycle: {
              idempotencyKey:
                action.idempotencyKey,
              replay: true,
            },
          },
        });
      }

      try {
        const data =
          await new PurchasePaymentService(
            c.env.DB,
          ).post({
            tenantId,
            financeTenantId,
            organizationId,
            paymentId,
            userId,
          });

        await lifecycle.completeAction(
          action.actionId,
          data?.paymentNumber ??
            data?.postingRequestId ??
            data?.id ??
            paymentId,
          userId,
        );

        return c.json({
          success: true,
          data: {
            document: data,
            lifecycle: {
              idempotencyKey:
                action.idempotencyKey,
              replay: action.replay,
            },
          },
        });
      } catch (error) {
        await lifecycle.failAction(
          action.actionId,
          error instanceof Error
            ? error.message
            : "Purchase payment posting failed.",
          userId,
        );

        throw error;
      }
    } catch (error) {
      return c.json(
        {
          success: false,
          error:
            error instanceof Error
              ? error.message
              : "Failed to post purchase payment.",
        },
        400,
      );
    }
  },
);

purchasePaymentRoutes.post(
  "/:id/cancel",
  async (c) => {
    try {
      const body = await c.req.json();

      const tenantId =
        requiredHeader(c, "x-tenant-id");
      const financeTenantId =
        requiredHeader(
          c,
          "x-finance-tenant-id",
        );
      const organizationId =
        requiredHeader(
          c,
          "x-organization-id",
        );
      const paymentId =
        c.req.param("id");
      const userId =
        c.req.header("x-user-id") ??
        null;

      const lifecycle =
        lifecycleService(c);

      const validatedReason =
        await lifecycle.validateReasonCode(
          financeTenantId,
          organizationId,
          body.reasonCodeId,
          "PURCHASE_PAYMENT",
          "CANCELLATION",
          body.remarks,
        );

      const action =
        await lifecycle.beginAction({
          financeTenantId,
          organizationId,
          transactionType:
            "PURCHASE_PAYMENT",
          documentId: paymentId,
          actionType: "CANCEL",
          idempotencyKey:
            typeof body.idempotencyKey ===
              "string"
              ? body.idempotencyKey
              : null,
          reasonCodeId:
            validatedReason.id,
          remarks:
            typeof body.remarks ===
              "string"
              ? body.remarks
              : null,
          userId,
        });

      if (
        action.replay &&
        action.status === "COMPLETED"
      ) {
        const existing =
          await new PurchasePaymentService(
            c.env.DB,
          ).findById({
            tenantId,
            financeTenantId,
            organizationId,
            paymentId,
          });

        return c.json({
          success: true,
          data: {
            document: existing,
            reasonCode: {
              code:
                validatedReason.code,
              name:
                validatedReason.name,
            },
            lifecycle: {
              idempotencyKey:
                action.idempotencyKey,
              replay: true,
            },
          },
        });
      }

      try {
        const data =
          await new PurchasePaymentService(
            c.env.DB,
          ).cancel({
            tenantId,
            financeTenantId,
            organizationId,
            paymentId,
          });

        await lifecycle.completeAction(
          action.actionId,
          data?.paymentNumber ??
            data?.id ??
            paymentId,
          userId,
        );

        return c.json({
          success: true,
          data: {
            document: data,
            reasonCode: {
              code:
                validatedReason.code,
              name:
                validatedReason.name,
            },
            lifecycle: {
              idempotencyKey:
                action.idempotencyKey,
              replay: action.replay,
            },
          },
        });
      } catch (error) {
        await lifecycle.failAction(
          action.actionId,
          error instanceof Error
            ? error.message
            : "Purchase payment cancellation failed.",
          userId,
        );

        throw error;
      }
    } catch (error) {
      return c.json(
        {
          success: false,
          error:
            error instanceof Error
              ? error.message
              : "Failed to cancel purchase payment.",
        },
        400,
      );
    }
  },
);
