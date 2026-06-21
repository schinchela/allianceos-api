import { Hono } from "hono";
import { EmployeeSalaryAssignmentsService } from "./employeeSalaryAssignments.service";
import type { EmployeeSalaryAssignmentInput } from "./employeeSalaryAssignments.service";

type AppBindings = {
  DB: D1Database;
};

const employeeSalaryAssignmentsRoutes = new Hono<{ Bindings: AppBindings }>();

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

employeeSalaryAssignmentsRoutes.get("/", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const service = new EmployeeSalaryAssignmentsService(c.env.DB);
    const result = await service.list(associationId);

    return c.json({
      success: true,
      data: result.results || [],
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message || "Failed to load employee salary assignments.",
      },
      400
    );
  }
});

employeeSalaryAssignmentsRoutes.get("/:id", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const id = c.req.param("id");

    const service = new EmployeeSalaryAssignmentsService(c.env.DB);
    const data = await service.getById(associationId, id);

    if (!data) {
      return c.json(
        {
          success: false,
          error: "Employee salary assignment not found.",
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
        error: error.message || "Failed to load employee salary assignment.",
      },
      400
    );
  }
});

employeeSalaryAssignmentsRoutes.post("/", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const body = await c.req.json<EmployeeSalaryAssignmentInput>();

    const service = new EmployeeSalaryAssignmentsService(c.env.DB);
    const data = await service.create(associationId, body);

    return c.json({
      success: true,
      data,
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message || "Failed to create employee salary assignment.",
      },
      400
    );
  }
});

employeeSalaryAssignmentsRoutes.put("/:id", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const id = c.req.param("id");
    const body = await c.req.json<EmployeeSalaryAssignmentInput>();

    const service = new EmployeeSalaryAssignmentsService(c.env.DB);
    const data = await service.update(associationId, id, body);

    return c.json({
      success: true,
      data,
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message || "Failed to update employee salary assignment.",
      },
      400
    );
  }
});

employeeSalaryAssignmentsRoutes.delete("/:id", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const id = c.req.param("id");

    const service = new EmployeeSalaryAssignmentsService(c.env.DB);
    await service.delete(associationId, id);

    return c.json({
      success: true,
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message || "Failed to delete employee salary assignment.",
      },
      400
    );
  }
});

export default employeeSalaryAssignmentsRoutes;