import { BaseFinanceService } from "../../shared/base/BaseFinanceService";

import type {
  CreatePaymentMethodDto,
  UpdatePaymentMethodDto,
} from "../dto/paymentMethods.dto";

import type {
  PaymentMethodEntity,
} from "../entities/paymentMethods.entity";

import {
  PaymentMethodsRepository,
  type PaymentMethodListFilters,
} from "../repository/paymentMethods.repository";

import type {
  FinanceD1Database,
} from "../types/paymentMethods.types";

export class PaymentMethodsService extends BaseFinanceService {
  private readonly repository: PaymentMethodsRepository;

  constructor(db: FinanceD1Database) {
    super();
    this.repository = new PaymentMethodsRepository(db);
  }

  private async context(
    tenantCode: string,
    organizationId: string,
  ) {
    return this.repository.resolvePublicContext(
      tenantCode,
      organizationId,
    );
  }

  private async validateSettlementAccount(
    financeTenantId: string,
    organizationId: string,
    accountId: string | null | undefined,
  ): Promise<void> {
    if (!accountId) return;

    const account = this.ensureFound(
      await this.repository.findAccount(
        financeTenantId,
        organizationId,
        accountId,
      ),
      "Default settlement account was not found.",
    );

    this.ensure(
      account.status === "ACTIVE",
      "Default settlement account must be active.",
    );

    this.ensure(
      account.postingAllowed === 1,
      "Default settlement account must allow posting.",
    );

    this.ensure(
      account.accountType === "ASSET",
      "Default settlement account must be an ASSET account.",
    );
  }

  private validateBehaviour(
    dto: CreatePaymentMethodDto | UpdatePaymentMethodDto,
    current?: PaymentMethodEntity,
  ): void {
    const family =
      dto.methodFamily ?? current?.methodFamily;

    const requiresInstrumentNumber =
      dto.requiresInstrumentNumber ??
      current?.requiresInstrumentNumber ??
      false;

    const requiresInstrumentDate =
      dto.requiresInstrumentDate ??
      current?.requiresInstrumentDate ??
      false;

    const requiresMaturityDate =
      dto.requiresMaturityDate ??
      current?.requiresMaturityDate ??
      false;

    const clearingRequired =
      dto.clearingRequired ??
      current?.clearingRequired ??
      false;

    const reconciliationRequired =
      dto.reconciliationRequired ??
      current?.reconciliationRequired ??
      false;

    const cashEquivalent =
      dto.cashEquivalent ??
      current?.cashEquivalent ??
      false;

    if (
      requiresMaturityDate &&
      !requiresInstrumentDate
    ) {
      this.validation({
        requiresInstrumentDate:
          "Instrument date is required when maturity date is required.",
      });
    }

    if (
      family === "CHEQUE" &&
      !requiresInstrumentNumber
    ) {
      this.validation({
        requiresInstrumentNumber:
          "Cheque methods must require an instrument number.",
      });
    }

    if (
      family === "CASH" &&
      (clearingRequired || reconciliationRequired)
    ) {
      this.validation({
        methodFamily:
          "Cash methods cannot require clearing or bank reconciliation.",
      });
    }

    if (
      cashEquivalent &&
      family !== "CASH" &&
      family !== "WALLET"
    ) {
      this.validation({
        cashEquivalent:
          "Cash-equivalent may be enabled only for CASH or WALLET methods.",
      });
    }
  }

  async list(
    tenantCode: string,
    organizationId: string,
    filters: PaymentMethodListFilters,
  ): Promise<PaymentMethodEntity[]> {
    const ctx = await this.context(
      tenantCode,
      organizationId,
    );

    return this.repository.list(
      ctx.tenant.financeTenantId,
      organizationId,
      filters,
    );
  }

  async getById(
    tenantCode: string,
    organizationId: string,
    id: string,
  ): Promise<PaymentMethodEntity> {
    const ctx = await this.context(
      tenantCode,
      organizationId,
    );

    return this.ensureFound(
      await this.repository.findById(
        ctx.tenant.financeTenantId,
        organizationId,
        id,
      ),
      "Payment Method not found.",
    );
  }

