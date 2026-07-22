import { BaseFinanceRepository } from "../../shared/base/BaseFinanceRepository";
import {
  mapFinanceAccountRow,
  type FinanceAccountEntity,
  type FinanceAccountRow,
} from "../entities/financeAccount.entity";
import {
  mapFinanceAccountGroupRow,
  type FinanceAccountGroupEntity,
  type FinanceAccountGroupRow,
} from "../entities/financeAccountGroup.entity";
import type {
  FinanceAccountType,
  FinanceD1Database,
  FinanceNaturalBalance,
  FinanceRecordStatus,
} from "../types/chartOfAccounts.types";

interface CountRow {
  count: number;
}

interface IdRow {
  id: string;
}

export class ChartOfAccountsRepository extends BaseFinanceRepository {
  constructor(db: FinanceD1Database) {
    super(db);
  }

  async findFinanceTenantByCodePublic(
    tenantCode: string,
  ): Promise<{
    id: string;
    status: string;
  } | null> {
    const tenant =
      await this.findFinanceTenantByCode(
        tenantCode,
      );

    return tenant
      ? {
          id: tenant.financeTenantId,
          status: tenant.status,
        }
      : null;
  }

  async findOrganizationByIdPublic(
    financeTenantId: string,
    organizationId: string,
  ): Promise<{
    id: string;
    status: string;
  } | null> {
    const organization =
      await this.findOrganization(
        financeTenantId,
        organizationId,
      );

    return organization
      ? {
          id: organization.organizationId,
          status: organization.status,
        }
      : null;
  }

  async listGroups(
    financeTenantId: string,
    organizationId: string,
  ): Promise<
    FinanceAccountGroupEntity[]
  > {
    const rows =
      await this.all<FinanceAccountGroupRow>(
        `SELECT *
         FROM finance_account_groups
         WHERE finance_tenant_id = ?
           AND organization_id = ?
           AND deleted_at IS NULL
         ORDER BY
           level ASC,
           display_order ASC,
           group_code ASC`,
        [
          financeTenantId,
          organizationId,
        ],
      );

    return rows.map(
      mapFinanceAccountGroupRow,
    );
  }

  async findGroupById(
    financeTenantId: string,
    organizationId: string,
    groupId: string,
  ): Promise<
    FinanceAccountGroupEntity | null
  > {
    const row =
      await this.first<FinanceAccountGroupRow>(
        `SELECT *
         FROM finance_account_groups
         WHERE finance_tenant_id = ?
           AND organization_id = ?
           AND id = ?
           AND deleted_at IS NULL`,
        [
          financeTenantId,
          organizationId,
          groupId,
        ],
      );

    return row
      ? mapFinanceAccountGroupRow(row)
      : null;
  }

  async findGroupByCode(
    financeTenantId: string,
    organizationId: string,
    groupCode: string,
  ): Promise<
    FinanceAccountGroupEntity | null
  > {
    const row =
      await this.first<FinanceAccountGroupRow>(
        `SELECT *
         FROM finance_account_groups
         WHERE finance_tenant_id = ?
           AND organization_id = ?
           AND group_code = ?
           AND deleted_at IS NULL`,
        [
          financeTenantId,
          organizationId,
          this.normalizeCode(groupCode),
        ],
      );

    return row
      ? mapFinanceAccountGroupRow(row)
      : null;
  }

  async createGroup(record: {
    id: string;
    financeTenantId: string;
    organizationId: string;
    parentGroupId: string | null;
    groupCode: string;
    groupName: string;
    groupType: FinanceAccountType;
    naturalBalance: FinanceNaturalBalance;
    level: number;
    displayOrder: number;
    isSystem: boolean;
    userId: string | null;
    now: string;
  }): Promise<FinanceAccountGroupEntity> {
    await this.run(
      `INSERT INTO finance_account_groups (
        id,
        finance_tenant_id,
        organization_id,
        parent_group_id,
        group_code,
        group_name,
        group_type,
        natural_balance,
        level,
        display_order,
        is_system,
        status,
        created_at,
        created_by,
        updated_at,
        updated_by,
        version
      ) VALUES (
        ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
        'ACTIVE',
        ?, ?, ?, ?, 1
      )`,
      [
        record.id,
        record.financeTenantId,
        record.organizationId,
        record.parentGroupId,
        this.normalizeCode(
          record.groupCode,
        ),
        record.groupName,
        record.groupType,
        record.naturalBalance,
        record.level,
        record.displayOrder,
        this.boolToInt(
          record.isSystem,
        ),
        record.now,
        record.userId,
        record.now,
        record.userId,
      ],
    );

    const created =
      await this.findGroupById(
        record.financeTenantId,
        record.organizationId,
        record.id,
      );

    return this.ensureFound(
      created,
      "Unable to read created account group.",
    );
  }

