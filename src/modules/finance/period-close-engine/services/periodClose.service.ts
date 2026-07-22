import type { FinanceD1Database } from "../../shared/base/BaseFinanceRepository";
import type {
  CreateFinancePeriodLockInput,
  FinancePeriodCloseContext,
  FinancePeriodLock,
  FinancePeriodLockAudit,
  FinancePeriodLockCheckInput,
  FinancePeriodLockCheckResult,
  FinancePeriodLockListFilters,
  FinancePeriodLockValidationResult,
  ReleaseFinancePeriodLockInput,
  VoidFinancePeriodLockInput,
} from "../entities";
import { FinancePeriodCloseRepository } from "../repository";

export class FinancePeriodCloseService {
  private readonly repository: FinancePeriodCloseRepository;

  constructor(db: FinanceD1Database) {
    this.repository = new FinancePeriodCloseRepository(db);
  }

  async createLock(params: {
    context: FinancePeriodCloseContext;
    input: CreateFinancePeriodLockInput;
  }): Promise<FinancePeriodLock> {
    const validation = this.validateCreateInput(params.input);

    if (!validation.valid) {
      throw new Error(validation.errors.join(" "));
    }

    const existingLocks = await this.repository.listLocks({
      tenantId: params.context.tenantId,
      financeTenantId: params.context.financeTenantId,
      filters: {
        organizationId: params.input.organizationId,
        financialYearId: params.input.financialYearId,
        status: "ACTIVE",
        fromDate: params.input.fromDate,
        toDate: params.input.toDate,
      },
    });

    if (existingLocks.length > 0) {
      throw new Error(
        "An active finance period lock already exists for this date range.",
      );
    }

    return this.repository.createLock({
      tenantId: params.context.tenantId,
      financeTenantId: params.context.financeTenantId,
      userId: params.context.userId,
      input: {
        ...params.input,
        periodCode: params.input.periodCode.trim().toUpperCase(),
        reason: params.input.reason?.trim() || null,
      },
      now: new Date().toISOString(),
    });
  }

  async listLocks(params: {
    context: FinancePeriodCloseContext;
    filters: FinancePeriodLockListFilters;
  }): Promise<FinancePeriodLock[]> {
    if (!params.filters.organizationId) {
      throw new Error("organizationId is required.");
    }

    return this.repository.listLocks({
      tenantId: params.context.tenantId,
      financeTenantId: params.context.financeTenantId,
      filters: params.filters,
    });
  }

  async checkDate(params: {
    context: FinancePeriodCloseContext;
    input: FinancePeriodLockCheckInput;
  }): Promise<FinancePeriodLockCheckResult> {
    const validation = this.validateCheckInput(params.input);

    if (!validation.valid) {
      throw new Error(validation.errors.join(" "));
    }

    const lock = await this.repository.findActiveLockForDate({
      tenantId: params.context.tenantId,
      financeTenantId: params.context.financeTenantId,
      input: params.input,
    });

    if (!lock) {
      return {
        locked: false,
        lock: null,
        message: null,
      };
    }

    return {
      locked: true,
      lock,
      message: `Posting date ${params.input.postingDate} is locked by ${lock.periodCode}.`,
    };
  }

  async releaseLock(params: {
    context: FinancePeriodCloseContext;
    lockId: string;
    input: ReleaseFinancePeriodLockInput;
  }): Promise<FinancePeriodLock> {
    if (!params.input.organizationId) {
      throw new Error("organizationId is required.");
    }

    const lock = await this.repository.findById({
      tenantId: params.context.tenantId,
      financeTenantId: params.context.financeTenantId,
      organizationId: params.input.organizationId,
      id: params.lockId,
    });

    if (!lock) {
      throw new Error("Finance period lock was not found.");
    }

    if (lock.status !== "ACTIVE") {
      throw new Error("Only active finance period locks can be released.");
    }

    return this.repository.updateStatus({
      context: params.context,
      organizationId: params.input.organizationId,
      lock,
      action: "RELEASE",
      toStatus: "RELEASED",
      reason: params.input.reason?.trim() || null,
      metadata: params.input.metadata ?? null,
      now: new Date().toISOString(),
    });
  }

  async voidLock(params: {
    context: FinancePeriodCloseContext;
    lockId: string;
    input: VoidFinancePeriodLockInput;
  }): Promise<FinancePeriodLock> {
    if (!params.input.organizationId) {
      throw new Error("organizationId is required.");
    }

    const lock = await this.repository.findById({
      tenantId: params.context.tenantId,
      financeTenantId: params.context.financeTenantId,
      organizationId: params.input.organizationId,
      id: params.lockId,
    });

    if (!lock) {
      throw new Error("Finance period lock was not found.");
    }

    if (lock.status === "VOID") {
      throw new Error("Finance period lock is already void.");
    }

    return this.repository.updateStatus({
      context: params.context,
      organizationId: params.input.organizationId,
      lock,
      action: "VOID",
      toStatus: "VOID",
      reason: params.input.reason?.trim() || null,
      metadata: params.input.metadata ?? null,
      now: new Date().toISOString(),
    });
  }

  async listAudit(params: {
    context: FinancePeriodCloseContext;
    organizationId: string;
    periodLockId: string;
  }): Promise<FinancePeriodLockAudit[]> {
    if (!params.organizationId) {
      throw new Error("organizationId is required.");
    }

    if (!params.periodLockId) {
      throw new Error("periodLockId is required.");
    }

    return this.repository.listAudit({
      tenantId: params.context.tenantId,
      financeTenantId: params.context.financeTenantId,
      organizationId: params.organizationId,
      periodLockId: params.periodLockId,
    });
  }

  private validateCreateInput(
    input: CreateFinancePeriodLockInput,
  ): FinancePeriodLockValidationResult {
    const errors: string[] = [];

    if (!input.organizationId) {
      errors.push("organizationId is required.");
    }

    if (!input.financialYearId) {
      errors.push("financialYearId is required.");
    }

    if (!input.scope) {
      errors.push("scope is required.");
    }

    if (!input.periodCode?.trim()) {
      errors.push("periodCode is required.");
    }

    if (!input.fromDate) {
      errors.push("fromDate is required.");
    }

    if (!input.toDate) {
      errors.push("toDate is required.");
    }

    if (input.fromDate && input.toDate && input.fromDate > input.toDate) {
      errors.push("fromDate cannot be after toDate.");
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  private validateCheckInput(
    input: FinancePeriodLockCheckInput,
  ): FinancePeriodLockValidationResult {
    const errors: string[] = [];

    if (!input.organizationId) {
      errors.push("organizationId is required.");
    }

    if (!input.financialYearId) {
      errors.push("financialYearId is required.");
    }

    if (!input.postingDate) {
      errors.push("postingDate is required.");
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }
}