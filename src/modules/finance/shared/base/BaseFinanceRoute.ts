import type { Context } from "hono";

import { FinanceConflictError } from "../exceptions/FinanceConflictError";
import { FinanceNotFoundError } from "../exceptions/FinanceNotFoundError";
import { FinanceValidationError } from "../exceptions/FinanceValidationError";
import {
  financeCreated,
  financeFail,
  financeHandleError,
  financeNoContent,
  financeOk,
} from "../responses/financeResponse";

export abstract class BaseFinanceRoute {
  public ok<T>(data: T): Response {
    return financeOk(data);
  }

  public created<T>(data: T): Response {
    return financeCreated(data);
  }

  public deleted(): Response {
    return financeNoContent();
  }

  public fail(
    code: string,
    message: string,
    status: number,
    details?: unknown,
  ): Response {
    return financeFail(code, message, status, details);
  }

  public handle(error: unknown): Response {
    return financeHandleError(error);
  }

  public async json<T>(c: Context): Promise<T> {
    try {
      return (await c.req.json()) as T;
    } catch {
      throw new FinanceValidationError({
        body: "Request body must be valid JSON.",
      });
    }
  }

  public tenantCode(c: Context): string {
    const tenantId = c.get("tenantId") ?? c.req.header("x-tenant-id") ?? "DEFAULT";
    return String(tenantId).trim().toUpperCase();
  }

  public organizationId(c: Context): string {
    const organizationId = c.req.query("organizationId");

    if (!organizationId || organizationId.trim().length === 0) {
      throw new FinanceValidationError({
        organizationId: "organizationId query parameter is required.",
      });
    }

    return organizationId.trim();
  }

  public userId(c: Context): string | null {
    const userId = c.get("userId") ?? c.req.header("x-user-id");

    if (!userId) {
      return null;
    }

    return String(userId).trim();
  }

  public pathId(c: Context, parameterName: string): string {
    const value = c.req.param(parameterName);

    if (!value || value.trim().length === 0) {
      throw new FinanceValidationError({
        [parameterName]: `${parameterName} is required.`,
      });
    }

    return value.trim();
  }

  public notFound(message: string): never {
    throw new FinanceNotFoundError(message);
  }

  public conflict(message: string): never {
    throw new FinanceConflictError(message);
  }

  public validation(details: Record<string, string>, message = "Validation failed"): never {
    throw new FinanceValidationError(details, message);
  }

  public ensure(condition: boolean, message: string): void {
    if (!condition) {
      throw new FinanceConflictError(message);
    }
  }

  public async execute(action: () => Promise<Response>): Promise<Response> {
    try {
      return await action();
    } catch (error) {
      return this.handle(error);
    }
  }
  public async financeTenantId(c: Context): Promise<string> {
  const explicit =
    c.req.header("x-finance-tenant-id") ||
    c.req.query("financeTenantId");

  if (explicit && explicit.trim().length > 0) {
    return explicit.trim();
  }

  const tenantCode = this.tenantCode(c);

  const result = await c.env.DB.prepare(
    `
    SELECT id
    FROM finance_tenants
    WHERE tenant_code = ?
      AND deleted_at IS NULL
    LIMIT 1
    `,
  )
    .bind(tenantCode)
    .first();

  const row = result as { id: string } | null;

  if (!row?.id) {
    this.validation({
      financeTenantId:
        "Finance tenant could not be resolved from x-tenant-id.",
    });
  }

  return row.id;
}
}