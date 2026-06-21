import { Hono } from "hono";
import { BiometricDevicesService, BiometricDeviceInput } from "./biometricDevices.service";

type AppBindings = {
  DB: D1Database;
};

type AppVariables = {
  tenantId?: string;
  userId?: string;
};

export const biometricDevicesRoutes = new Hono<{
  Bindings: AppBindings;
  Variables: AppVariables;
}>();

function getTenantId(c: any): string {
  const tenantId =
    c.get("tenantId") ||
    c.req.header("x-tenant-id") ||
    c.req.query("tenantId");

  if (!tenantId) {
    throw new Error("Tenant context is required.");
  }

  return tenantId;
}

function getActorId(c: any): string | null {
  return c.get("userId") || c.req.header("x-user-id") || null;
}

async function parsePayload(c: any): Promise<BiometricDeviceInput> {
  const body = await c.req.json();

  return {
    deviceName: body.deviceName,
    deviceCode: body.deviceCode,
    deviceType: body.deviceType,
    vendor: body.vendor,
    connectionMode: body.connectionMode,
    ipAddress: body.ipAddress,
    port: body.port === "" || body.port === undefined || body.port === null ? null : Number(body.port),
    apiUrl: body.apiUrl,
    apiKey: body.apiKey,
    location: body.location,
    serialNumber: body.serialNumber,
    firmwareVersion: body.firmwareVersion,
    status: body.status,
    notes: body.notes,
  };
}

biometricDevicesRoutes.get("/", async (c) => {
  try {
    const tenantId = getTenantId(c);
    const service = new BiometricDevicesService(c.env.DB);
    const devices = await service.listDevices(tenantId);

    return c.json({
      success: true,
      data: devices,
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message || "Failed to load biometric devices.",
      },
      400
    );
  }
});

biometricDevicesRoutes.get("/:id", async (c) => {
  try {
    const tenantId = getTenantId(c);
    const id = c.req.param("id");

    const service = new BiometricDevicesService(c.env.DB);
    const device = await service.getDeviceById(tenantId, id);

    if (!device) {
      return c.json(
        {
          success: false,
          error: "Biometric device not found.",
        },
        404
      );
    }

    return c.json({
      success: true,
      data: device,
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message || "Failed to load biometric device.",
      },
      400
    );
  }
});

biometricDevicesRoutes.post("/", async (c) => {
  try {
    const tenantId = getTenantId(c);
    const actorId = getActorId(c);
    const payload = await parsePayload(c);

    const service = new BiometricDevicesService(c.env.DB);
    const device = await service.createDevice(tenantId, payload, actorId);

    return c.json({
      success: true,
      data: device,
    });
  } catch (error: any) {
    const message = error.message || "Failed to create biometric device.";

    return c.json(
      {
        success: false,
        error: message,
      },
      message.includes("UNIQUE") ? 409 : 400
    );
  }
});

biometricDevicesRoutes.put("/:id", async (c) => {
  try {
    const tenantId = getTenantId(c);
    const actorId = getActorId(c);
    const id = c.req.param("id");
    const payload = await parsePayload(c);

    const service = new BiometricDevicesService(c.env.DB);
    const device = await service.updateDevice(tenantId, id, payload, actorId);

    return c.json({
      success: true,
      data: device,
    });
  } catch (error: any) {
    const message = error.message || "Failed to update biometric device.";

    return c.json(
      {
        success: false,
        error: message,
      },
      message.includes("UNIQUE") ? 409 : 400
    );
  }
});

biometricDevicesRoutes.delete("/:id", async (c) => {
  try {
    const tenantId = getTenantId(c);
    const actorId = getActorId(c);
    const id = c.req.param("id");

    const service = new BiometricDevicesService(c.env.DB);
    await service.deleteDevice(tenantId, id, actorId);

    return c.json({
      success: true,
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message || "Failed to delete biometric device.",
      },
      400
    );
  }
});