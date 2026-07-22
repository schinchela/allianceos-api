/**
 * AllianceOS Finance
 * Direct Tax Mapping Engine
 *
 * File:
 * d1DirectTaxMapping.repository.ts
 *
 * Package:
 * DTX-045C
 */

import { BaseFinanceRepository } from "../../../../shared/base/BaseFinanceRepository";

import type {
  FinanceD1Database,
} from "../../../../shared/base/BaseFinanceRepository";

import type {
  DirectTaxMapping,
} from "../entities";

import type {
  DirectTaxMappingRepository,
  DirectTaxMappingSearchFilters,
} from "./mapping.repository";

export class D1DirectTaxMappingRepository
  extends BaseFinanceRepository
  implements DirectTaxMappingRepository {

  constructor(
    db: FinanceD1Database,
  ) {
    super(db);
  }

  private mapRow(
    row: Record<string, unknown>,
  ): DirectTaxMapping {

    return {

      id:
        String(row.id),

      tenantId:
        String(row.tenant_id),

      financeTenantId:
        String(row.finance_tenant_id),

      organizationId:
        String(row.organization_id),

      mappingName:
        String(row.mapping_name),

      mappingCode:
        row.mapping_code as string | undefined,

      mappingType:
        row.mapping_type as DirectTaxMapping["mappingType"],

      priority:
        Number(row.priority),

      enabled:
        this.intToBool(
          row.enabled,
        ),

      ledgerId:
        row.ledger_id as string | undefined,

      ledgerName:
        row.ledger_name as string | undefined,

      ledgerGroupId:
        row.ledger_group_id as string | undefined,

      ledgerGroupName:
        row.ledger_group_name as string | undefined,

      vendorId:
        row.vendor_id as string | undefined,

      vendorName:
        row.vendor_name as string | undefined,

      customerId:
        row.customer_id as string | undefined,

      customerName:
        row.customer_name as string | undefined,

      partyId:
        row.party_id as string | undefined,

      partyName:
        row.party_name as string | undefined,

      expenseHead:
        row.expense_head as string | undefined,

      inventoryGroupId:
        row.inventory_group_id as string | undefined,

      inventoryGroupName:
        row.inventory_group_name as string | undefined,

      gstTaxability:
        row.gst_taxability as string | undefined,

      gstHsn:
        row.gst_hsn as string | undefined,

      gstSac:
        row.gst_sac as string | undefined,

      panStatus:
        row.pan_status as string | undefined,

      panCategory:
        row.pan_category as string | undefined,

      residency:
        row.residency as string | undefined,

      transactionType:
        row.transaction_type as string | undefined,

      voucherType:
        row.voucher_type as string | undefined,

      narrationContains:
        row.narration_contains as string | undefined,

      amountMin:
        this.nullableNumber(
          row.amount_min,
        ),

      amountMax:
        this.nullableNumber(
          row.amount_max,
        ),

      taxDirection:
        row.tax_direction as
          DirectTaxMapping["taxDirection"],

      withholdingCode:
        String(row.withholding_code),

      paymentNatureCode:
        String(row.payment_nature_code),

      category:
        row.category as string | undefined,

      confidence:
        Number(row.confidence),

      effectiveFrom:
        row.effective_from as string | undefined,

      effectiveTo:
        row.effective_to as string | undefined,

      notes:
        row.notes as string | undefined,

      metadata:
        this.parseJsonObject(
          row.metadata_json as string | null,
        ),

      createdAt:
        String(row.created_at),

      updatedAt:
        String(row.updated_at),

      createdBy:
        row.created_by as string | undefined,

      updatedBy:
        row.updated_by as string | undefined,

    };

  }
    async create(
    mapping: DirectTaxMapping,
  ): Promise<DirectTaxMapping> {

    await this.run(
      `
      INSERT INTO finance_direct_tax_mappings (
        id,
        tenant_id,
        finance_tenant_id,
        organization_id,
        mapping_name,
        mapping_code,
        mapping_type,
        priority,
        enabled,
        ledger_id,
        ledger_name,
        ledger_group_id,
        ledger_group_name,
        vendor_id,
        vendor_name,
        customer_id,
        customer_name,
        party_id,
        party_name,
        expense_head,
        inventory_group_id,
        inventory_group_name,
        gst_taxability,
        gst_hsn,
        gst_sac,
        pan_status,
        pan_category,
        residency,
        transaction_type,
        voucher_type,
        narration_contains,
        amount_min,
        amount_max,
        tax_direction,
        withholding_code,
        payment_nature_code,
        category,
        confidence,
        effective_from,
        effective_to,
        notes,
        created_at,
        updated_at,
        created_by,
        updated_by,
        metadata_json
      )
      VALUES (
        ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?,
        ?
      )
      `,
      [
        mapping.id,
        mapping.tenantId,
        mapping.financeTenantId,
        mapping.organizationId,
        mapping.mappingName,
        mapping.mappingCode ?? null,
        mapping.mappingType,
        mapping.priority,
        this.boolToInt(mapping.enabled),
        mapping.ledgerId ?? null,
        mapping.ledgerName ?? null,
        mapping.ledgerGroupId ?? null,
        mapping.ledgerGroupName ?? null,
        mapping.vendorId ?? null,
        mapping.vendorName ?? null,
        mapping.customerId ?? null,
        mapping.customerName ?? null,
        mapping.partyId ?? null,
        mapping.partyName ?? null,
        mapping.expenseHead ?? null,
        mapping.inventoryGroupId ?? null,
        mapping.inventoryGroupName ?? null,
        mapping.gstTaxability ?? null,
        mapping.gstHsn ?? null,
        mapping.gstSac ?? null,
        mapping.panStatus ?? null,
        mapping.panCategory ?? null,
        mapping.residency ?? null,
        mapping.transactionType ?? null,
        mapping.voucherType ?? null,
        mapping.narrationContains ?? null,
        mapping.amountMin ?? null,
        mapping.amountMax ?? null,
        mapping.taxDirection ?? null,
        mapping.withholdingCode,
        mapping.paymentNatureCode,
        mapping.category ?? null,
        mapping.confidence,
        mapping.effectiveFrom ?? null,
        mapping.effectiveTo ?? null,
        mapping.notes ?? null,
        mapping.createdAt,
        mapping.updatedAt,
        mapping.createdBy ?? null,
        mapping.updatedBy ?? null,
        this.stringifyJsonObject(
          mapping.metadata,
        ),
      ],
    );

    return mapping;

  }
    async update(
    mapping: DirectTaxMapping,
  ): Promise<DirectTaxMapping> {

    await this.run(
      `
      UPDATE finance_direct_tax_mappings
      SET
        mapping_name = ?,
        mapping_code = ?,
        mapping_type = ?,
        priority = ?,
        enabled = ?,
        ledger_id = ?,
        ledger_name = ?,
        ledger_group_id = ?,
        ledger_group_name = ?,
        vendor_id = ?,
        vendor_name = ?,
        customer_id = ?,
        customer_name = ?,
        party_id = ?,
        party_name = ?,
        expense_head = ?,
        inventory_group_id = ?,
        inventory_group_name = ?,
        gst_taxability = ?,
        gst_hsn = ?,
        gst_sac = ?,
        pan_status = ?,
        pan_category = ?,
        residency = ?,
        transaction_type = ?,
        voucher_type = ?,
        narration_contains = ?,
        amount_min = ?,
        amount_max = ?,
        tax_direction = ?,
        withholding_code = ?,
        payment_nature_code = ?,
        category = ?,
        confidence = ?,
        effective_from = ?,
        effective_to = ?,
        notes = ?,
        updated_at = ?,
        updated_by = ?,
        metadata_json = ?
      WHERE tenant_id = ?
        AND id = ?
      `,
      [
        mapping.mappingName,
        mapping.mappingCode ?? null,
        mapping.mappingType,
        mapping.priority,
        this.boolToInt(mapping.enabled),
        mapping.ledgerId ?? null,
        mapping.ledgerName ?? null,
        mapping.ledgerGroupId ?? null,
        mapping.ledgerGroupName ?? null,
        mapping.vendorId ?? null,
        mapping.vendorName ?? null,
        mapping.customerId ?? null,
        mapping.customerName ?? null,
        mapping.partyId ?? null,
        mapping.partyName ?? null,
        mapping.expenseHead ?? null,
        mapping.inventoryGroupId ?? null,
        mapping.inventoryGroupName ?? null,
        mapping.gstTaxability ?? null,
        mapping.gstHsn ?? null,
        mapping.gstSac ?? null,
        mapping.panStatus ?? null,
        mapping.panCategory ?? null,
        mapping.residency ?? null,
        mapping.transactionType ?? null,
        mapping.voucherType ?? null,
        mapping.narrationContains ?? null,
        mapping.amountMin ?? null,
        mapping.amountMax ?? null,
        mapping.taxDirection ?? null,
        mapping.withholdingCode,
        mapping.paymentNatureCode,
        mapping.category ?? null,
        mapping.confidence,
        mapping.effectiveFrom ?? null,
        mapping.effectiveTo ?? null,
        mapping.notes ?? null,
        mapping.updatedAt,
        mapping.updatedBy ?? null,
        this.stringifyJsonObject(
          mapping.metadata,
        ),
        mapping.tenantId,
        mapping.id,
      ],
    );

    return mapping;

  }

  async delete(
    tenantId: string,
    id: string,
  ): Promise<void> {

    await this.run(
      `
      DELETE FROM finance_direct_tax_mappings
      WHERE tenant_id = ?
        AND id = ?
      `,
      [
        tenantId,
        id,
      ],
    );

  }
    async findById(
    tenantId: string,
    id: string,
  ): Promise<DirectTaxMapping | null> {
    const row =
      await this.first<Record<string, unknown>>(
        `
        SELECT *
        FROM finance_direct_tax_mappings
        WHERE tenant_id = ?
          AND id = ?
        LIMIT 1
        `,
        [
          tenantId,
          id,
        ],
      );

    return row
      ? this.mapRow(row)
      : null;
  }

  async search(
    filters: DirectTaxMappingSearchFilters,
  ): Promise<DirectTaxMapping[]> {
    const where: string[] = [
      "tenant_id = ?",
      "finance_tenant_id = ?",
    ];

    const bindings: Array<string | number | null> = [
      filters.tenantId,
      filters.financeTenantId,
    ];

    if (filters.organizationId) {
      where.push("organization_id = ?");
      bindings.push(filters.organizationId);
    }

    if (filters.mappingType) {
      where.push("mapping_type = ?");
      bindings.push(filters.mappingType);
    }

    if (filters.enabled !== undefined) {
      where.push("enabled = ?");
      bindings.push(this.boolToInt(filters.enabled));
    }

    if (filters.paymentNatureCode) {
      where.push("payment_nature_code = ?");
      bindings.push(filters.paymentNatureCode);
    }

    if (filters.withholdingCode) {
      where.push("withholding_code = ?");
      bindings.push(filters.withholdingCode);
    }

    const rows =
      await this.all<Record<string, unknown>>(
        `
        SELECT *
        FROM finance_direct_tax_mappings
        WHERE ${where.join(" AND ")}
        ORDER BY
          priority ASC,
          confidence DESC,
          mapping_name ASC
        `,
        bindings,
      );

    return rows.map((row) =>
      this.mapRow(row),
    );
  }
}