/**
 * AllianceOS Finance
 * Direct Tax Mapping Engine
 *
 * File:
 * mapping.routes.ts
 *
 * Package:
 * DTX-045G
 */

import { Hono } from "hono";

import {
  D1DirectTaxMappingRepository,
  DirectTaxMappingService,
} from "..";

type Bindings = {
  DB: D1Database;
};

function getTenantId(c: {
  req: {
    header(name: string): string | undefined;
  };
}): string {
  return (
    c.req.header("x-tenant-id") ??
    c.req.header("x-tenant") ??
    "ASSOC_ROWEPAL"
  );
}

function createService(db: D1Database): DirectTaxMappingService {
  return new DirectTaxMappingService(
    new D1DirectTaxMappingRepository(db),
  );
}

export const directTaxMappingRoutes =
  new Hono<{ Bindings: Bindings }>();

directTaxMappingRoutes.post(
  "/mappings",
  async (c) => {
    const body =
      await c.req.json<Record<string, unknown>>();

    const service =
      createService(c.env.DB);

    const now =
      new Date().toISOString();

    const mapping =
      await service.create({
        tenantId:
          String(body.tenantId ?? getTenantId(c)),
        financeTenantId:
          String(body.financeTenantId),
        organizationId:
          String(body.organizationId),

        mappingName:
          String(body.mappingName),
        mappingCode:
          body.mappingCode as string | undefined,

        mappingType:
          body.mappingType as any,

        priority:
          Number(body.priority ?? 100),

        enabled:
          body.enabled === undefined
            ? true
            : Boolean(body.enabled),

        ledgerId:
          body.ledgerId as string | undefined,
        ledgerName:
          body.ledgerName as string | undefined,

        ledgerGroupId:
          body.ledgerGroupId as string | undefined,
        ledgerGroupName:
          body.ledgerGroupName as string | undefined,

        vendorId:
          body.vendorId as string | undefined,
        vendorName:
          body.vendorName as string | undefined,

        customerId:
          body.customerId as string | undefined,
        customerName:
          body.customerName as string | undefined,

        partyId:
          body.partyId as string | undefined,
        partyName:
          body.partyName as string | undefined,

        expenseHead:
          body.expenseHead as string | undefined,

        inventoryGroupId:
          body.inventoryGroupId as string | undefined,
        inventoryGroupName:
          body.inventoryGroupName as string | undefined,

        gstTaxability:
          body.gstTaxability as string | undefined,
        gstHsn:
          body.gstHsn as string | undefined,
        gstSac:
          body.gstSac as string | undefined,

        panStatus:
          body.panStatus as string | undefined,
        panCategory:
          body.panCategory as string | undefined,

        residency:
          body.residency as string | undefined,

        transactionType:
          body.transactionType as string | undefined,
        voucherType:
          body.voucherType as string | undefined,

        narrationContains:
          body.narrationContains as string | undefined,

        amountMin:
          body.amountMin === undefined
            ? undefined
            : Number(body.amountMin),

        amountMax:
          body.amountMax === undefined
            ? undefined
            : Number(body.amountMax),

        taxDirection:
          body.taxDirection as any,

        withholdingCode:
          String(body.withholdingCode),

        paymentNatureCode:
          String(body.paymentNatureCode),

        category:
          body.category as string | undefined,

        confidence:
          Number(body.confidence ?? 1),

        effectiveFrom:
          body.effectiveFrom as string | undefined,
        effectiveTo:
          body.effectiveTo as string | undefined,

        notes:
          body.notes as string | undefined,

        metadata:
          body.metadata as
            | Record<string, unknown>
            | undefined,

        createdBy:
          body.createdBy as string | undefined,
        updatedBy:
          body.updatedBy as string | undefined,
      });

    return c.json({
      success: true,
      data: mapping,
      metadata: {
        createdAt: now,
      },
    });
  },
);

directTaxMappingRoutes.get(
  "/mappings",
  async (c) => {
    const service =
      createService(c.env.DB);

    const results =
      await service.search({
        tenantId:
          getTenantId(c),
        financeTenantId:
          String(c.req.query("financeTenantId") ?? ""),
        organizationId:
          c.req.query("organizationId") ?? undefined,
        mappingType:
          c.req.query("mappingType") ?? undefined,
        enabled:
          c.req.query("enabled") === undefined
            ? undefined
            : c.req.query("enabled") === "true",
        paymentNatureCode:
          c.req.query("paymentNatureCode") ?? undefined,
        withholdingCode:
          c.req.query("withholdingCode") ?? undefined,
      });

    return c.json({
      success: true,
      data: results,
    });
  },
);

directTaxMappingRoutes.post(
  "/mappings/evaluate",
  async (c) => {
    const body =
      await c.req.json<Record<string, unknown>>();

    const service =
      createService(c.env.DB);

    const result =
      await service.evaluate({
        tenantId:
          String(body.tenantId ?? getTenantId(c)),
        financeTenantId:
          String(body.financeTenantId),
        organizationId:
          String(body.organizationId),

        transactionDate:
          body.transactionDate as string | undefined,
        transactionType:
          body.transactionType as string | undefined,
        voucherType:
          body.voucherType as string | undefined,
        taxDirection:
          body.taxDirection as
            | "WITHHOLDING"
            | "COLLECTION"
            | undefined,

        ledgerId:
          body.ledgerId as string | undefined,
        ledgerName:
          body.ledgerName as string | undefined,

        ledgerGroupId:
          body.ledgerGroupId as string | undefined,
        ledgerGroupName:
          body.ledgerGroupName as string | undefined,

        vendorId:
          body.vendorId as string | undefined,
        vendorName:
          body.vendorName as string | undefined,

        customerId:
          body.customerId as string | undefined,
        customerName:
          body.customerName as string | undefined,

        partyId:
          body.partyId as string | undefined,
        partyName:
          body.partyName as string | undefined,

        expenseHead:
          body.expenseHead as string | undefined,

        inventoryGroupId:
          body.inventoryGroupId as string | undefined,
        inventoryGroupName:
          body.inventoryGroupName as string | undefined,

        gstTaxability:
          body.gstTaxability as string | undefined,
        gstHsn:
          body.gstHsn as string | undefined,
        gstSac:
          body.gstSac as string | undefined,

        pan:
          body.pan as string | undefined,
        panStatus:
          body.panStatus as string | undefined,
        panCategory:
          body.panCategory as string | undefined,

        residency:
          body.residency as string | undefined,

        narration:
          body.narration as string | undefined,

        amount:
          body.amount === undefined
            ? undefined
            : Number(body.amount),

        metadata:
          body.metadata as
            | Record<string, unknown>
            | undefined,
      });

    return c.json({
      success: true,
      data: result,
    });
  },
);