  async updateGroup(record: {
    id: string;
    financeTenantId: string;
    organizationId: string;
    parentGroupId?: string | null;
    groupCode?: string;
    groupName?: string;
    groupType?: FinanceAccountType;
    naturalBalance?: FinanceNaturalBalance;
    level?: number | null;
    displayOrder?: number | null;
    isSystem?: boolean;
    status?: FinanceRecordStatus;
    userId: string | null;
    now: string;
  }): Promise<FinanceAccountGroupEntity> {
    const current = this.ensureFound(
      await this.findGroupById(
        record.financeTenantId,
        record.organizationId,
        record.id,
      ),
      "Account group not found.",
    );

    await this.run(
      `UPDATE finance_account_groups
       SET parent_group_id = ?,
           group_code = ?,
           group_name = ?,
           group_type = ?,
           natural_balance = ?,
           level = ?,
           display_order = ?,
           is_system = ?,
           status = ?,
           updated_at = ?,
           updated_by = ?,
           version = version + 1
       WHERE finance_tenant_id = ?
         AND organization_id = ?
         AND id = ?
         AND deleted_at IS NULL`,
      [
        record.parentGroupId ===
        undefined
          ? current.parentGroupId
          : record.parentGroupId,
        record.groupCode === undefined
          ? current.groupCode
          : this.normalizeCode(
              record.groupCode,
            ),
        record.groupName ??
          current.groupName,
        record.groupType ??
          current.groupType,
        record.naturalBalance ??
          current.naturalBalance,
        record.level ??
          current.level,
        record.displayOrder ??
          current.displayOrder,
        record.isSystem === undefined
          ? this.boolToInt(
              current.isSystem,
            )
          : this.boolToInt(
              record.isSystem,
            ),
        record.status ??
          current.status,
        record.now,
        record.userId,
        record.financeTenantId,
        record.organizationId,
        record.id,
      ],
    );

    const updated =
      await this.findGroupById(
        record.financeTenantId,
        record.organizationId,
        record.id,
      );

    return this.ensureFound(
      updated,
      "Unable to read updated account group.",
    );
  }

  async updateGroupLevel(
    record: {
      financeTenantId: string;
      organizationId: string;
      groupId: string;
      level: number;
      userId: string | null;
      now: string;
    },
  ): Promise<void> {
    await this.run(
      `UPDATE finance_account_groups
       SET level = ?,
           updated_at = ?,
           updated_by = ?,
           version = version + 1
       WHERE finance_tenant_id = ?
         AND organization_id = ?
         AND id = ?
         AND deleted_at IS NULL`,
      [
        record.level,
        record.now,
        record.userId,
        record.financeTenantId,
        record.organizationId,
        record.groupId,
      ],
    );
  }

  async updateDescendantGroupLevels(
    record: {
      financeTenantId: string;
      organizationId: string;
      groupId: string;
      levelDelta: number;
      userId: string | null;
      now: string;
    },
  ): Promise<void> {
    if (record.levelDelta === 0) {
      return;
    }

    await this.run(
      `WITH RECURSIVE descendants(id) AS (
         SELECT id
         FROM finance_account_groups
         WHERE finance_tenant_id = ?
           AND organization_id = ?
           AND parent_group_id = ?
           AND deleted_at IS NULL

         UNION ALL

         SELECT child.id
         FROM finance_account_groups child
         INNER JOIN descendants parent
           ON child.parent_group_id = parent.id
         WHERE child.finance_tenant_id = ?
           AND child.organization_id = ?
           AND child.deleted_at IS NULL
       )
       UPDATE finance_account_groups
       SET level = level + ?,
           updated_at = ?,
           updated_by = ?,
           version = version + 1
       WHERE finance_tenant_id = ?
         AND organization_id = ?
         AND id IN (
           SELECT id
           FROM descendants
         )
         AND deleted_at IS NULL`,
      [
        record.financeTenantId,
        record.organizationId,
        record.groupId,
        record.financeTenantId,
        record.organizationId,
        record.levelDelta,
        record.now,
        record.userId,
        record.financeTenantId,
        record.organizationId,
      ],
    );
  }

