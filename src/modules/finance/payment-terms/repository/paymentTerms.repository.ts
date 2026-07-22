import { BaseFinanceRepository } from "../../shared/base/BaseFinanceRepository";
import { mapPaymentTermRow, type PaymentTermEntity, type PaymentTermRow } from "../entities/paymentTerms.entity";
import type { FinanceD1Database, PaymentTermStatus } from "../types/paymentTerms.types";

export class PaymentTermsRepository extends BaseFinanceRepository {
  constructor(db: FinanceD1Database) { super(db); }
  async resolvePublicContext(tenantCode: string, organizationId: string) { return this.resolveContext(tenantCode, organizationId); }
  async findById(financeTenantId: string, organizationId: string, id: string): Promise<PaymentTermEntity | null> {
    const row = await this.first<PaymentTermRow>(`SELECT * FROM finance_payment_terms WHERE finance_tenant_id = ? AND organization_id = ? AND id = ? AND deleted_at IS NULL`, [financeTenantId, organizationId, id]);
    return row ? mapPaymentTermRow(row) : null;
  }
  async findByCode(financeTenantId: string, organizationId: string, code: string): Promise<PaymentTermEntity | null> {
    const row = await this.first<PaymentTermRow>(`SELECT * FROM finance_payment_terms WHERE finance_tenant_id = ? AND organization_id = ? AND code = ? AND deleted_at IS NULL`, [financeTenantId, organizationId, code]);
    return row ? mapPaymentTermRow(row) : null;
  }
  async list(financeTenantId: string, organizationId: string, status?: PaymentTermStatus): Promise<PaymentTermEntity[]> {
    const rows = await this.all<PaymentTermRow>(`SELECT * FROM finance_payment_terms WHERE finance_tenant_id = ? AND organization_id = ? AND deleted_at IS NULL${status ? " AND status = ?" : ""} ORDER BY name ASC, code ASC`, status ? [financeTenantId, organizationId, status] : [financeTenantId, organizationId]);
    return rows.map(mapPaymentTermRow);
  }
  async create(record: Omit<PaymentTermEntity, "status" | "createdAt" | "updatedAt" | "deletedAt" | "deletedBy" | "version"> & { userId: string | null; now: string }): Promise<PaymentTermEntity> {
    await this.run(`INSERT INTO finance_payment_terms (id, finance_tenant_id, organization_id, code, name, description, due_basis, credit_days, grace_days, early_discount_percent, early_discount_days, applicability, installment_enabled, installment_metadata_json, status, created_at, created_by, updated_at, updated_by, version) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE', ?, ?, ?, ?, 1)`, [record.id, record.financeTenantId, record.organizationId, record.code, record.name, record.description, record.dueBasis, record.creditDays, record.graceDays, record.earlyDiscountPercent, record.earlyDiscountDays, record.applicability, record.installmentEnabled ? 1 : 0, record.installmentMetadata ? JSON.stringify(record.installmentMetadata) : null, record.now, record.userId, record.now, record.userId]);
    return this.findById(record.financeTenantId, record.organizationId, record.id) as Promise<PaymentTermEntity>;
  }
  async update(record: { id: string; financeTenantId: string; organizationId: string; expectedVersion: number; values: Record<string, unknown>; userId: string | null; now: string }): Promise<PaymentTermEntity | null> {
    const mapping: Record<string, string> = { code:"code", name:"name", description:"description", dueBasis:"due_basis", creditDays:"credit_days", graceDays:"grace_days", earlyDiscountPercent:"early_discount_percent", earlyDiscountDays:"early_discount_days", applicability:"applicability", installmentEnabled:"installment_enabled", installmentMetadata:"installment_metadata_json", status:"status" };
    const columns: string[] = []; const bindings: Array<string | number | null> = [];
    for (const [key, column] of Object.entries(mapping)) {
      if (!(key in record.values)) continue;
      let value = record.values[key];
      if (key === "installmentEnabled") value = value ? 1 : 0;
      if (key === "installmentMetadata") value = value ? JSON.stringify(value) : null;
      columns.push(`${column} = ?`); bindings.push(value as string | number | null);
    }
    if (!columns.length) return this.findById(record.financeTenantId, record.organizationId, record.id);
    columns.push("updated_at = ?", "updated_by = ?", "version = version + 1");
    bindings.push(record.now, record.userId, record.financeTenantId, record.organizationId, record.id, record.expectedVersion);
    const result = await this.run(`UPDATE finance_payment_terms SET ${columns.join(", ")} WHERE finance_tenant_id = ? AND organization_id = ? AND id = ? AND version = ? AND deleted_at IS NULL`, bindings);
    if ((result.meta?.changes ?? 0) === 0) return null;
    return this.findById(record.financeTenantId, record.organizationId, record.id);
  }
  async archive(financeTenantId: string, organizationId: string, id: string, expectedVersion: number, userId: string | null, now: string): Promise<boolean> {
    const result = await this.run(`UPDATE finance_payment_terms SET deleted_at = ?, deleted_by = ?, updated_at = ?, updated_by = ?, version = version + 1 WHERE finance_tenant_id = ? AND organization_id = ? AND id = ? AND version = ? AND deleted_at IS NULL`, [now, userId, now, userId, financeTenantId, organizationId, id, expectedVersion]);
    return (result.meta?.changes ?? 0) > 0;
  }
}
