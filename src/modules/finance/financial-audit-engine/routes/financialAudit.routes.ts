import { Hono } from "hono";

import { BaseFinanceRoute } from "../../shared/base/BaseFinanceRoute";
import { FinancialAuditCommandCenterService } from "../command-center";
import { FinancialAuditCorrectionService, FinancialAuditService } from "../services";
import { FinancialAuditTraceService } from "../services/financialAuditTrace.service";

type FinanceBindings = {
  DB: D1Database;
};

type FinanceVariables = {
  tenantId?: string;
  userId?: string;
};

class FinancialAuditRoute extends BaseFinanceRoute {}

const handler = new FinancialAuditRoute();

export const financialAuditRoutes = new Hono<{
  Bindings: FinanceBindings;
  Variables: FinanceVariables;
}>();

function service(c: any): FinancialAuditService {
  return new FinancialAuditService(c.env.DB);
}


function traceService(c: any): FinancialAuditTraceService {
  return new FinancialAuditTraceService(c.env.DB);
}

function commandCenterService(c: any): FinancialAuditCommandCenterService {
  return new FinancialAuditCommandCenterService(c.env.DB);
}

function correctionService(c: any): FinancialAuditCorrectionService {
  return new FinancialAuditCorrectionService(c.env.DB);
}

async function context(c: any) {
  return {
    tenantId: handler.tenantCode(c),
    financeTenantId: await handler.financeTenantId(c),
    userId: handler.userId(c),
    userRole: (c.req.header("x-finance-audit-role") as any) ?? null,
  };
}


financialAuditRoutes.get("/posting-trace/:postingRequestId", async (c) =>
  handler.execute(async () => {
    const trace = await traceService(c).getReadableTrace({
      tenantId: handler.tenantCode(c),
      financeTenantId: await handler.financeTenantId(c),
      organizationId: handler.organizationId(c),
      postingRequestId:
        c.req.param("postingRequestId"),
    });

    return handler.ok({ trace });
  }),
);

financialAuditRoutes.get("/command-center", async (c) =>
  handler.execute(async () => {
    const organizationId = handler.organizationId(c);

    const report = await commandCenterService(c).getCommandCenter({
      tenantId: handler.tenantCode(c),
      financeTenantId: await handler.financeTenantId(c),
      organizationId,
      filters: {
        organizationId,
        financialYearId: c.req.query("financialYearId") ?? null,
      },
    });

    return handler.ok({ report });
  }),
);

financialAuditRoutes.post("/engagements", async (c) =>
  handler.execute(async () => {
    const body = await c.req.json();

    const engagement = await service(c).createEngagement({
      context: await context(c),
      input: {
        organizationId: body.organizationId,
        financialYearId: body.financialYearId,
        auditType: body.auditType,
        title: body.title,
        description: body.description ?? null,
        populationSource: body.populationSource,
        sourceEngine: body.sourceEngine ?? null,
        sourceType: body.sourceType ?? null,
        fromDate: body.fromDate ?? null,
        toDate: body.toDate ?? null,
        samplingConfig: body.samplingConfig,
        materialityConfig: body.materialityConfig ?? null,
        closeConfig: body.closeConfig,
      },
    });

    return handler.ok({ engagement });
  }),
);

financialAuditRoutes.get("/engagements", async (c) =>
  handler.execute(async () => {
    const organizationId = handler.organizationId(c);

    const engagements = await service(c).listEngagements({
      context: await context(c),
      filters: {
        organizationId,
        financialYearId: c.req.query("financialYearId") ?? null,
        status: (c.req.query("status") as any) ?? null,
        auditType: (c.req.query("auditType") as any) ?? null,
      },
    });

    return handler.ok({ engagements });
  }),
);

financialAuditRoutes.post("/engagements/:id/open", async (c) =>
  handler.execute(async () => {
    const body = await c.req.json();

    const engagement = await service(c).openEngagement({
      context: await context(c),
      organizationId: body.organizationId,
      engagementId: c.req.param("id"),
    });

    return handler.ok({ engagement });
  }),
);

financialAuditRoutes.post("/engagements/:id/select-samples", async (c) =>
  handler.execute(async () => {
    const body = await c.req.json();

    const result = await service(c).selectSamples({
      context: await context(c),
      input: {
        organizationId: body.organizationId,
        engagementId: c.req.param("id"),
        manualVoucherIds: body.manualVoucherIds ?? [],
      },
    });

    return handler.ok(result);
  }),
);

financialAuditRoutes.get("/engagements/:id/vouchers", async (c) =>
  handler.execute(async () => {
    const organizationId = handler.organizationId(c);

    const vouchers = await service(c).listEngagementVouchers({
      context: await context(c),
      organizationId,
      engagementId: c.req.param("id"),
      reviewStatus: (c.req.query("reviewStatus") as any) ?? null,
    });

    return handler.ok({ vouchers });
  }),
);

financialAuditRoutes.post("/vouchers/:id/in-review", async (c) =>
  handler.execute(async () => {
    const body = await c.req.json();

    const voucher = await service(c).markVoucherInReview({
      context: await context(c),
      organizationId: body.organizationId,
      engagementVoucherId: c.req.param("id"),
    });

    return handler.ok({ voucher });
  }),
);