  async softDeleteGroup(record: {
    financeTenantId: string;
    organizationId: string;
    groupId: string;
    userId: string | null;
    now: string;
  }): Promise<void> {
    await this.softDelete({
      tableName:
        "finance_account_groups",
      id: record.groupId,
      financeTenantId:
        record.financeTenantId,
      organizationId:
        record.organizationId,
      userId: record.userId,
      now: record.now,
    });
  }

  async countChildGroups(
    financeTenantId: string,
    organizationId: string,
    parentGroupId: string,
  ): Promise<number> {
    const row =
      await this.first<CountRow>(
        `SELECT COUNT(*) AS count
         FROM finance_account_groups
         WHERE finance_tenant_id = ?
           AND organization_id = ?
           AND parent_group_id = ?
           AND deleted_at IS NULL`,
        [
          financeTenantId,
          organizationId,
          parentGroupId,
        ],
      );

    return row?.count ?? 0;
  }

  async countDescendantGroups(
    financeTenantId: string,
    organizationId: string,
    groupId: string,
  ): Promise<number> {
    const row =
      await this.first<CountRow>(
        `WITH RECURSIVE descendants(id) AS (
           SELECT id
           FROM finance_account_groups
           WHERE finance_tenant_id = ?
             AND organization_id = ?
             AND parent_group_id = ?
             AND deleted_at IS NULL

           UNION ALL

           SELECT child.id
           FROM finance_account_groups child
           INNER JOIN descendants parent
             ON child.parent_group_id =
                parent.id
           WHERE child.finance_tenant_id = ?
             AND child.organization_id = ?
             AND child.deleted_at IS NULL
         )
         SELECT COUNT(*) AS count
         FROM descendants`,
        [
          financeTenantId,
          organizationId,
          groupId,
          financeTenantId,
          organizationId,
        ],
      );

    return row?.count ?? 0;
  }

  async listDescendantGroupIds(
    financeTenantId: string,
    organizationId: string,
    groupId: string,
  ): Promise<string[]> {
    const rows =
      await this.all<IdRow>(
        `WITH RECURSIVE descendants(id) AS (
           SELECT id
           FROM finance_account_groups
           WHERE finance_tenant_id = ?
             AND organization_id = ?
             AND parent_group_id = ?
             AND deleted_at IS NULL

           UNION ALL

           SELECT child.id
           FROM finance_account_groups child
           INNER JOIN descendants parent
             ON child.parent_group_id =
                parent.id
           WHERE child.finance_tenant_id = ?
             AND child.organization_id = ?
             AND child.deleted_at IS NULL
         )
         SELECT id
         FROM descendants`,
        [
          financeTenantId,
          organizationId,
          groupId,
          financeTenantId,
          organizationId,
        ],
      );

    return rows.map(
      (row) => row.id,
    );
  }

  async isGroupDescendantOf(
    financeTenantId: string,
    organizationId: string,
    candidateGroupId: string,
    ancestorGroupId: string,
  ): Promise<boolean> {
    const row =
      await this.first<IdRow>(
        `WITH RECURSIVE descendants(id) AS (
           SELECT id
           FROM finance_account_groups
           WHERE finance_tenant_id = ?
             AND organization_id = ?
             AND parent_group_id = ?
             AND deleted_at IS NULL

           UNION ALL

           SELECT child.id
           FROM finance_account_groups child
           INNER JOIN descendants parent
             ON child.parent_group_id =
                parent.id
           WHERE child.finance_tenant_id = ?
             AND child.organization_id = ?
             AND child.deleted_at IS NULL
         )
         SELECT id
         FROM descendants
         WHERE id = ?
         LIMIT 1`,
        [
          financeTenantId,
          organizationId,
          ancestorGroupId,
          financeTenantId,
          organizationId,
          candidateGroupId,
        ],
      );

    return Boolean(row);
  }

