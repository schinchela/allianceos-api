import { Hono } from "hono";
import {
  financeCreated,
  financeHandleError,
  financeOk,
} from "../../shared/responses/financeResponse";
import {
  FinanceValidationError,
  validateBootstrapFinanceTenantDto,
  validateCreateFinanceOrganizationDto,
  validateUpdateFinanceOrganizationDto,
  validateUpdateFinanceSettingsDto,
  validateUpdateFinanceTenantDto,
} from "../validators/financeFoundation.validators";
import { FinanceFoundationService } from "../services/financeFoundation.service";

type FinanceBindings = {
  DB: D1Database;
};

type FinanceVariables = {
  tenantId?: string;
  associationId?: string;
  userId?: string;
};

function getTenantCode(c: {
  req: { header: (name: string) => string | undefined };
  get: (key: "tenantId" | "associationId" | "userId") => string | undefined;
}): string {
  const fromContext = c.get("tenantId");
  const fromHeader = c.req.header("x-tenant-id");

  if (typeof fromContext === "string" && fromContext.trim().length > 0) {
    return fromContext.trim();
  }

  if (typeof fromHeader === "string" && fromHeader.trim().length > 0) {
    return fromHeader.trim();
  }

  return "DEFAULT";
}

function getUserId(c: {
  req: { header: (name: string) => string | undefined };
  get: (key: "userId") => string | undefined;
}): string | null {
  const fromContext = c.get("userId");
  const fromHeader = c.req.header("x-user-id");

  if (typeof fromContext === "string" && fromContext.trim().length > 0) {
    return fromContext.trim();
  }

  if (typeof fromHeader === "string" && fromHeader.trim().length > 0) {
    return fromHeader.trim();
  }

  return null;
}

async function readJson(c: { req: { json: () => Promise<unknown> } }): Promise<unknown> {
  try {
    return await c.req.json();
  } catch {
    throw new FinanceValidationError({
      body: "Request body must be valid JSON.",
    });
  }
}

export const financeFoundationRoutes = new Hono<{
  Bindings: FinanceBindings;
  Variables: FinanceVariables;
}>();

financeFoundationRoutes.get("/tenant", async (c) => {
  try {
    const tenantCode = getTenantCode(c);
    const service = new FinanceFoundationService(c.env.DB);
    const tenant = await service.getTenant(tenantCode);

    return financeOk({ tenant });
  } catch (error) {
    return financeHandleError(error);
  }
});

financeFoundationRoutes.post("/tenant/bootstrap", async (c) => {
  try {
    const tenantCode = getTenantCode(c);
    const userId = getUserId(c);
    const body = await readJson(c);
    const dto = validateBootstrapFinanceTenantDto(body);

    const service = new FinanceFoundationService(c.env.DB);
    const tenant = await service.bootstrapTenant(tenantCode, userId, dto);

    return financeCreated({ tenant });
  } catch (error) {
    return financeHandleError(error);
  }
});

financeFoundationRoutes.put("/tenant", async (c) => {
  try {
    const tenantCode = getTenantCode(c);
    const userId = getUserId(c);
    const body = await readJson(c);
    const dto = validateUpdateFinanceTenantDto(body);

    const service = new FinanceFoundationService(c.env.DB);
    const tenant = await service.updateTenant(tenantCode, userId, dto);

    return financeOk({ tenant });
  } catch (error) {
    return financeHandleError(error);
  }
});

financeFoundationRoutes.get("/organizations", async (c) => {
  try {
    const tenantCode = getTenantCode(c);
    const service = new FinanceFoundationService(c.env.DB);
    const organizations = await service.listOrganizations(tenantCode);

    return financeOk({ organizations });
  } catch (error) {
    return financeHandleError(error);
  }
});

financeFoundationRoutes.post("/organizations", async (c) => {
  try {
    const tenantCode = getTenantCode(c);
    const userId = getUserId(c);
    const body = await readJson(c);
    const dto = validateCreateFinanceOrganizationDto(body);

    const service = new FinanceFoundationService(c.env.DB);
    const created = await service.createOrganization(tenantCode, userId, dto);

    return financeCreated(created);
  } catch (error) {
    return financeHandleError(error);
  }
});

financeFoundationRoutes.get("/organizations/:organizationId", async (c) => {
  try {
    const tenantCode = getTenantCode(c);
    const organizationId = c.req.param("organizationId");

    const service = new FinanceFoundationService(c.env.DB);
    const organization = await service.getOrganization(tenantCode, organizationId);

    return financeOk({ organization });
  } catch (error) {
    return financeHandleError(error);
  }
});

financeFoundationRoutes.put("/organizations/:organizationId", async (c) => {
  try {
    const tenantCode = getTenantCode(c);
    const organizationId = c.req.param("organizationId");
    const userId = getUserId(c);
    const body = await readJson(c);
    const dto = validateUpdateFinanceOrganizationDto(body);

    const service = new FinanceFoundationService(c.env.DB);
    const organization = await service.updateOrganization(
      tenantCode,
      organizationId,
      userId,
      dto,
    );

    return financeOk({ organization });
  } catch (error) {
    return financeHandleError(error);
  }
});

financeFoundationRoutes.get("/organizations/:organizationId/settings", async (c) => {
  try {
    const tenantCode = getTenantCode(c);
    const organizationId = c.req.param("organizationId");

    const service = new FinanceFoundationService(c.env.DB);
    const settings = await service.getSettings(tenantCode, organizationId);

    return financeOk({ settings });
  } catch (error) {
    return financeHandleError(error);
  }
});

financeFoundationRoutes.put("/organizations/:organizationId/settings", async (c) => {
  try {
    const tenantCode = getTenantCode(c);
    const organizationId = c.req.param("organizationId");
    const userId = getUserId(c);
    const body = await readJson(c);
    const dto = validateUpdateFinanceSettingsDto(body);

    const service = new FinanceFoundationService(c.env.DB);
    const settings = await service.updateSettings(tenantCode, organizationId, userId, dto);

    return financeOk({ settings });
  } catch (error) {
    return financeHandleError(error);
  }
});