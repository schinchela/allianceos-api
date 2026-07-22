import { Hono } from "hono";
import { BaseFinanceRoute } from "../../shared/base/BaseFinanceRoute";
import { OrganizationDefaultsService } from "../services/organizationDefaults.service";
import { validateUpsertOrganizationDefaultsDto } from "../validators/organizationDefaults.validators";
type Bindings={DB:D1Database};type Variables={tenantId?:string;userId?:string};export const organizationDefaultsRoutes=new Hono<{Bindings:Bindings;Variables:Variables}>();const h=new(class extends BaseFinanceRoute{})();
organizationDefaultsRoutes.get("/",async c=>h.execute(async()=>h.ok({defaults:await new OrganizationDefaultsService(c.env.DB).get(h.tenantCode(c),h.organizationId(c))})));
organizationDefaultsRoutes.put("/",async c=>h.execute(async()=>h.ok({defaults:await new OrganizationDefaultsService(c.env.DB).upsert(h.tenantCode(c),h.organizationId(c),h.userId(c),validateUpsertOrganizationDefaultsDto(await h.json(c)))})));