  async create(
    tenantCode: string,
    organizationId: string,
    userId: string | null,
    dto: CreatePaymentMethodDto,
  ): Promise<PaymentMethodEntity> {
    const ctx = await this.context(
      tenantCode,
      organizationId,
    );

    const code = this.normalizeCode(dto.code);

    if (!code) {
      this.validation({
        code: "A valid code is required.",
      });
    }

    if (
      await this.repository.findByCode(
        ctx.tenant.financeTenantId,
        organizationId,
        code,
      )
    ) {
      this.conflict(
        "Payment Method code already exists.",
      );
    }

    await this.validateSettlementAccount(
      ctx.tenant.financeTenantId,
      organizationId,
      dto.defaultSettlementAccountId,
    );

    this.validateBehaviour(dto);

    return this.repository.create({
      id: `fpm_${crypto.randomUUID().replace(/-/g, "")}`,
      financeTenantId:
        ctx.tenant.financeTenantId,
      organizationId,
      code,
      name: dto.name.trim(),
      description: dto.description,
      methodFamily: dto.methodFamily,
      direction: dto.direction,
      defaultSettlementAccountId:
        dto.defaultSettlementAccountId,
      requiresInstrumentNumber:
        dto.requiresInstrumentNumber,
      requiresInstrumentDate:
        dto.requiresInstrumentDate,
      requiresMaturityDate:
        dto.requiresMaturityDate,
      requiresBankReference:
        dto.requiresBankReference,
      requiresTransactionReference:
        dto.requiresTransactionReference,
      clearingRequired:
        dto.clearingRequired,
      reconciliationRequired:
        dto.reconciliationRequired,
      cashEquivalent:
        dto.cashEquivalent,
      supportedTransactionTypes:
        dto.supportedTransactionTypes,
      metadata: dto.metadata,
      userId,
      now: this.now(),
    });
  }

  async update(
    tenantCode: string,
    organizationId: string,
    id: string,
    userId: string | null,
    dto: UpdatePaymentMethodDto,
  ): Promise<PaymentMethodEntity> {
    const ctx = await this.context(
      tenantCode,
      organizationId,
    );

    const current = this.ensureFound(
      await this.repository.findById(
        ctx.tenant.financeTenantId,
        organizationId,
        id,
      ),
      "Payment Method not found.",
    );

    const values: Record<string, unknown> = {
      ...dto,
    };

    delete values.expectedVersion;

    if (dto.code !== undefined) {
      const code = this.normalizeCode(dto.code);

      const duplicate =
        await this.repository.findByCode(
          ctx.tenant.financeTenantId,
          organizationId,
          code,
        );

      if (
        duplicate &&
        duplicate.id !== id
      ) {
        this.conflict(
          "Payment Method code already exists.",
        );
      }

      values.code = code;
    }

    if (
      dto.defaultSettlementAccountId !==
      undefined
    ) {
      await this.validateSettlementAccount(
        ctx.tenant.financeTenantId,
        organizationId,
        dto.defaultSettlementAccountId,
      );
    }

    this.validateBehaviour(
      dto,
      current,
    );

    const updated =
      await this.repository.update({
        id,
        financeTenantId:
          ctx.tenant.financeTenantId,
        organizationId,
        expectedVersion:
          dto.expectedVersion,
        values,
        userId,
        now: this.now(),
      });

    if (!updated) {
      this.conflict(
        "Payment Method version conflict.",
      );
    }

    return updated;
  }

  async archive(
    tenantCode: string,
    organizationId: string,
    id: string,
    expectedVersion: number,
    userId: string | null,
  ): Promise<void> {
    const ctx = await this.context(
      tenantCode,
      organizationId,
    );

    this.ensureFound(
      await this.repository.findById(
        ctx.tenant.financeTenantId,
        organizationId,
        id,
      ),
      "Payment Method not found.",
    );

    const archived =
      await this.repository.archive(
        ctx.tenant.financeTenantId,
        organizationId,
        id,
        expectedVersion,
        userId,
        this.now(),
      );

    if (!archived) {
      this.conflict(
        "Payment Method version conflict.",
      );
    }
  }
}