  async countAccountsInGroup(
    financeTenantId: string,
    organizationId: string,
    groupId: string,
  ): Promise<number> {
    const row =
      await this.first<CountRow>(
        `SELECT COUNT(*) AS count
         FROM finance_accounts
         WHERE finance_tenant_id = ?
           AND organization_id = ?
           AND group_id = ?
           AND deleted_at IS NULL`,
        [
          financeTenantId,
          organizationId,
          groupId,
        ],
      );

    return row?.count ?? 0;
  }

  async countAccountsInGroupTree(
    financeTenantId: string,
    organizationId: string,
    groupId: string,
  ): Promise<number> {
    const row =
      await this.first<CountRow>(
        `WITH RECURSIVE group_tree(id) AS (
           SELECT id
           FROM finance_account_groups
           WHERE finance_tenant_id = ?
             AND organization_id = ?
             AND id = ?
             AND deleted_at IS NULL

           UNION ALL

           SELECT child.id
           FROM finance_account_groups child
           INNER JOIN group_tree parent
             ON child.parent_group_id =
                parent.id
           WHERE child.finance_tenant_id = ?
             AND child.organization_id = ?
             AND child.deleted_at IS NULL
         )
         SELECT COUNT(*) AS count
         FROM finance_accounts
         WHERE finance_tenant_id = ?
           AND organization_id = ?
           AND group_id IN (
             SELECT id
             FROM group_tree
           )
           AND deleted_at IS NULL`,
        [
          financeTenantId,
          organizationId,
          groupId,
          financeTenantId,
          organizationId,
          financeTenantId,
          organizationId,
        ],
      );

    return row?.count ?? 0;
  }

  async listAccounts(
    financeTenantId: string,
    organizationId: string,
  ): Promise<FinanceAccountEntity[]> {
    const rows =
      await this.all<FinanceAccountRow>(
        `SELECT *
         FROM finance_accounts
         WHERE finance_tenant_id = ?
           AND organization_id = ?
           AND deleted_at IS NULL
         ORDER BY account_code ASC`,
        [
          financeTenantId,
          organizationId,
        ],
      );

    return rows.map(
      mapFinanceAccountRow,
    );
  }

  async findAccountById(
    financeTenantId: string,
    organizationId: string,
    accountId: string,
  ): Promise<
    FinanceAccountEntity | null
  > {
    const row =
      await this.first<FinanceAccountRow>(
        `SELECT *
         FROM finance_accounts
         WHERE finance_tenant_id = ?
           AND organization_id = ?
           AND id = ?
           AND deleted_at IS NULL`,
        [
          financeTenantId,
          organizationId,
          accountId,
        ],
      );

    return row
      ? mapFinanceAccountRow(row)
      : null;
  }

  async findAccountByCode(
    financeTenantId: string,
    organizationId: string,
    accountCode: string,
  ): Promise<
    FinanceAccountEntity | null
  > {
    const row =
      await this.first<FinanceAccountRow>(
        `SELECT *
         FROM finance_accounts
         WHERE finance_tenant_id = ?
           AND organization_id = ?
           AND account_code = ?
           AND deleted_at IS NULL`,
        [
          financeTenantId,
          organizationId,
          this.normalizeCode(
            accountCode,
          ),
        ],
      );

    return row
      ? mapFinanceAccountRow(row)
      : null;
  }