financialAuditRoutes.post("/vouchers/:id/mark-audited", async (c) =>
  handler.execute(async () => {
    const body = await c.req.json();

    const result = await service(c).markVoucherAudited({
      context: await context(c),
      input: {
        organizationId: body.organizationId,
        engagementVoucherId: c.req.param("id"),
        reviewNotes: body.reviewNotes ?? null,
        tickMarks: body.tickMarks ?? null,
      },
    });

    return handler.ok(result);
  }),
);

financialAuditRoutes.post("/vouchers/:id/exceptions", async (c) =>
  handler.execute(async () => {
    const body = await c.req.json();

    const exception = await service(c).raiseException({
      context: await context(c),
      input: {
        organizationId: body.organizationId,
        engagementVoucherId: c.req.param("id"),
        reviewId: body.reviewId ?? null,
        severity: body.severity,
        title: body.title,
        description: body.description,
        requestedCorrection: body.requestedCorrection ?? null,
      },
    });

    return handler.ok({ exception });
  }),
);

financialAuditRoutes.post("/exceptions/:id/respond", async (c) =>
  handler.execute(async () => {
    const body = await c.req.json();

    const exception = await service(c).respondToException({
      context: await context(c),
      input: {
        organizationId: body.organizationId,
        exceptionId: c.req.param("id"),
        managementResponse: body.managementResponse,
      },
    });

    return handler.ok({ exception });
  }),
);

financialAuditRoutes.get("/engagements/:id/close-readiness", async (c) =>
  handler.execute(async () => {
    const organizationId = handler.organizationId(c);

    const readiness = await service(c).getCloseReadiness({
      context: await context(c),
      organizationId,
      engagementId: c.req.param("id"),
    });

    return handler.ok({ readiness });
  }),
);

financialAuditRoutes.post("/engagements/:id/close", async (c) =>
  handler.execute(async () => {
    const body = await c.req.json();

    const engagement = await service(c).closeEngagement({
      context: await context(c),
      input: {
        organizationId: body.organizationId,
        engagementId: c.req.param("id"),
        finalOpinion: body.finalOpinion,
        finalConclusion: body.finalConclusion,
      },
    });

    return handler.ok({ engagement });
  }),
);

financialAuditRoutes.get("/engagements/:id/events", async (c) =>
  handler.execute(async () => {
    const organizationId = handler.organizationId(c);

    const events = await service(c).listEvents({
      context: await context(c),
      organizationId,
      engagementId: c.req.param("id"),
    });

    return handler.ok({ events });
  }),
);

financialAuditRoutes.get("/erp/review-queue", async (c) =>
  handler.execute(async () => {
    const queue = await correctionService(c).listErpReviewQueue({
      context: {
        tenantId: handler.tenantCode(c),
        financeTenantId: await handler.financeTenantId(c),
        organizationId: handler.organizationId(c),
        userId: handler.userId(c),
      },
      financialYearId: c.req.query("financialYearId") ?? null,
    });

    return handler.ok({ queue });
  }),
);

financialAuditRoutes.post("/erp/exceptions/:id/submit-correction", async (c) =>
  handler.execute(async () => {
    const body = await c.req.json();

    const submission = await correctionService(c).submitCorrection({
      context: {
        tenantId: handler.tenantCode(c),
        financeTenantId: await handler.financeTenantId(c),
        organizationId: handler.organizationId(c),
        userId: handler.userId(c),
      },
      exceptionId: c.req.param("id"),
      managementResponse: body.managementResponse,
      correctedPostingRequestId: body.correctedPostingRequestId,
    });

    return handler.ok({ submission });
  }),
);

financialAuditRoutes.get("/auditor/corrections", async (c) =>
  handler.execute(async () => {
    const queue = await correctionService(c).listAuditorCorrectionQueue({
      context: {
        tenantId: handler.tenantCode(c),
        financeTenantId: await handler.financeTenantId(c),
        organizationId: handler.organizationId(c),
        userId: handler.userId(c),
      },
      financialYearId: c.req.query("financialYearId") ?? null,
    });

    return handler.ok({ queue });
  }),
);

financialAuditRoutes.post("/auditor/corrections/:id/decision", async (c) =>
  handler.execute(async () => {
    const body = await c.req.json();

    const submission = await correctionService(c).decideCorrection({
      context: {
        tenantId: handler.tenantCode(c),
        financeTenantId: await handler.financeTenantId(c),
        organizationId: handler.organizationId(c),
        userId: handler.userId(c),
      },
      submissionId: c.req.param("id"),
      decision: body.decision,
      auditorConclusion: body.auditorConclusion,
    });

    return handler.ok({ submission });
  }),
);

financialAuditRoutes.get("/engagements/:id/detail", async (c) =>
  handler.execute(async () => {
    const detail = await correctionService(c).getEngagementDetail({
      context: {
        tenantId: handler.tenantCode(c),
        financeTenantId: await handler.financeTenantId(c),
        organizationId: handler.organizationId(c),
        userId: handler.userId(c),
      },
      engagementId: c.req.param("id"),
    });

    return handler.ok({ detail });
  }),
);

