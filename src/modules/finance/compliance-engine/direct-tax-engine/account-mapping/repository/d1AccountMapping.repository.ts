import type {
  DirectTaxAccountMapping,
  DirectTaxAccountMappingSearchInput,
} from "../entities";

import type {
  DirectTaxAccountMappingRepository,
} from "./accountMapping.repository";

function parseMetadata(
  value: string | null,
): Record<string, unknown> | undefined {
  if (!value) {
    return undefined;
  }

  try {
    return JSON.parse(value) as Record<string, unknown>;
  } catch {
    return undefined;
  }
}

function rowToMapping(
  row: any,
): DirectTaxAccountMapping {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    financeTenantId: row.finance_tenant_id,
    organizationId: row.organization_id,
    withholdingCode: row.withholding_code,
    sectionReference: row.section_reference,
    paymentNatureCode: row.payment_nature_code,
    taxMechanism: row.tax_mechanism,
    payableAccountId: row.payable_account_id,
    payableAccountName: row.payable_account_name,
    receivableAccountId: row.receivable_account_id,
    receivableAccountName: row.receivable_account_name,
    effectiveFrom: row.effective_from,
    effectiveTo: row.effective_to,
    active: Boolean(row.active),
    priority: Number(row.priority ?? 100),
    metadata: parseMetadata(row.metadata_json),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    createdBy: row.created_by,
    updatedBy: row.updated_by,
  };
}

export class D1DirectTaxAccountMappingRepository
  implements DirectTaxAccountMappingRepository
{
  constructor(
    private readonly db: D1Database,
  ) {}

  async findApplicableMapping(
    input: DirectTaxAccountMappingSearchInput,
  ): Promise<DirectTaxAccountMapping | null> {
    const row = await this.db
      .prepare(`
        SELECT *
        FROM finance_direct_tax_account_mappings
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND withholding_code = ?
          AND section_reference = ?
          AND payment_nature_code = ?
          AND tax_mechanism = ?
          AND active = 1
          AND effective_from <= ?
          AND (
            effective_to IS NULL
            OR effective_to >= ?
          )
        ORDER BY priority DESC, created_at DESC
        LIMIT 1
      `)
      .bind(
        input.tenantId,
        input.financeTenantId,
        input.organizationId,
        input.withholdingCode,
        input.sectionReference,
        input.paymentNatureCode,
        input.taxMechanism,
        input.transactionDate,
        input.transactionDate,
      )
      .first();

    return row ? rowToMapping(row) : null;
  }

  async findById(
    id: string,
  ): Promise<DirectTaxAccountMapping | null> {
    const row = await this.db
      .prepare(`
        SELECT *
        FROM finance_direct_tax_account_mappings
        WHERE id = ?
        LIMIT 1
      `)
      .bind(id)
      .first();

    return row ? rowToMapping(row) : null;
  }

  async list(
    tenantId: string,
    financeTenantId: string,
    organizationId: string,
  ): Promise<DirectTaxAccountMapping[]> {
    const result = await this.db
      .prepare(`
        SELECT *
        FROM finance_direct_tax_account_mappings
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
        ORDER BY active DESC, priority DESC, created_at DESC
      `)
      .bind(
        tenantId,
        financeTenantId,
        organizationId,
      )
      .all();

    return (result.results ?? []).map(rowToMapping);
  }

  async create(
    mapping: DirectTaxAccountMapping,
  ): Promise<void> {
    await this.db
      .prepare(`
        INSERT INTO finance_direct_tax_account_mappings (
          id,
          tenant_id,
          finance_tenant_id,
          organization_id,
          withholding_code,
          section_reference,
          payment_nature_code,
          tax_mechanism,
          payable_account_id,
          payable_account_name,
          receivable_account_id,
          receivable_account_name,
          effective_from,
          effective_to,
          active,
          priority,
          metadata_json,
          created_at,
          updated_at,
          created_by,
          updated_by
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .bind(
        mapping.id,
        mapping.tenantId,
        mapping.financeTenantId,
        mapping.organizationId,
        mapping.withholdingCode,
        mapping.sectionReference,
        mapping.paymentNatureCode,
        mapping.taxMechanism,
        mapping.payableAccountId,
        mapping.payableAccountName,
        mapping.receivableAccountId ?? null,
        mapping.receivableAccountName ?? null,
        mapping.effectiveFrom,
        mapping.effectiveTo ?? null,
        mapping.active ? 1 : 0,
        mapping.priority,
        mapping.metadata
          ? JSON.stringify(mapping.metadata)
          : null,
        mapping.createdAt,
        mapping.updatedAt,
        mapping.createdBy ?? null,
        mapping.updatedBy ?? null,
      )
      .run();
  }

  async update(
    mapping: DirectTaxAccountMapping,
  ): Promise<void> {
    await this.db
      .prepare(`
        UPDATE finance_direct_tax_account_mappings
        SET
          withholding_code = ?,
          section_reference = ?,
          payment_nature_code = ?,
          tax_mechanism = ?,
          payable_account_id = ?,
          payable_account_name = ?,
          receivable_account_id = ?,
          receivable_account_name = ?,
          effective_from = ?,
          effective_to = ?,
          active = ?,
          priority = ?,
          metadata_json = ?,
          updated_at = ?,
          updated_by = ?
        WHERE id = ?
      `)
      .bind(
        mapping.withholdingCode,
        mapping.sectionReference,
        mapping.paymentNatureCode,
        mapping.taxMechanism,
        mapping.payableAccountId,
        mapping.payableAccountName,
        mapping.receivableAccountId ?? null,
        mapping.receivableAccountName ?? null,
        mapping.effectiveFrom,
        mapping.effectiveTo ?? null,
        mapping.active ? 1 : 0,
        mapping.priority,
        mapping.metadata
          ? JSON.stringify(mapping.metadata)
          : null,
        mapping.updatedAt,
        mapping.updatedBy ?? null,
        mapping.id,
      )
      .run();
  }

  async delete(
    id: string,
  ): Promise<void> {
    await this.db
      .prepare(`
        DELETE FROM finance_direct_tax_account_mappings
        WHERE id = ?
      `)
      .bind(id)
      .run();
  }
}