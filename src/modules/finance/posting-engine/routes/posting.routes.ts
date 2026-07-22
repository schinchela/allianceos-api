import { Hono } from "hono";

import { BaseFinanceRoute } from "../../shared/base/BaseFinanceRoute";
import { PostingRepository } from "../repositories/posting.repository";
import { PostingService } from "../services/posting.service";
import {
  validateCreatePostingRequestDto,
  validateReversePostingDto,
} from "../validators/posting.validators";

type FinanceBindings = {
  DB: D1Database;
};

type FinanceVariables = {
  tenantId?: string;
  userId?: string;
};

class PostingRoute extends BaseFinanceRoute {}

const handler = new PostingRoute();

export const postingRoutes = new Hono<{
  Bindings: FinanceBindings;
  Variables: FinanceVariables;
}>();

function service(c: any): PostingService {
  return new PostingService(new PostingRepository(c.env.DB));
}

postingRoutes.get("/", async (c) =>
  handler.execute(async () => {
    const requests = await service(c).listRequests(
      handler.tenantCode(c),
      await handler.financeTenantId(c),
      handler.organizationId(c),
    );

    return handler.ok({ requests });
  }),
);

postingRoutes.post("/", async (c) =>
  handler.execute(async () => {
    const dto = validateCreatePostingRequestDto(await handler.json(c));

    const request = await service(c).createRequest({
      tenantId: handler.tenantCode(c),
      financeTenantId: await handler.financeTenantId(c),
      organizationId: dto.organizationId,
      sourceEngine: dto.sourceEngine,
      sourceType: dto.sourceType,
      sourceId: dto.sourceId,
      postingDate: dto.postingDate,
      financialYearId: dto.financialYearId,
      accountingPeriodId: dto.accountingPeriodId,
      referenceNumber: dto.referenceNumber,
      narration: dto.narration,
      lines: dto.lines,
      userId: handler.userId(c),
    });

    return handler.created({ request });
  }),
);

postingRoutes.get("/:postingRequestId", async (c) =>
  handler.execute(async () => {
    const result = await service(c).getRequest(
      handler.tenantCode(c),
      await handler.financeTenantId(c),
      handler.organizationId(c),
      handler.pathId(c, "postingRequestId"),
    );

    return handler.ok(result);
  }),
);

postingRoutes.post("/:postingRequestId/validate", async (c) =>
  handler.execute(async () => {
    const request = await service(c).validateRequest(
      handler.tenantCode(c),
      await handler.financeTenantId(c),
      handler.organizationId(c),
      handler.pathId(c, "postingRequestId"),
      handler.userId(c),
    );

    return handler.ok({ request });
  }),
);

postingRoutes.post("/:postingRequestId/post", async (c) =>
  handler.execute(async () => {
    const request = await service(c).postRequest(
      handler.tenantCode(c),
      await handler.financeTenantId(c),
      handler.organizationId(c),
      handler.pathId(c, "postingRequestId"),
      handler.userId(c),
    );

    return handler.ok({ request });
  }),
);

postingRoutes.post("/:postingRequestId/reverse", async (c) =>
  handler.execute(async () => {
    const dto = validateReversePostingDto(await handler.json(c));

    const request = await service(c).reverseRequest(
      handler.tenantCode(c),
      await handler.financeTenantId(c),
      handler.organizationId(c),
      handler.pathId(c, "postingRequestId"),
      dto.reversalReason,
      handler.userId(c),
    );

    return handler.ok({ request });
  }),
);