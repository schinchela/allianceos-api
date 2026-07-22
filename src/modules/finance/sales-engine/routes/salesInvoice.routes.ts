import { Hono } from "hono";

import {
  UnsavedTransactionPreviewService,
  TransactionLifecycleGuardService,
} from "../../transaction-foundation";
import {
  SalesInvoiceDocumentService,
  SalesInvoicePdfService,
  SalesInvoiceService,
} from "../services";

type Bindings = {
  DB: D1Database;
};

export const salesInvoiceRoutes = new Hono<{ Bindings: Bindings }>();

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


salesInvoiceRoutes.on("POST", ["", "/"], async (c) => {
  try {
    const body = await c.req.json();
    const service = new SalesInvoiceService(c.env.DB);

    const invoice = await service.create({
      tenantId: getRequiredHeader(c, "x-tenant-id"),
      financeTenantId:
        body.financeTenantId ??
        getRequiredHeader(c, "x-finance-tenant-id"),
      organizationId:
        body.organizationId ??
        getRequiredHeader(c, "x-organization-id"),
      financialYearId: body.financialYearId,
      invoiceDate: body.invoiceDate,
      customerId: body.customerId,
      billingMode: body.billingMode,
      purchaseOrderId: body.purchaseOrderId,
      referenceNumber: body.referenceNumber,
      narration: body.narration,
      jurisdictionCode:
        body.jurisdictionCode,
      taxRegimeCode:
        body.taxRegimeCode,
      taxSupplyType:
        body.taxSupplyType,
      createdBy: c.req.header("x-user-id") ?? null,
      lines: (body.lines ?? []).map((line: Record<string, unknown>) => ({
        ...line,
        revenueAccountId: line.revenueAccountId,
        taxAccountId: line.taxAccountId ?? null,
        outputCgstAccountId: line.outputCgstAccountId ?? null,
        outputSgstAccountId: line.outputSgstAccountId ?? null,
        outputIgstAccountId: line.outputIgstAccountId ?? null,
        outputUtgstAccountId: line.outputUtgstAccountId ?? null,
        outputCessAccountId: line.outputCessAccountId ?? null,
        classificationSystem:
          line.classificationSystem,
        taxFacts:
          line.taxFacts,
      })),
    });

    return c.json({
      success: true,
      data: invoice,
    });
  } catch (error) {
    return c.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to create sales invoice.",
      },
      400
    );
  }
});

salesInvoiceRoutes.put("/:id", async (c) => {
  try {
    const body = await c.req.json();
    const service = new SalesInvoiceService(c.env.DB);
    const invoice = await service.updateDraft({
      tenantId: getRequiredHeader(c, "x-tenant-id"),
      financeTenantId: body.financeTenantId ?? getRequiredHeader(c, "x-finance-tenant-id"),
      organizationId: body.organizationId ?? getRequiredHeader(c, "x-organization-id"),
      financialYearId: body.financialYearId,
      salesInvoiceId: c.req.param("id"),
      invoiceDate: body.invoiceDate,
      customerId: body.customerId,
      billingMode: body.billingMode,
      purchaseOrderId: body.purchaseOrderId,
      referenceNumber: body.referenceNumber,
      narration: body.narration,
      jurisdictionCode: body.jurisdictionCode,
      taxRegimeCode: body.taxRegimeCode,
      taxSupplyType: body.taxSupplyType,
      expectedVersion: typeof body.expectedVersion === "number" ? body.expectedVersion : undefined,
      updatedBy: c.req.header("x-user-id") ?? null,
      lines: (body.lines ?? []).map((line: Record<string, unknown>) => ({
        ...line,
        revenueAccountId: line.revenueAccountId,
        taxAccountId: line.taxAccountId ?? null,
        outputCgstAccountId: line.outputCgstAccountId ?? null,
        outputSgstAccountId: line.outputSgstAccountId ?? null,
        outputIgstAccountId: line.outputIgstAccountId ?? null,
        outputUtgstAccountId: line.outputUtgstAccountId ?? null,
        outputCessAccountId: line.outputCessAccountId ?? null,
        classificationSystem: line.classificationSystem,
        taxFacts: line.taxFacts,
      })),
    });
    return c.json({ success: true, data: invoice });
  } catch (error) {
    return c.json({ success: false, error: error instanceof Error ? error.message : "Failed to update sales invoice." }, 400);
  }
});

