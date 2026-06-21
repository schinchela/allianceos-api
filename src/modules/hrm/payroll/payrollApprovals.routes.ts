import { Hono } from "hono";
import { PayrollApprovalsService } from "./payrollApprovals.service";
import type {
  PayrollApprovalActionInput,
  PayrollApprovalSubmitInput,
} from "./payrollApprovals.service";

type AppBindings = {
  DB: D1Database;
};

type AppVariables = {
  tenantId?: string;
  userId?: string;
};

const payrollApprovalsRoutes = new Hono<{
  Bindings: AppBindings;
  Variables: AppVariables;
}>();

function getAssociationId(c: any): string {
  const associationId =
    c.get("tenantId") ||
    c.req.header("x-tenant-id") ||
    c.req.query("tenantId");

  if (!associationId) {
    throw new Error("Association context is required.");
  }

  return associationId;
}

function getActorId(c: any): string | null {
  return c.get("userId") || c.req.header("x-user-id") || null;
}

payrollApprovalsRoutes.get("/", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const service = new PayrollApprovalsService(c.env.DB);
    const result = await service.list(associationId);

    return c.json({
      success: true,
      data: result.results || [],
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message || "Failed to load payroll approvals.",
      },
      400
    );
  }
});

payrollApprovalsRoutes.get("/:runId", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const runId = c.req.param("runId");

    const service = new PayrollApprovalsService(c.env.DB);
    const data = await service.getByRunId(associationId, runId);

    return c.json({
      success: true,
      data,
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message || "Failed to load payroll approval.",
      },
      400
    );
  }
});

payrollApprovalsRoutes.post("/submit", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const actorId = getActorId(c);
    const body = await c.req.json<PayrollApprovalSubmitInput>();

    const service = new PayrollApprovalsService(c.env.DB);
    const data = await service.submit(associationId, body, actorId);

    return c.json({
      success: true,
      data,
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message || "Failed to submit payroll approval.",
      },
      400
    );
  }
});

payrollApprovalsRoutes.post("/approve", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const actorId = getActorId(c);
    const body = await c.req.json<PayrollApprovalActionInput>();

    const service = new PayrollApprovalsService(c.env.DB);
    const data = await service.approve(associationId, body, actorId);

    return c.json({
      success: true,
      data,
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message || "Failed to approve payroll.",
      },
      400
    );
  }
});

payrollApprovalsRoutes.post("/reject", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const actorId = getActorId(c);
    const body = await c.req.json<PayrollApprovalActionInput>();

    const service = new PayrollApprovalsService(c.env.DB);
    const data = await service.reject(associationId, body, actorId);

    return c.json({
      success: true,
      data,
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message || "Failed to reject payroll.",
      },
      400
    );
  }
});

payrollApprovalsRoutes.post("/lock", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const actorId = getActorId(c);
    const body = await c.req.json<PayrollApprovalActionInput>();

    const service = new PayrollApprovalsService(c.env.DB);
    const data = await service.lock(associationId, body, actorId);

    return c.json({
      success: true,
      data,
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message || "Failed to lock payroll.",
      },
      400
    );
  }
});

payrollApprovalsRoutes.post("/unlock", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const actorId = getActorId(c);
    const body = await c.req.json<PayrollApprovalActionInput>();

    const service = new PayrollApprovalsService(c.env.DB);
    const data = await service.unlock(associationId, body, actorId);

    return c.json({
      success: true,
      data,
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message || "Failed to unlock payroll.",
      },
      400
    );
  }
});

export default payrollApprovalsRoutes;