  async createAccount(record: {
    id: string;
    financeTenantId: string;
    organizationId: string;
    groupId: string;
    parentAccountId: string | null;
    accountCode: string;
    accountName: string;
    shortName: string | null;
    accountType: FinanceAccountType;
    naturalBalance: FinanceNaturalBalance;
    postingAllowed: boolean;
    controlAccount: boolean;
    reconciliationRequired: boolean;
    cashAccount: boolean;
    bankAccount: boolean;
    openingBalance: number;
    openingBalanceType: FinanceNaturalBalance;
    isSystem: boolean;
    userId: string | null;
    now: string;
  }): Promise<FinanceAccountEntity> {
    await this.run(
      `INSERT INTO finance_accounts (
        id,
        finance_tenant_id,
        organization_id,
        group_id,
        parent_account_id,
        account_code,
        account_name,
        short_name,
        account_type,
        natural_balance,
        posting_allowed,
        control_account,
        reconciliation_required,
        cash_account,
        bank_account,
        opening_balance,
        opening_balance_type,
        is_system,
        status,
        created_at,
        created_by,
        updated_at,
        updated_by,
        version
      ) VALUES (
        ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?, ?,
        'ACTIVE',
        ?, ?, ?, ?, 1
      )`,
      [
        record.id,
        record.financeTenantId,
        record.organizationId,
        record.groupId,
        record.parentAccountId,
        this.normalizeCode(
          record.accountCode,
        ),
        record.accountName,
        record.shortName,
        record.accountType,
        record.naturalBalance,
        this.boolToInt(
          record.postingAllowed,
        ),
        this.boolToInt(
          record.controlAccount,
        ),
        this.boolToInt(
          record.reconciliationRequired,
        ),
        this.boolToInt(
          record.cashAccount,
        ),
        this.boolToInt(
          record.bankAccount,
        ),
        record.openingBalance,
        record.openingBalanceType,
        this.boolToInt(
          record.isSystem,
        ),
        record.now,
        record.userId,
        record.now,
        record.userId,
      ],
    );

    const created =
      await this.findAccountById(
        record.financeTenantId,
        record.organizationId,
        record.id,
      );

    return this.ensureFound(
      created,
      "Unable to read created account.",
    );
  }

  async updateAccount(record: {
    id: string;
    financeTenantId: string;
    organizationId: string;
    groupId?: string;
    parentAccountId?: string | null;
    accountCode?: string;
    accountName?: string;
    shortName?: string | null;
    accountType?: FinanceAccountType;
    naturalBalance?: FinanceNaturalBalance;
    postingAllowed?: boolean;
    controlAccount?: boolean;
    reconciliationRequired?: boolean;
    cashAccount?: boolean;
    bankAccount?: boolean;
    openingBalance?: number | null;
    openingBalanceType?:
      | FinanceNaturalBalance
      | null;
    isSystem?: boolean;
    status?: FinanceRecordStatus;
    userId: string | null;
    now: string;
  }): Promise<FinanceAccountEntity> {
    const current = this.ensureFound(
      await this.findAccountById(
        record.financeTenantId,
        record.organizationId,
        record.id,
      ),
      "Account not found.",
    );

    await this.run(
      `UPDATE finance_accounts
       SET group_id = ?,
           parent_account_id = ?,
           account_code = ?,
           account_name = ?,
           short_name = ?,
           account_type = ?,
           natural_balance = ?,
           posting_allowed = ?,
           control_account = ?,
           reconciliation_required = ?,
           cash_account = ?,
           bank_account = ?,
           opening_balance = ?,
           opening_balance_type = ?,
           is_system = ?,
           status = ?,
           updated_at = ?,
           updated_by = ?,
           version = version + 1
       WHERE finance_tenant_id = ?
         AND organization_id = ?
         AND id = ?
         AND deleted_at IS NULL`,
      [
        record.groupId ??
          current.groupId,
        record.parentAccountId ===
        undefined
          ? current.parentAccountId
          : record.parentAccountId,
        record.accountCode === undefined
          ? current.accountCode
          : this.normalizeCode(
              record.accountCode,
            ),
        record.accountName ??
          current.accountName,
        record.shortName === undefined
          ? current.shortName
          : record.shortName,
        record.accountType ??
          current.accountType,
        record.naturalBalance ??
          current.naturalBalance,
        record.postingAllowed ===
        undefined
          ? this.boolToInt(
              current.postingAllowed,
            )
          : this.boolToInt(
              record.postingAllowed,
            ),
        record.controlAccount ===
        undefined
          ? this.boolToInt(
              current.controlAccount,
            )
          : this.boolToInt(
              record.controlAccount,
            ),
        record.reconciliationRequired ===
        undefined
          ? this.boolToInt(
              current.reconciliationRequired,
            )
          : this.boolToInt(
              record.reconciliationRequired,
            ),
        record.cashAccount === undefined
          ? this.boolToInt(
              current.cashAccount,
            )
          : this.boolToInt(
              record.cashAccount,
            ),
        record.bankAccount === undefined
          ? this.boolToInt(
              current.bankAccount,
            )
          : this.boolToInt(
              record.bankAccount,
            ),
        record.openingBalance ??
          current.openingBalance,
        record.openingBalanceType ??
          current.openingBalanceType,
        record.isSystem === undefined
          ? this.boolToInt(
              current.isSystem,
            )
          : this.boolToInt(
              record.isSystem,
            ),
        record.status ??
          current.status,
        record.now,
        record.userId,
        record.financeTenantId,
        record.organizationId,
        record.id,
      ],
    );

    const updated =
      await this.findAccountById(
        record.financeTenantId,
        record.organizationId,
        record.id,
      );

    return this.ensureFound(
      updated,
      "Unable to read updated account.",
    );
  }

