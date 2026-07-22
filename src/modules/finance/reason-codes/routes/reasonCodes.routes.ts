import { Hono } from "hono";
import { BaseFinanceRoute } from "../../shared/base/BaseFinanceRoute";
import { FinanceValidationError } from "../../shared/exceptions/FinanceValidationError";
import { ReasonCodesService } from "../services/reasonCodes.service";
import type { ReasonCodeCategory, ReasonCodeStatus } from "../types/reasonCodes.types";
import { validateCreateReasonCodeDto, validateUpdateReasonCodeDto } from "../validators/reasonCodes.validators";

type Bindings={DB:D1Database}; type Variables={tenantId?:string;userId?:string};
export const reasonCodesRoutes=new Hono<{Bindings:Bindings;Variables:Variables}>(); const handler=new(class extends BaseFinanceRoute{})();
const STATUSES:readonly ReasonCodeStatus[]=["ACTIVE","INACTIVE"]; const CATEGORIES:readonly ReasonCodeCategory[]=["REVERSAL","CANCELLATION","WRITE_OFF","ADJUSTMENT","REFUND","PAYMENT_DIFFERENCE","DEBIT_NOTE","CREDIT_NOTE","SETTLEMENT_EXCEPTION","MANUAL_OVERRIDE","OTHER"];
function optionalEnum<T extends string>(value:string|undefined,field:string,allowed:readonly T[]):T|undefined{if(!value)return undefined;const normalized=value.trim().toUpperCase();if(!allowed.includes(normalized as T))throw new FinanceValidationError({[field]:`Must be ${allowed.join(", ")}.`});return normalized as T;}
function expected(value:string|undefined):number{const parsed=Number(value);if(!Number.isInteger(parsed)||parsed<1)throw new FinanceValidationError({expectedVersion:"Must be a positive integer."});return parsed;}
reasonCodesRoutes.get("/",async c=>handler.execute(async()=>handler.ok({reasonCodes:await new ReasonCodesService(c.env.DB).list(handler.tenantCode(c),handler.organizationId(c),{status:optionalEnum(c.req.query("status"),"status",STATUSES),category:optionalEnum(c.req.query("category"),"category",CATEGORIES),transactionType:c.req.query("transactionType")?.trim().toUpperCase()})})));
reasonCodesRoutes.get("/:reasonCodeId",async c=>handler.execute(async()=>handler.ok({reasonCode:await new ReasonCodesService(c.env.DB).getById(handler.tenantCode(c),handler.organizationId(c),handler.pathId(c,"reasonCodeId"))})));
reasonCodesRoutes.post("/",async c=>handler.execute(async()=>handler.created({reasonCode:await new ReasonCodesService(c.env.DB).create(handler.tenantCode(c),handler.organizationId(c),handler.userId(c),validateCreateReasonCodeDto(await handler.json(c)))})));
reasonCodesRoutes.put("/:reasonCodeId",async c=>handler.execute(async()=>handler.ok({reasonCode:await new ReasonCodesService(c.env.DB).update(handler.tenantCode(c),handler.organizationId(c),handler.pathId(c,"reasonCodeId"),handler.userId(c),validateUpdateReasonCodeDto(await handler.json(c)))})));
reasonCodesRoutes.delete("/:reasonCodeId",async c=>handler.execute(async()=>{await new ReasonCodesService(c.env.DB).archive(handler.tenantCode(c),handler.organizationId(c),handler.pathId(c,"reasonCodeId"),expected(c.req.query("expectedVersion")),handler.userId(c));return handler.deleted();}));