salesInvoiceRoutes.post("/tax-preview", async (c) => {
  try {
    const body =
      await c.req.json();
    const service =
      new SalesInvoiceService(
        c.env.DB,
      );

    const preview =
      await service.previewCreateTax({
        tenantId:
          getRequiredHeader(
            c,
            "x-tenant-id",
          ),
        financeTenantId:
          body.financeTenantId ??
          getRequiredHeader(
            c,
            "x-finance-tenant-id",
          ),
        organizationId:
          body.organizationId ??
          getRequiredHeader(
            c,
            "x-organization-id",
          ),
        financialYearId:
          body.financialYearId,
        invoiceDate:
          body.invoiceDate,
        customerId:
          body.customerId,
        billingMode:
          body.billingMode,
        purchaseOrderId:
          body.purchaseOrderId,
        referenceNumber:
          body.referenceNumber,
        narration:
          body.narration,
        jurisdictionCode:
          body.jurisdictionCode,
        taxRegimeCode:
          body.taxRegimeCode,
        taxSupplyType:
          body.taxSupplyType,
        createdBy:
          c.req.header(
            "x-user-id",
          ) ?? null,
        lines:
          (body.lines ?? []).map(
            (
              line:
                Record<
                  string,
                  unknown
                >,
            ) => ({
              ...line,
              revenueAccountId:
                line.revenueAccountId,
              taxAccountId:
                line.taxAccountId ??
                null,
              outputCgstAccountId:
                line.outputCgstAccountId ?? null,
              outputSgstAccountId:
                line.outputSgstAccountId ?? null,
              outputIgstAccountId:
                line.outputIgstAccountId ?? null,
              outputUtgstAccountId:
                line.outputUtgstAccountId ?? null,
              outputCessAccountId:
                line.outputCessAccountId ?? null,
              classificationSystem:
                line
                  .classificationSystem,
              taxFacts:
                line.taxFacts,
            }),
          ),
      });

    return c.json({
      success: true,
      data: {
        lines:
          preview.input.lines,
        snapshot:
          preview.snapshot,
      },
    });
  } catch (error) {
    return c.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to determine sales invoice tax.",
      },
      400,
    );
  }
});

salesInvoiceRoutes.post("/:id/preview", async (c) => {
  try {
    const service = new SalesInvoiceService(c.env.DB);
    const preview = await service.preview({
      tenantId: getRequiredHeader(c, "x-tenant-id"),
      financeTenantId: getRequiredHeader(c, "x-finance-tenant-id"),
      organizationId: getRequiredHeader(c, "x-organization-id"),
      salesInvoiceId: c.req.param("id"),
    });
    return c.json({ success: true, data: { preview } });
  } catch (error) {
    return c.json({ success:false, error:error instanceof Error?error.message:"Failed to preview sales invoice." },400);
  }
});

salesInvoiceRoutes.post("/:id/validate", async (c) => {
  try {
    const service =
      new SalesInvoiceService(c.env.DB);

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
      salesInvoiceId:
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
            : "Failed to validate sales invoice.",
      },
      400,
    );
  }
});

