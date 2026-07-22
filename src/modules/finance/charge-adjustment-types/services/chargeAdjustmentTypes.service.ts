import { BaseFinanceService } from "../../shared/base/BaseFinanceService";
import type {
  CreateChargeAdjustmentTypeDto,
  UpdateChargeAdjustmentTypeDto,
} from "../dto/chargeAdjustmentTypes.dto";
import type { ChargeAdjustmentTypeEntity } from "../entities/chargeAdjustmentTypes.entity";
import {
  ChargeAdjustmentTypesRepository,
  type ChargeAdjustmentTypeListFilters,
} from "../repository/chargeAdjustmentTypes.repository";
import type { FinanceD1Database } from "../types/chargeAdjustmentTypes.types";

export class ChargeAdjustmentTypesService extends BaseFinanceService {
  private readonly repository: ChargeAdjustmentTypesRepository;

  public constructor(db: FinanceD1Database) {
    super();
    this.repository = new ChargeAdjustmentTypesRepository(db);
  }

  private async context(tenantCode: string, organizationId: string) {
    return this.repository.resolvePublicContext(tenantCode, organizationId);
  }

  private createRecordId(): string {
    return `fcat_${crypto.randomUUID().replaceAll("-", "")}`;
  }

  private validateDates(
    effectiveFrom: string | null | undefined,
    effectiveTo: string | null | undefined,
    current?: ChargeAdjustmentTypeEntity,
  ): void {
    const start = effectiveFrom === undefined
      ? current?.effectiveFrom ?? null
      : effectiveFrom;
    const end = effectiveTo === undefined
      ? current?.effectiveTo ?? null
      : effectiveTo;
    if (start && end && end < start) {
      this.validation({ effectiveTo: "Must be on or after effectiveFrom." });
    }
  }

  private validateTaxConfiguration(input: {
    taxableValueImpact?: boolean;
    taxSequence?: string;
  }, current?: ChargeAdjustmentTypeEntity): void {
    const taxable = input.taxableValueImpact === undefined
      ? current?.taxableValueImpact ?? false
      : input.taxableValueImpact;
    const sequence = input.taxSequence === undefined
      ? current?.taxSequence ?? "NON_TAXABLE"
      : input.taxSequence;
    if (!taxable && sequence !== "NON_TAXABLE") {
      this.validation({
        taxSequence: "Must be NON_TAXABLE when taxableValueImpact is false.",
      });
    }
    if (taxable && sequence === "NON_TAXABLE") {
      this.validation({
        taxSequence: "Must be BEFORE_TAX or AFTER_TAX when taxableValueImpact is true.",
      });
    }
  }

  private async validatePostingAccount(
    financeTenantId: string,
    organizationId: string,
    accountId: string | null | undefined,
  ): Promise<void> {
    if (!accountId) return;
    const account = this.ensureFound(
      await this.repository.findPostingAccount(
        financeTenantId,
        organizationId,
        accountId,
      ),
      "Default posting account was not found.",
    );
    this.ensure(account.status === "ACTIVE", "Default posting account must be active.");
    this.ensure(
      account.posting_allowed === 1,
      "Default posting account must allow posting.",
    );
  }

  public async list(
    tenantCode: string,
    organizationId: string,
    filters: ChargeAdjustmentTypeListFilters,
  ) {
    const context = await this.context(tenantCode, organizationId);
    return this.repository.list(
      context.tenant.financeTenantId,
      organizationId,
      filters,
    );
  }

  public async getById(
    tenantCode: string,
    organizationId: string,
    id: string,
  ) {
    const context = await this.context(tenantCode, organizationId);
    return this.ensureFound(
      await this.repository.findById(
        context.tenant.financeTenantId,
        organizationId,
        id,
      ),
      "Charge / Adjustment Type not found.",
    );
  }

  public async create(
    tenantCode: string,
    organizationId: string,
    userId: string | null,
    dto: CreateChargeAdjustmentTypeDto,
  ) {
    const context = await this.context(tenantCode, organizationId);
    const financeTenantId = context.tenant.financeTenantId;
    const code = this.normalizeCode(dto.code);
    if (!code) this.validation({ code: "A valid code is required." });
    if (await this.repository.findByCode(financeTenantId, organizationId, code)) {
      this.conflict("Charge / Adjustment Type already exists.");
    }
    this.validateDates(dto.effectiveFrom, dto.effectiveTo);
    this.validateTaxConfiguration(dto);
    await this.validatePostingAccount(
      financeTenantId,
      organizationId,
      dto.defaultPostingAccountId,
    );
    return this.repository.create({
      id: this.createRecordId(),
      financeTenantId,
      organizationId,
      code,
      name: dto.name.trim(),
      description: this.optionalString(dto.description),
      effect: dto.effect,
      applicabilityLevel: dto.applicabilityLevel,
      calculationBasis: dto.calculationBasis,
      taxableValueImpact: dto.taxableValueImpact,
      taxSequence: dto.taxSequence,
      defaultPostingAccountId: dto.defaultPostingAccountId,
      postingOrientation: dto.postingOrientation,
      allowedTransactionTypes: dto.allowedTransactionTypes,
      taxCode: this.optionalString(dto.taxCode),
      approvalRequired: dto.approvalRequired,
      effectiveFrom: dto.effectiveFrom,
      effectiveTo: dto.effectiveTo,
      metadata: dto.metadata,
      userId,
      now: this.now(),
    });
  }

  public async update(
    tenantCode: string,
    organizationId: string,
    id: string,
    userId: string | null,
    dto: UpdateChargeAdjustmentTypeDto,
  ) {
    const context = await this.context(tenantCode, organizationId);
    const financeTenantId = context.tenant.financeTenantId;
    const current = this.ensureFound(
      await this.repository.findById(financeTenantId, organizationId, id),
      "Charge / Adjustment Type not found.",
    );
    const values: Record<string, unknown> = { ...dto };
    delete values.expectedVersion;
    if (dto.code !== undefined) {
      const code = this.normalizeCode(dto.code);
      if (!code) this.validation({ code: "A valid code is required." });
      const duplicate = await this.repository.findByCode(
        financeTenantId,
        organizationId,
        code,
      );
      if (duplicate && duplicate.id !== id) {
        this.conflict("Charge / Adjustment Type already exists.");
      }
      values.code = code;
    }
    if (dto.name !== undefined) values.name = dto.name.trim();
    if (dto.description !== undefined) {
      values.description = this.optionalString(dto.description);
    }
    if (dto.taxCode !== undefined) values.taxCode = this.optionalString(dto.taxCode);
    this.validateDates(dto.effectiveFrom, dto.effectiveTo, current);
    this.validateTaxConfiguration(dto, current);
    if (dto.defaultPostingAccountId !== undefined) {
      await this.validatePostingAccount(
        financeTenantId,
        organizationId,
        dto.defaultPostingAccountId,
      );
    }
    const updated = await this.repository.update({
      id,
      financeTenantId,
      organizationId,
      expectedVersion: dto.expectedVersion,
      values,
      userId,
      now: this.now(),
    });
    if (!updated) this.conflict("Charge / Adjustment Type version conflict.");
    return updated;
  }

  public async archive(
    tenantCode: string,
    organizationId: string,
    id: string,
    expectedVersion: number,
    userId: string | null,
  ) {
    const context = await this.context(tenantCode, organizationId);
    const archived = await this.repository.archive(
      context.tenant.financeTenantId,
      organizationId,
      id,
      expectedVersion,
      userId,
      this.now(),
    );
    if (!archived) {
      this.conflict("Charge / Adjustment Type version conflict or record not found.");
    }
  }
}
