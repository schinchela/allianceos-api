import { Hono } from "hono";
import { BaseFinanceRoute } from "../../shared/base/BaseFinanceRoute";
import { FinanceValidationError } from "../../shared/exceptions/FinanceValidationError";
import { PaymentTermsService } from "../services/paymentTerms.service";
import type { PaymentTermStatus } from "../types/paymentTerms.types";
import { validateCreatePaymentTermDto, validateUpdatePaymentTermDto } from "../validators/paymentTerms.validators";

type Bindings = { DB: D1Database };
type Variables = { tenantId?: string; userId?: string };
export const paymentTermsRoutes = new Hono<{ Bindings: Bindings; Variables: Variables }>();
const handler = new (class extends BaseFinanceRoute {})();
function readStatus(value: string | undefined): PaymentTermStatus | undefined { if (!value) return undefined; if (value !== "ACTIVE" && value !== "INACTIVE") throw new FinanceValidationError({ status: "Must be ACTIVE or INACTIVE." }); return value; }
function readExpectedVersion(value: string | undefined): number { const parsed = Number(value); if (!Number.isInteger(parsed) || parsed < 1) throw new FinanceValidationError({ expectedVersion: "Must be a positive integer." }); return parsed; }
paymentTermsRoutes.get("/", async (c) => handler.execute(async () => handler.ok({ paymentTerms: await new PaymentTermsService(c.env.DB).list(handler.tenantCode(c), handler.organizationId(c), readStatus(c.req.query("status"))) })));
paymentTermsRoutes.get("/:paymentTermId", async (c) => handler.execute(async () => handler.ok({ paymentTerm: await new PaymentTermsService(c.env.DB).getById(handler.tenantCode(c), handler.organizationId(c), handler.pathId(c, "paymentTermId")) })));
paymentTermsRoutes.post("/", async (c) => handler.execute(async () => handler.created({ paymentTerm: await new PaymentTermsService(c.env.DB).create(handler.tenantCode(c), handler.organizationId(c), handler.userId(c), validateCreatePaymentTermDto(await handler.json(c))) })));
paymentTermsRoutes.put("/:paymentTermId", async (c) => handler.execute(async () => handler.ok({ paymentTerm: await new PaymentTermsService(c.env.DB).update(handler.tenantCode(c), handler.organizationId(c), handler.pathId(c, "paymentTermId"), handler.userId(c), validateUpdatePaymentTermDto(await handler.json(c))) })));
paymentTermsRoutes.delete("/:paymentTermId", async (c) => handler.execute(async () => { await new PaymentTermsService(c.env.DB).archive(handler.tenantCode(c), handler.organizationId(c), handler.pathId(c, "paymentTermId"), readExpectedVersion(c.req.query("expectedVersion")), handler.userId(c)); return handler.deleted(); }));