salesInvoiceRoutes.post("/:id/transition", async (c) => {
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
    const salesInvoiceId =
      c.req.param("id");
    const userId =
      c.req.header("x-user-id") ?? null;

    if (
      body.action !== "POST" &&
      body.action !== "CANCEL" &&
      body.action !== "REVERSE"
    ) {
      throw new Error(
        "Action must be POST, CANCEL or REVERSE.",
      );
    }

    const lifecycle =
      lifecycleService(c);

    const validatedReason =
      body.action === "CANCEL" || body.action === "REVERSE"
        ? await lifecycle.validateReasonCode(
            financeTenantId,
            organizationId,
            body.reasonCodeId,
            "SALES_INVOICE",
            body.action === "REVERSE" ? "REVERSAL" : "CANCELLATION",
            body.remarks ??
              body.cancellationReason,
          )
        : null;

    const action =
      await lifecycle.beginAction({
        financeTenantId,
        organizationId,
        transactionType:
          "SALES_INVOICE",
        documentId: salesInvoiceId,
        actionType:
          body.action === "POST"
            ? "POST"
            : body.action === "REVERSE"
              ? "REVERSE"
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
        await new SalesInvoiceService(
          c.env.DB,
        ).findById({
          tenantId,
          financeTenantId,
          organizationId,
          salesInvoiceId,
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
        new SalesInvoiceService(c.env.DB);

      const result =
        await service.transition({
          tenantId,
          financeTenantId,
          organizationId,
          salesInvoiceId,
          action: body.action,
          updatedBy: userId,
          cancellationReason:
            validatedReason
              ?.displayReason ?? null,
        });

      const document =
        result.document;

      await lifecycle.completeAction(
        action.actionId,
        document.invoiceNumber ??
          document.postingRequestId ??
          document.id,
        userId,
      );

      return c.json({
        success: true,
        data: {
          ...result,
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
          : "Sales invoice transition failed.",
        userId,
      );

      throw error;
    }
  } catch (error) {
    console.error(
      "SALES_INVOICE_TRANSITION_ERROR",
      error,
    );

    return c.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to transition sales invoice.",
      },
      400,
    );
  }
});
const listSalesInvoicesHandler = async (c: any) => {
  try {
    const service =
      new SalesInvoiceService(c.env.DB);

    const invoices =
      await service.list({
        tenantId:
          getRequiredHeader(
            c,
            "x-tenant-id",
          ),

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

        limit:
          Number(
            c.req.query("limit") ??
            50,
          ),
      });

    return c.json({
      success: true,
      data: invoices,
    });
  } catch (error) {
    return c.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to list sales invoices.",
      },
      400,
    );
  }
};

salesInvoiceRoutes.get(
  "",
  listSalesInvoicesHandler,
);

salesInvoiceRoutes.get(
  "/",
  listSalesInvoicesHandler,
);

salesInvoiceRoutes.post("/preview", async (c) => {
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
        transactionType: "SALES_INVOICE",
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

salesInvoiceRoutes.get("/:id/document", async (c) => {
  try {
    const document =
      await new SalesInvoiceDocumentService(
        c.env.DB,
      ).build({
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
        salesInvoiceId:
          c.req.param("id"),
      });

    return c.json({
      success: true,
      data: { document },
    });
  } catch (error) {
    return c.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to build sales invoice document.",
      },
      400,
    );
  }
});

salesInvoiceRoutes.get("/:id/pdf", async (c) => {
  try {
    const document =
      await new SalesInvoiceDocumentService(
        c.env.DB,
      ).build({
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
        salesInvoiceId:
          c.req.param("id"),
      });

    const pdf =
      new SalesInvoicePdfService()
        .render(document);

    const filename =
      `${document.invoiceNumber
        .replace(/[^A-Za-z0-9_-]+/g, "-")}.pdf`;

    return new Response(
      pdf,
      {
        status: 200,
        headers: {
          "Content-Type":
            "application/pdf",

          "Content-Disposition":
            `inline; filename="${filename}"`,

          "Cache-Control":
            document.status === "POSTED"
              ? "private, max-age=3600"
              : "no-store",

          "X-Content-Type-Options":
            "nosniff",
        },
      },
    );
  } catch (error) {
    return c.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to render sales invoice PDF.",
      },
      400,
    );
  }
});

salesInvoiceRoutes.get("/:id", async (c) => {
  try {
    const service = new SalesInvoiceService(c.env.DB);

    const invoice = await service.findById({
      tenantId: getRequiredHeader(c, "x-tenant-id"),
      financeTenantId: getRequiredHeader(c, "x-finance-tenant-id"),
      organizationId: getRequiredHeader(c, "x-organization-id"),
      salesInvoiceId: c.req.param("id"),
    });

    if (!invoice) {
      return c.json(
        {
          success: false,
          error: "Sales invoice not found.",
        },
        404
      );
    }

    return c.json({
      success: true,
      data: invoice,
    });
  } catch (error) {
    return c.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to load sales invoice.",
      },
      400
    );
  }
});