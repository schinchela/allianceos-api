import { Hono } from "hono";

import {
  UnsavedTransactionPreviewService,
  TransactionLifecycleGuardService,
} from "../../../transaction-foundation";
import { SalesReceiptService } from "../services";

type Bindings = {
  DB: D1Database;
};

export const salesReceiptRoutes = new Hono<{ Bindings: Bindings }>();

function getRequiredHeader(
  c: { req: { header(name: string): string | undefined } },
  name: string
): string {
  const value = c.req.header(name);

  if (!value) {
    throw new Error(`${name} header is required.`);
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


salesReceiptRoutes.post("/", async (c) => {
  try {
    const body = await c.req.json();
    const service = new SalesReceiptService(c.env.DB);

    const receipt = await service.create({
      tenantId: getRequiredHeader(c, "x-tenant-id"),
      financeTenantId: body.financeTenantId,
      organizationId: body.organizationId,
      financialYearId: body.financialYearId,
      receiptDate: body.receiptDate,
      customerId: body.customerId,
      bankAccountId: body.bankAccountId,
      paymentMode: body.paymentMode,
      referenceNumber: body.referenceNumber ?? null,
      narration: body.narration ?? null,
      createdBy: c.req.header("x-user-id") ?? null,
      lines: body.lines ?? [],
    });

    return c.json({
      success: true,
      data: receipt,
    });
  } catch (error) {
    return c.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to create sales receipt.",
      },
      400
    );
  }
});

salesReceiptRoutes.get("/", async (c) => {
  try {
    const service = new SalesReceiptService(c.env.DB);

    const receipts = await service.list({
      tenantId: getRequiredHeader(c, "x-tenant-id"),
      financeTenantId: getRequiredHeader(c, "x-finance-tenant-id"),
      organizationId: getRequiredHeader(c, "x-organization-id"),
      limit: Number(c.req.query("limit") ?? 50),
    });

    return c.json({
      success: true,
      data: receipts,
    });
  } catch (error) {
    return c.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to list sales receipts.",
      },
      400
    );
  }
});

salesReceiptRoutes.post("/preview", async (c) => {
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
        transactionType: "SALES_RECEIPT",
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

salesReceiptRoutes.get("/:id", async (c) => {
  try {
    const service = new SalesReceiptService(c.env.DB);

    const receipt = await service.findById({
      tenantId: getRequiredHeader(c, "x-tenant-id"),
      financeTenantId: getRequiredHeader(c, "x-finance-tenant-id"),
      organizationId: getRequiredHeader(c, "x-organization-id"),
      salesReceiptId: c.req.param("id"),
    });

    if (!receipt) {
      return c.json(
        {
          success: false,
          error: "Sales receipt not found.",
        },
        404
      );
    }

    return c.json({
      success: true,
      data: receipt,
    });
  } catch (error) {
    return c.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to load sales receipt.",
      },
      400
    );
  }
});


salesReceiptRoutes.post("/:id/validate", async (c) => {
  try {
    const service =
      new SalesReceiptService(c.env.DB);

    const preview = await service.preview({
      tenantId:
        getRequiredHeader(c, "x-tenant-id"),
      financeTenantId:
        getRequiredHeader(
          c,
          "x-finance-tenant-id",
        ),
      organizationId:
        getRequiredHeader(
          c,
          "x-organization-id",
        ),
      salesReceiptId:
        c.req.param("id"),
    });

    const blockingWarnings =
      preview.warnings.filter(
        (warning) =>
          warning.severity === "BLOCKING",
      );

    return c.json({
      success: true,
      data: {
        isValid:
          blockingWarnings.length === 0 &&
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
            : "Failed to validate sales receipt.",
      },
      400,
    );
  }
});

salesReceiptRoutes.post("/:id/transition", async (c) => {
  try {
    const body = await c.req.json();

    const tenantId =
      getRequiredHeader(c, "x-tenant-id");
    const financeTenantId =
      getRequiredHeader(
        c,
        "x-finance-tenant-id",
      );
    const organizationId =
      getRequiredHeader(
        c,
        "x-organization-id",
      );
    const salesReceiptId =
      c.req.param("id");
    const userId =
      c.req.header("x-user-id") ?? null;

    if (
      body.action !== "POST" &&
      body.action !== "CANCEL"
    ) {
      throw new Error(
        "Action must be POST or CANCEL.",
      );
    }

    const lifecycle =
      lifecycleService(c);

    const validatedReason =
      body.action === "CANCEL"
        ? await lifecycle.validateReasonCode(
            financeTenantId,
            organizationId,
            body.reasonCodeId,
            "SALES_RECEIPT",
            "CANCELLATION",
            body.remarks ??
              body.cancellationReason,
          )
        : null;

    const action =
      await lifecycle.beginAction({
        financeTenantId,
        organizationId,
        transactionType:
          "SALES_RECEIPT",
        documentId: salesReceiptId,
        actionType:
          body.action === "POST"
            ? "POST"
            : "CANCEL",
        idempotencyKey:
          typeof body.idempotencyKey ===
            "string"
            ? body.idempotencyKey
            : null,
        reasonCodeId:
          validatedReason?.id ?? null,
        remarks:
          typeof body.remarks === "string"
            ? body.remarks
            : null,
        userId,
      });

    if (
      action.replay &&
      action.status === "COMPLETED"
    ) {
      const existing =
        await new SalesReceiptService(
          c.env.DB,
        ).findById({
          tenantId,
          financeTenantId,
          organizationId,
          salesReceiptId,
        });

      return c.json({
        success: true,
        data: {
          document: existing,
          reasonCode:
            validatedReason
              ? {
                  code:
                    validatedReason.code,
                  name:
                    validatedReason.name,
                }
              : null,
          lifecycle: {
            idempotencyKey:
              action.idempotencyKey,
            replay: true,
          },
        },
      });
    }

    try {
      const service =
        new SalesReceiptService(c.env.DB);

      const receipt =
        await service.transition({
          tenantId,
          financeTenantId,
          organizationId,
          salesReceiptId,
          action: body.action,
          updatedBy: userId,
          cancellationReason:
            validatedReason
              ?.displayReason ?? null,
        });

      await lifecycle.completeAction(
        action.actionId,
        receipt.receiptNumber ??
          receipt.postingRequestId ??
          receipt.id,
        userId,
      );

      return c.json({
        success: true,
        data: {
          document: receipt,
          reasonCode:
            validatedReason
              ? {
                  code:
                    validatedReason.code,
                  name:
                    validatedReason.name,
                }
              : null,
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
          : "Sales receipt transition failed.",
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
            : "Failed to transition sales receipt.",
      },
      400,
    );
  }
});

salesReceiptRoutes.post("/:id/preview", async (c) => {
  try {
    const service = new SalesReceiptService(c.env.DB);
    const preview = await service.preview({
      tenantId: c.req.header("x-tenant-id") ?? "",
      financeTenantId: c.req.header("x-finance-tenant-id") ?? "",
      organizationId: c.req.header("x-organization-id") ?? "",
      salesReceiptId: c.req.param("id"),
    });
    return c.json({ success:true, data:{ preview } });
  } catch (error) {
    return c.json({ success:false, error:error instanceof Error?error.message:"Failed to preview sales receipt." },400);
  }
});
