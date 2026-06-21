import { Hono } from "hono";
import { HREmployeeExitsService } from "./hrEmployeeExits.service";

type AppBindings = {
  DB: D1Database;
};

const routes = new Hono<{ Bindings: AppBindings }>();

function getAssociationId(c: any) {
  return (
    c.get("tenantId") ||
    c.req.header("x-tenant-id") ||
    "assoc_utkal_chamber"
  );
}

function getActorId(c: any) {
  return (
    c.get("userId") ||
    c.req.header("x-user-id") ||
    null
  );
}

routes.get("/", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const employeeId = c.req.query("employeeId");

    const service = new HREmployeeExitsService(c.env.DB);

    const data = employeeId
      ? await service.listByEmployee(associationId, employeeId)
      : await service.list(associationId);

    return c.json({
      success: true,
      data,
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message || "Failed to load exits",
      },
      400
    );
  }
});

routes.get("/:id", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const id = c.req.param("id");

    const service = new HREmployeeExitsService(c.env.DB);

    const data = await service.getById(
      associationId,
      id
    );

    if (!data) {
      return c.json(
        {
          success: false,
          error: "Exit record not found",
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
        error: error.message,
      },
      400
    );
  }
});

routes.post("/", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const body = await c.req.json();

    const service = new HREmployeeExitsService(c.env.DB);

    const data = await service.create(
      associationId,
      body
    );

    return c.json({
      success: true,
      data,
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message,
      },
      400
    );
  }
});

routes.put("/:id", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const id = c.req.param("id");
    const body = await c.req.json();

    const service = new HREmployeeExitsService(c.env.DB);

    const data = await service.update(
      associationId,
      id,
      body
    );

    return c.json({
      success: true,
      data,
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message,
      },
      400
    );
  }
});

routes.patch("/:id/status", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const actorId = getActorId(c);

    const id = c.req.param("id");

    const body = await c.req.json<{
      status: string;
    }>();

    const service = new HREmployeeExitsService(c.env.DB);

    const data = await service.changeStatus(
      associationId,
      id,
      body.status,
      actorId
    );

    return c.json({
      success: true,
      data,
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message,
      },
      400
    );
  }
});

routes.delete("/:id", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const id = c.req.param("id");

    const service = new HREmployeeExitsService(c.env.DB);

    await service.delete(
      associationId,
      id
    );

    return c.json({
      success: true,
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message,
      },
      400
    );
  }
});

export default routes;