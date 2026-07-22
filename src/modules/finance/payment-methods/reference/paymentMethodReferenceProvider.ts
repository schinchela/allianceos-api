import type {
  D1Database,
} from "@cloudflare/workers-types";

import type {
  ReferenceItem,
} from "../../../core/reference/entities/reference.entity";

import type {
  ReferenceProvider,
} from "../../../core/reference/services/referenceProviderRegistry";

export function createFinancePaymentMethodReferenceProvider(
  db: D1Database,
): ReferenceProvider {
  return {
    key: "finance.payment-method",
    label: "Finance Payment Method",
    description:
      "Search active Finance payment methods.",
    engineKey: "finance.payment-methods",
    canCreate: true,
    createRoute: "/finance/payment-methods",

    async search(
      tenantId: string,
      query: string,
      limit: number,
    ): Promise<ReferenceItem[]> {
      const normalizedTenant =
        tenantId.trim().toUpperCase();

      const search =
        `%${query.trim().toUpperCase()}%`;

      const safeLimit = Math.min(
        Math.max(
          Number.isInteger(limit)
            ? limit
            : 20,
          1,
        ),
        50,
      );

      const result = await db
        .prepare(
          `SELECT
             pm.id,
             pm.code,
             pm.name,
             pm.method_family,
             pm.direction,
             pm.cash_equivalent,
             pm.organization_id
           FROM finance_payment_methods pm
           JOIN finance_tenants ft
             ON ft.id = pm.finance_tenant_id
           WHERE ft.tenant_code = ?
             AND pm.status = 'ACTIVE'
             AND pm.deleted_at IS NULL
             AND (
               pm.code LIKE ?
               OR upper(pm.name) LIKE ?
               OR pm.method_family LIKE ?
             )
           ORDER BY pm.name ASC, pm.code ASC
           LIMIT ?`,
        )
        .bind(
          normalizedTenant,
          search,
          search,
          search,
          safeLimit,
        )
        .all<{
          id: string;
          code: string;
          name: string;
          method_family: string;
          direction: string;
          cash_equivalent: number;
          organization_id: string;
        }>();

      return (result.results ?? []).map(
        (row) => ({
          id: row.id,
          title: row.name,
          subtitle: row.code,
          badge: row.method_family,
          metadata: {
            code: row.code,
            methodFamily:
              row.method_family,
            direction: row.direction,
            cashEquivalent:
              row.cash_equivalent === 1,
            organizationId:
              row.organization_id,
          },
        }),
      );
    },

    async getById(
      tenantId: string,
      id: string,
    ): Promise<ReferenceItem | null> {
      const row = await db
        .prepare(
          `SELECT
             pm.id,
             pm.code,
             pm.name,
             pm.method_family,
             pm.direction,
             pm.cash_equivalent,
             pm.organization_id
           FROM finance_payment_methods pm
           JOIN finance_tenants ft
             ON ft.id = pm.finance_tenant_id
           WHERE ft.tenant_code = ?
             AND pm.id = ?
             AND pm.status = 'ACTIVE'
             AND pm.deleted_at IS NULL
           LIMIT 1`,
        )
        .bind(
          tenantId.trim().toUpperCase(),
          id,
        )
        .first<{
          id: string;
          code: string;
          name: string;
          method_family: string;
          direction: string;
          cash_equivalent: number;
          organization_id: string;
        }>();

      return row
        ? {
            id: row.id,
            title: row.name,
            subtitle: row.code,
            badge: row.method_family,
            metadata: {
              code: row.code,
              methodFamily:
                row.method_family,
              direction: row.direction,
              cashEquivalent:
                row.cash_equivalent === 1,
              organizationId:
                row.organization_id,
            },
          }
        : null;
    },
  };
}
