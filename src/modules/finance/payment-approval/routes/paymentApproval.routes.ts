import { Hono } from "hono";
import type {
  FinancePaymentType,
  UpdateFinancePaymentApprovalConfigInput,
} from "../entities/paymentApproval.types";
import { FinancePaymentApprovalService } from "../services/paymentApproval.service";

type Bindings = {
  DB: D1Database;
};

export const financePaymentApprovalRoutes =
  new Hono<{ Bindings: Bindings }>();

function requiredHeader(c: any, name: string): string {
  const value = c.req.header(name);

  if (!value) {
    throw new Error(`${name} header is required.`);
  }

  return value;
}

function scope(c: any) {
  return {
    tenantId: requiredHeader(c, "x-tenant-id"),
    financeTenantId: requiredHeader(
      c,
      "x-finance-tenant-id",
    ),
    organizationId:
      c.req.query("organizationId") ||
      c.req.header("x-organization-id") ||
      "",
  };
}

financePaymentApprovalRoutes.get(
  "/config",
  async (c) => {
    try {
      const currentScope = scope(c);
      const config =
        await new FinancePaymentApprovalService(
          c.env.DB,
        ).getConfig(currentScope);

      return c.json({
        success: true,
        data: { config },
      });
    } catch (error) {
      return c.json(
        {
          success: false,
          error:
            error instanceof Error
              ? error.message
              : "Failed to load payment approval configuration.",
        },
        400,
      );
    }
  },
);

financePaymentApprovalRoutes.put(
  "/config",
  async (c) => {
    try {
      const body =
        (await c.req.json()) as
          UpdateFinancePaymentApprovalConfigInput;
      const currentScope = scope(c);

      const config =
        await new FinancePaymentApprovalService(
          c.env.DB,
        ).saveConfig({
          ...currentScope,
          organizationId:
            body.organizationId ||
            currentScope.organizationId,
          userId:
            c.req.header("x-user-id") || null,
          input: body,
        });

      return c.json({
        success: true,
        data: { config },
      });
    } catch (error) {
      return c.json(
        {
          success: false,
          error:
            error instanceof Error
              ? error.message
              : "Failed to save payment approval configuration.",
        },
        400,
      );
    }
  },
);

financePaymentApprovalRoutes.get(
  "/:paymentType/:paymentId",
  async (c) => {
    try {
      const currentScope = scope(c);
      const paymentType =
        c.req.param(
          "paymentType",
        ) as FinancePaymentType;

      const decision =
        await new FinancePaymentApprovalService(
          c.env.DB,
        ).getDecision({
          ...currentScope,
          paymentType,
          paymentId: c.req.param("paymentId"),
          amount: Number(c.req.query("amount") || 0),
          currencyCode:
            c.req.query("currencyCode") || "INR",
        });

      return c.json({
        success: true,
        data: { decision },
      });
    } catch (error) {
      return c.json(
        {
          success: false,
          error:
            error instanceof Error
              ? error.message
              : "Failed to load payment approval status.",
        },
        400,
      );
    }
  },
);
