import type { D1Database } from "@cloudflare/workers-types";

import type {
  ReferenceItem,
  ReferenceProvider,
} from "../../../sdk/platform-sdk/reference";

interface LedgerLookupRow {
  id: string;
  account_code: string;
  account_name: string;
  short_name: string | null;
  account_type: string;
}

export function createLedgerReferenceProvider(
  db: D1Database,
): ReferenceProvider {
  return {
    manifest: {
      key: "ledger",
      label: "Ledger",
      description: "Reference Provider for Finance Ledger.",
      engineKey: "finance",
      canCreate: true,
      createRoute: "/finance/chart-of-accounts/accounts",
    },

    async search({ tenantId, query, limit = 20 }): Promise<ReferenceItem[]> {
      const search = `%${query.trim()}%`;

      const result = await db
        .prepare(
          `
          SELECT
            id,
            account_code,
            account_name,
            short_name,
            account_type
          FROM finance_accounts
          WHERE finance_tenant_id = ?
            AND deleted_at IS NULL
            AND status = 'ACTIVE'
            AND (
                 account_code LIKE ?
              OR account_name LIKE ?
              OR short_name LIKE ?
            )
          ORDER BY account_code
          LIMIT ?
          `,
        )
        .bind(tenantId, search, search, search, limit)
        .all<LedgerLookupRow>();

      return (result.results ?? []).map((ledger) => ({
        id: ledger.id,
        title: ledger.account_name,
        subtitle: ledger.account_code,
        badge: ledger.account_type,
        metadata: {
          shortName: ledger.short_name,
        },
      }));
    },

    async getById(
      tenantId: string,
      id: string,
    ): Promise<ReferenceItem | null> {
      const ledger = await db
        .prepare(
          `
          SELECT
            id,
            account_code,
            account_name,
            short_name,
            account_type
          FROM finance_accounts
          WHERE finance_tenant_id = ?
            AND id = ?
            AND deleted_at IS NULL
          `,
        )
        .bind(tenantId, id)
        .first<LedgerLookupRow>();

      if (!ledger) return null;

      return {
        id: ledger.id,
        title: ledger.account_name,
        subtitle: ledger.account_code,
        badge: ledger.account_type,
        metadata: {
          shortName: ledger.short_name,
        },
      };
    },
  };
}