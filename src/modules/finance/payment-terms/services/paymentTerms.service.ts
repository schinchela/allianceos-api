import { BaseFinanceService } from "../../shared/base/BaseFinanceService";
import type { CreatePaymentTermDto, UpdatePaymentTermDto } from "../dto/paymentTerms.dto";
import type { PaymentTermEntity } from "../entities/paymentTerms.entity";
import { PaymentTermsRepository } from "../repository/paymentTerms.repository";
import type { FinanceD1Database, PaymentTermStatus } from "../types/paymentTerms.types";

export class PaymentTermsService extends BaseFinanceService {
  private readonly repository: PaymentTermsRepository;
  constructor(db: FinanceD1Database) { super(); this.repository = new PaymentTermsRepository(db); }
  private async context(tenantCode: string, organizationId: string) { return this.repository.resolvePublicContext(tenantCode, organizationId); }
  async list(tenantCode: string, organizationId: string, status?: PaymentTermStatus): Promise<PaymentTermEntity[]> {
    const ctx = await this.context(tenantCode, organizationId); return this.repository.list(ctx.tenant.financeTenantId, organizationId, status);
  }
  async getById(tenantCode: string, organizationId: string, id: string): Promise<PaymentTermEntity> {
    const ctx = await this.context(tenantCode, organizationId); return this.ensureFound(await this.repository.findById(ctx.tenant.financeTenantId, organizationId, id), "Payment Term not found.");
  }
  async create(tenantCode: string, organizationId: string, userId: string | null, dto: CreatePaymentTermDto): Promise<PaymentTermEntity> {
    const ctx = await this.context(tenantCode, organizationId); const code = this.normalizeCode(dto.code);
    if (!code) this.validation({ code: "A valid code is required." });
    if (await this.repository.findByCode(ctx.tenant.financeTenantId, organizationId, code)) this.conflict("Payment Term code already exists.");
    if (dto.earlyDiscountPercent > 0 && dto.earlyDiscountDays < 1) this.validation({ earlyDiscountDays: "Required when early discount percent is greater than zero." });
    return this.repository.create({ id: `fpt_${crypto.randomUUID().replace(/-/g, "")}`, financeTenantId: ctx.tenant.financeTenantId, organizationId, code, name: dto.name.trim(), description: dto.description, dueBasis: dto.dueBasis, creditDays: dto.creditDays, graceDays: dto.graceDays, earlyDiscountPercent: dto.earlyDiscountPercent, earlyDiscountDays: dto.earlyDiscountDays, applicability: dto.applicability, installmentEnabled: dto.installmentEnabled, installmentMetadata: dto.installmentMetadata, createdBy: userId, updatedBy: userId, userId, now: this.now() });
  }
  async update(tenantCode: string, organizationId: string, id: string, userId: string | null, dto: UpdatePaymentTermDto): Promise<PaymentTermEntity> {
    const ctx = await this.context(tenantCode, organizationId); const current = this.ensureFound(await this.repository.findById(ctx.tenant.financeTenantId, organizationId, id), "Payment Term not found.");
    const values: Record<string, unknown> = { ...dto }; delete values.expectedVersion;
    if (dto.code !== undefined) {
      const code = this.normalizeCode(dto.code); const duplicate = await this.repository.findByCode(ctx.tenant.financeTenantId, organizationId, code);
      if (duplicate && duplicate.id !== id) this.conflict("Payment Term code already exists."); values.code = code;
    }
    const discountPercent = dto.earlyDiscountPercent ?? current.earlyDiscountPercent;
    const discountDays = dto.earlyDiscountDays ?? current.earlyDiscountDays;
    if (discountPercent > 0 && discountDays < 1) this.validation({ earlyDiscountDays: "Required when early discount percent is greater than zero." });
    const updated = await this.repository.update({ id, financeTenantId: ctx.tenant.financeTenantId, organizationId, expectedVersion: dto.expectedVersion, values, userId, now: this.now() });
    if (!updated) this.conflict("Payment Term version conflict."); return updated;
  }
  async archive(tenantCode: string, organizationId: string, id: string, expectedVersion: number, userId: string | null): Promise<void> {
    const ctx = await this.context(tenantCode, organizationId); this.ensureFound(await this.repository.findById(ctx.tenant.financeTenantId, organizationId, id), "Payment Term not found.");
    if (!await this.repository.archive(ctx.tenant.financeTenantId, organizationId, id, expectedVersion, userId, this.now())) this.conflict("Payment Term version conflict.");
  }
}
