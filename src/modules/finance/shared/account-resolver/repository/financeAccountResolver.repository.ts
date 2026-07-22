import {
  BaseFinanceRepository,
  type FinanceD1Database,
} from "../../base/BaseFinanceRepository";

export interface ResolvedFinanceAccount {
  id: string;
  accountCode: string | null;
  accountName: string;
  accountType: string;
}

interface FinanceAccountRow {
  id: string;
  account_code: string | null;
  account_name: string;
  account_type: string;
}

export class FinanceAccountResolverRepository extends BaseFinanceRepository {
  constructor(db: FinanceD1Database) {
    super(db);
  }

  async findById(params: {
    financeTenantId: string;
    organizationId: string;
    accountId: string;
  }): Promise<ResolvedFinanceAccount | null> {
    const row = await this.first<FinanceAccountRow>(
      `
      SELECT id, account_code, account_name, account_type
      FROM finance_accounts
      WHERE finance_tenant_id = ?
        AND organization_id = ?
        AND id = ?
      LIMIT 1
      `,
      [params.financeTenantId, params.organizationId, params.accountId],
    );

    return row ? this.map(row) : null;
  }

  async findByNameLike(params: {
    financeTenantId: string;
    organizationId: string;
    names: string[];
  }): Promise<ResolvedFinanceAccount | null> {
    for (const name of params.names) {
      const row = await this.first<FinanceAccountRow>(
        `
        SELECT id, account_code, account_name, account_type
        FROM finance_accounts
        WHERE finance_tenant_id = ?
          AND organization_id = ?
          AND LOWER(account_name) LIKE LOWER(?)
        ORDER BY account_code ASC
        LIMIT 1
        `,
        [
          params.financeTenantId,
          params.organizationId,
          `%${name}%`,
        ],
      );

      if (row) {
        return this.map(row);
      }
    }

    return null;
  }

  private map(row: FinanceAccountRow): ResolvedFinanceAccount {
    return {
      id: row.id,
      accountCode: row.account_code,
      accountName: row.account_name,
      accountType: row.account_type,
    };
  }
}