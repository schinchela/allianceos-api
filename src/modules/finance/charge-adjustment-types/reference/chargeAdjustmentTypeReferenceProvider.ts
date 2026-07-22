import type { D1Database } from "@cloudflare/workers-types";
import type { ReferenceItem } from "../../../core/reference/entities/reference.entity";
import type { ReferenceProvider } from "../../../core/reference/services/referenceProviderRegistry";

export function createFinanceChargeAdjustmentTypeReferenceProvider(
  db: D1Database,
): ReferenceProvider {
  return {
    key: "finance.charge-adjustment-type",
    label: "Finance Charge / Adjustment Type",
    description: "Search active Finance charge and adjustment types.",
    engineKey: "finance.charge-adjustment-types",
    canCreate: true,
    createRoute: "/finance/charge-adjustment-types",
    async search(
      tenantId: string,
      query: string,
      limit: number,
    ): Promise<ReferenceItem[]> {
      const search = `%${query.trim().toUpperCase()}%`;
      const safeLimit = Math.min(Math.max(Number.isInteger(limit) ? limit : 20, 1), 50);
      const result = await db.prepare(
        `SELECT cat.id, cat.code, cat.name, cat.effect, cat.calculation_basis,
                cat.organization_id
         FROM finance_charge_adjustment_types cat
         JOIN finance_tenants ft ON ft.id = cat.finance_tenant_id
         WHERE ft.tenant_code = ?
           AND cat.status = 'ACTIVE'
           AND cat.deleted_at IS NULL
           AND (
             cat.code LIKE ? OR upper(cat.name) LIKE ? OR cat.effect LIKE ?
           )
         ORDER BY cat.name, cat.code
         LIMIT ?`,
      ).bind(
        tenantId.trim().toUpperCase(),
        search,
        search,
        search,
        safeLimit,
      ).all<{
        id: string;
        code: string;
        name: string;
        effect: string;
        calculation_basis: string;
        organization_id: string;
      }>();
      return (result.results ?? []).map((row) => ({
        id: row.id,
        title: row.name,
        subtitle: row.code,
        badge: row.effect,
        metadata: {
          code: row.code,
          effect: row.effect,
          calculationBasis: row.calculation_basis,
          organizationId: row.organization_id,
        },
      }));
    },
    async getById(tenantId: string, id: string): Promise<ReferenceItem | null> {
      const row = await db.prepare(
        `SELECT cat.id, cat.code, cat.name, cat.effect, cat.calculation_basis,
                cat.organization_id
         FROM finance_charge_adjustment_types cat
         JOIN finance_tenants ft ON ft.id = cat.finance_tenant_id
         WHERE ft.tenant_code = ?
           AND cat.id = ?
           AND cat.status = 'ACTIVE'
           AND cat.deleted_at IS NULL
         LIMIT 1`,
      ).bind(
        tenantId.trim().toUpperCase(),
        id,
      ).first<{
        id: string;
        code: string;
        name: string;
        effect: string;
        calculation_basis: string;
        organization_id: string;
      }>();
      return row
        ? {
            id: row.id,
            title: row.name,
            subtitle: row.code,
            badge: row.effect,
            metadata: {
              code: row.code,
              effect: row.effect,
              calculationBasis: row.calculation_basis,
              organizationId: row.organization_id,
            },
          }
        : null;
    },
  };
}