  async softDeleteAccount(record: {
    financeTenantId: string;
    organizationId: string;
    accountId: string;
    userId: string | null;
    now: string;
  }): Promise<void> {
    await this.softDelete({
      tableName:
        "finance_accounts",
      id: record.accountId,
      financeTenantId:
        record.financeTenantId,
      organizationId:
        record.organizationId,
      userId: record.userId,
      now: record.now,
    });
  }

  async countChildAccounts(
    financeTenantId: string,
    organizationId: string,
    parentAccountId: string,
  ): Promise<number> {
    const row =
      await this.first<CountRow>(
        `SELECT COUNT(*) AS count
         FROM finance_accounts
         WHERE finance_tenant_id = ?
           AND organization_id = ?
           AND parent_account_id = ?
           AND deleted_at IS NULL`,
        [
          financeTenantId,
          organizationId,
          parentAccountId,
        ],
      );

    return row?.count ?? 0;
  }

  async countDescendantAccounts(
    financeTenantId: string,
    organizationId: string,
    accountId: string,
  ): Promise<number> {
    const row =
      await this.first<CountRow>(
        `WITH RECURSIVE descendants(id) AS (
           SELECT id
           FROM finance_accounts
           WHERE finance_tenant_id = ?
             AND organization_id = ?
             AND parent_account_id = ?
             AND deleted_at IS NULL

           UNION ALL

           SELECT child.id
           FROM finance_accounts child
           INNER JOIN descendants parent
             ON child.parent_account_id =
                parent.id
           WHERE child.finance_tenant_id = ?
             AND child.organization_id = ?
             AND child.deleted_at IS NULL
         )
         SELECT COUNT(*) AS count
         FROM descendants`,
        [
          financeTenantId,
          organizationId,
          accountId,
          financeTenantId,
          organizationId,
        ],
      );

    return row?.count ?? 0;
  }

  async listDescendantAccountIds(
    financeTenantId: string,
    organizationId: string,
    accountId: string,
  ): Promise<string[]> {
    const rows =
      await this.all<IdRow>(
        `WITH RECURSIVE descendants(id) AS (
           SELECT id
           FROM finance_accounts
           WHERE finance_tenant_id = ?
             AND organization_id = ?
             AND parent_account_id = ?
             AND deleted_at IS NULL

           UNION ALL

           SELECT child.id
           FROM finance_accounts child
           INNER JOIN descendants parent
             ON child.parent_account_id =
                parent.id
           WHERE child.finance_tenant_id = ?
             AND child.organization_id = ?
             AND child.deleted_at IS NULL
         )
         SELECT id
         FROM descendants`,
        [
          financeTenantId,
          organizationId,
          accountId,
          financeTenantId,
          organizationId,
        ],
      );

    return rows.map(
      (row) => row.id,
    );
  }

  async isAccountDescendantOf(
    financeTenantId: string,
    organizationId: string,
    candidateAccountId: string,
    ancestorAccountId: string,
  ): Promise<boolean> {
    const row =
      await this.first<IdRow>(
        `WITH RECURSIVE descendants(id) AS (
           SELECT id
           FROM finance_accounts
           WHERE finance_tenant_id = ?
             AND organization_id = ?
             AND parent_account_id = ?
             AND deleted_at IS NULL

           UNION ALL

           SELECT child.id
           FROM finance_accounts child
           INNER JOIN descendants parent
             ON child.parent_account_id =
                parent.id
           WHERE child.finance_tenant_id = ?
             AND child.organization_id = ?
             AND child.deleted_at IS NULL
         )
         SELECT id
         FROM descendants
         WHERE id = ?
         LIMIT 1`,
        [
          financeTenantId,
          organizationId,
          ancestorAccountId,
          financeTenantId,
          organizationId,
          candidateAccountId,
        ],
      );

    return Boolean(row);
  }
}