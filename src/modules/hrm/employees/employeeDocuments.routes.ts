import { Hono } from "hono";
import { EmployeeDocumentsService } from "./employeeDocuments.service";
import type {
  EmployeeDocumentInput,
  EmployeeDocumentStatus,
} from "./employeeDocuments.service";

type AppBindings = {
  DB: D1Database;
};

type AppVariables = {
  tenantId?: string;
  userId?: string;
};

const employeeDocumentsRoutes = new Hono<{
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

employeeDocumentsRoutes.get("/", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const employeeId = c.req.query("employeeId");

    const service = new EmployeeDocumentsService(c.env.DB);
    const result = employeeId
      ? await service.listByEmployee(associationId, employeeId)
      : await service.list(associationId);

    return c.json({
      success: true,
      data: result.results || [],
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message || "Failed to load employee documents.",
      },
      400
    );
  }
});

employeeDocumentsRoutes.get("/:id", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const id = c.req.param("id");

    const service = new EmployeeDocumentsService(c.env.DB);
    const data = await service.getById(associationId, id);

    if (!data) {
      return c.json(
        {
          success: false,
          error: "Employee document not found.",
        },
        404
      );
    }

    return c.json({
      success: true,
      data,
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message || "Failed to load employee document.",
      },
      400
    );
  }
});

employeeDocumentsRoutes.post("/", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const body = await c.req.json<EmployeeDocumentInput>();

    const service = new EmployeeDocumentsService(c.env.DB);
    const data = await service.create(associationId, body);

    return c.json({
      success: true,
      data,
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message || "Failed to create employee document.",
      },
      400
    );
  }
});

employeeDocumentsRoutes.put("/:id", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const id = c.req.param("id");
    const body = await c.req.json<EmployeeDocumentInput>();

    const service = new EmployeeDocumentsService(c.env.DB);
    const data = await service.update(associationId, id, body);

    return c.json({
      success: true,
      data,
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message || "Failed to update employee document.",
      },
      400
    );
  }
});

employeeDocumentsRoutes.patch("/:id/status", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const actorId = getActorId(c);
    const id = c.req.param("id");
    const body = await c.req.json<{
      status: EmployeeDocumentStatus;
      verificationNotes?: string | null;
    }>();

    const service = new EmployeeDocumentsService(c.env.DB);
    const data = await service.changeStatus(
      associationId,
      id,
      body.status,
      actorId,
      body.verificationNotes
    );

    return c.json({
      success: true,
      data,
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message || "Failed to update employee document status.",
      },
      400
    );
  }
});

employeeDocumentsRoutes.delete("/:id", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const id = c.req.param("id");

    const service = new EmployeeDocumentsService(c.env.DB);
    await service.delete(associationId, id);

    return c.json({
      success: true,
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message || "Failed to delete employee document.",
      },
      400
    );
  }
});

export default employeeDocumentsRoutes;