import { BaseFinanceRepository } from "../../shared/base/BaseFinanceRepository";
import { FinanceId } from "../../shared/ids/FinanceId";
import type {
  FinanceSeeder,
  FinanceSeederContext,
  FinanceSeederResult,
} from "./financeSeeder.types";
import { emptySeederResult } from "./financeSeeder.types";

type AccountType = "ASSET" | "LIABILITY" | "EQUITY" | "INCOME" | "EXPENSE";
type NaturalBalance = "DEBIT" | "CREDIT";

interface DefaultAccountGroupDefinition {
  groupCode: string;
  groupName: string;
  groupType: AccountType;
  naturalBalance: NaturalBalance;
  parentGroupCode: string | null;
  level: number;
  displayOrder: number;
}

interface DefaultAccountDefinition {
  accountCode: string;
  accountName: string;
  shortName: string | null;
  groupCode: string;
  accountType: AccountType;
  naturalBalance: NaturalBalance;
  postingAllowed: boolean;
  controlAccount: boolean;
  reconciliationRequired: boolean;
  cashAccount: boolean;
  bankAccount: boolean;
  displayOrder: number;
}

const DEFAULT_GROUPS: DefaultAccountGroupDefinition[] = [
  {
    groupCode: "ASSETS",
    groupName: "Assets",
    groupType: "ASSET",
    naturalBalance: "DEBIT",
    parentGroupCode: null,
    level: 1,
    displayOrder: 100,
  },
  {
    groupCode: "CURRENT_ASSETS",
    groupName: "Current Assets",
    groupType: "ASSET",
    naturalBalance: "DEBIT",
    parentGroupCode: "ASSETS",
    level: 2,
    displayOrder: 110,
  },
  {
    groupCode: "BANK_ACCOUNTS",
    groupName: "Bank Accounts",
    groupType: "ASSET",
    naturalBalance: "DEBIT",
    parentGroupCode: "CURRENT_ASSETS",
    level: 3,
    displayOrder: 111,
  },
  {
    groupCode: "CASH_ACCOUNTS",
    groupName: "Cash Accounts",
    groupType: "ASSET",
    naturalBalance: "DEBIT",
    parentGroupCode: "CURRENT_ASSETS",
    level: 3,
    displayOrder: 112,
  },
  {
    groupCode: "RECEIVABLES",
    groupName: "Receivables",
    groupType: "ASSET",
    naturalBalance: "DEBIT",
    parentGroupCode: "CURRENT_ASSETS",
    level: 3,
    displayOrder: 113,
  },
  {
    groupCode: "FIXED_ASSETS",
    groupName: "Fixed Assets",
    groupType: "ASSET",
    naturalBalance: "DEBIT",
    parentGroupCode: "ASSETS",
    level: 2,
    displayOrder: 120,
  },
  {
    groupCode: "LIABILITIES",
    groupName: "Liabilities",
    groupType: "LIABILITY",
    naturalBalance: "CREDIT",
    parentGroupCode: null,
    level: 1,
    displayOrder: 200,
  },
  {
    groupCode: "CURRENT_LIABILITIES",
    groupName: "Current Liabilities",
    groupType: "LIABILITY",
    naturalBalance: "CREDIT",
    parentGroupCode: "LIABILITIES",
    level: 2,
    displayOrder: 210,
  },
  {
    groupCode: "PAYABLES",
    groupName: "Payables",
    groupType: "LIABILITY",
    naturalBalance: "CREDIT",
    parentGroupCode: "CURRENT_LIABILITIES",
    level: 3,
    displayOrder: 211,
  },
  {
    groupCode: "TAX_LIABILITIES",
    groupName: "Tax Liabilities",
    groupType: "LIABILITY",
    naturalBalance: "CREDIT",
    parentGroupCode: "CURRENT_LIABILITIES",
    level: 3,
    displayOrder: 212,
  },
  {
    groupCode: "EQUITY",
    groupName: "Equity",
    groupType: "EQUITY",
    naturalBalance: "CREDIT",
    parentGroupCode: null,
    level: 1,
    displayOrder: 300,
  },
  {
    groupCode: "CAPITAL",
    groupName: "Capital",
    groupType: "EQUITY",
    naturalBalance: "CREDIT",
    parentGroupCode: "EQUITY",
    level: 2,
    displayOrder: 310,
  },
  {
    groupCode: "INCOME",
    groupName: "Income",
    groupType: "INCOME",
    naturalBalance: "CREDIT",
    parentGroupCode: null,
    level: 1,
    displayOrder: 400,
  },
  {
    groupCode: "OPERATING_INCOME",
    groupName: "Operating Income",
    groupType: "INCOME",
    naturalBalance: "CREDIT",
    parentGroupCode: "INCOME",
    level: 2,
    displayOrder: 410,
  },
  {
    groupCode: "OTHER_INCOME",
    groupName: "Other Income",
    groupType: "INCOME",
    naturalBalance: "CREDIT",
    parentGroupCode: "INCOME",
    level: 2,
    displayOrder: 420,
  },
  {
    groupCode: "EXPENSES",
    groupName: "Expenses",
    groupType: "EXPENSE",
    naturalBalance: "DEBIT",
    parentGroupCode: null,
    level: 1,
    displayOrder: 500,
  },
  {
    groupCode: "ADMIN_EXPENSES",
    groupName: "Administrative Expenses",
    groupType: "EXPENSE",
    naturalBalance: "DEBIT",
    parentGroupCode: "EXPENSES",
    level: 2,
    displayOrder: 510,
  },
  {
    groupCode: "PAYROLL_EXPENSES",
    groupName: "Payroll Expenses",
    groupType: "EXPENSE",
    naturalBalance: "DEBIT",
    parentGroupCode: "EXPENSES",
    level: 2,
    displayOrder: 520,
  },
  {
    groupCode: "FINANCE_COSTS",
    groupName: "Finance Costs",
    groupType: "EXPENSE",
    naturalBalance: "DEBIT",
    parentGroupCode: "EXPENSES",
    level: 2,
    displayOrder: 530,
  },
];

const DEFAULT_ACCOUNTS: DefaultAccountDefinition[] = [
  {
    accountCode: "100001",
    accountName: "Cash In Hand",
    shortName: "Cash",
    groupCode: "CASH_ACCOUNTS",
    accountType: "ASSET",
    naturalBalance: "DEBIT",
    postingAllowed: true,
    controlAccount: false,
    reconciliationRequired: false,
    cashAccount: true,
    bankAccount: false,
    displayOrder: 100001,
  },
  {
    accountCode: "100101",
    accountName: "Primary Bank Account",
    shortName: "Primary Bank",
    groupCode: "BANK_ACCOUNTS",
    accountType: "ASSET",
    naturalBalance: "DEBIT",
    postingAllowed: true,
    controlAccount: false,
    reconciliationRequired: true,
    cashAccount: false,
    bankAccount: true,
    displayOrder: 100101,
  },
  {
    accountCode: "110001",
    accountName: "Sundry Debtors",
    shortName: "Debtors",
    groupCode: "RECEIVABLES",
    accountType: "ASSET",
    naturalBalance: "DEBIT",
    postingAllowed: true,
    controlAccount: true,
    reconciliationRequired: false,
    cashAccount: false,
    bankAccount: false,
    displayOrder: 110001,
  },
  {
    accountCode: "120001",
    accountName: "Furniture and Fixtures",
    shortName: "Furniture",
    groupCode: "FIXED_ASSETS",
    accountType: "ASSET",
    naturalBalance: "DEBIT",
    postingAllowed: true,
    controlAccount: false,
    reconciliationRequired: false,
    cashAccount: false,
    bankAccount: false,
    displayOrder: 120001,
  },
  {
    accountCode: "200001",
    accountName: "Sundry Creditors",
    shortName: "Creditors",
    groupCode: "PAYABLES",
    accountType: "LIABILITY",
    naturalBalance: "CREDIT",
    postingAllowed: true,
    controlAccount: true,
    reconciliationRequired: false,
    cashAccount: false,
    bankAccount: false,
    displayOrder: 200001,
  },
  {
    accountCode: "210001",
    accountName: "GST Payable",
    shortName: "GST Payable",
    groupCode: "TAX_LIABILITIES",
    accountType: "LIABILITY",
    naturalBalance: "CREDIT",
    postingAllowed: true,
    controlAccount: true,
    reconciliationRequired: false,
    cashAccount: false,
    bankAccount: false,
    displayOrder: 210001,
  },
  {
    accountCode: "300001",
    accountName: "Capital Account",
    shortName: "Capital",
    groupCode: "CAPITAL",
    accountType: "EQUITY",
    naturalBalance: "CREDIT",
    postingAllowed: true,
    controlAccount: false,
    reconciliationRequired: false,
    cashAccount: false,
    bankAccount: false,
    displayOrder: 300001,
  },
  {
    accountCode: "300101",
    accountName: "Retained Earnings",
    shortName: "Retained Earnings",
    groupCode: "CAPITAL",
    accountType: "EQUITY",
    naturalBalance: "CREDIT",
    postingAllowed: true,
    controlAccount: true,
    reconciliationRequired: false,
    cashAccount: false,
    bankAccount: false,
    displayOrder: 300101,
  },
  {
    accountCode: "400001",
    accountName: "Service Income",
    shortName: "Service Income",
    groupCode: "OPERATING_INCOME",
    accountType: "INCOME",
    naturalBalance: "CREDIT",
    postingAllowed: true,
    controlAccount: false,
    reconciliationRequired: false,
    cashAccount: false,
    bankAccount: false,
    displayOrder: 400001,
  },
  {
    accountCode: "420001",
    accountName: "Interest Income",
    shortName: "Interest Income",
    groupCode: "OTHER_INCOME",
    accountType: "INCOME",
    naturalBalance: "CREDIT",
    postingAllowed: true,
    controlAccount: false,
    reconciliationRequired: false,
    cashAccount: false,
    bankAccount: false,
    displayOrder: 420001,
  },
  {
    accountCode: "500001",
    accountName: "Rent Expense",
    shortName: "Rent",
    groupCode: "ADMIN_EXPENSES",
    accountType: "EXPENSE",
    naturalBalance: "DEBIT",
    postingAllowed: true,
    controlAccount: false,
    reconciliationRequired: false,
    cashAccount: false,
    bankAccount: false,
    displayOrder: 500001,
  },
  {
    accountCode: "500002",
    accountName: "Electricity Expense",
    shortName: "Electricity",
    groupCode: "ADMIN_EXPENSES",
    accountType: "EXPENSE",
    naturalBalance: "DEBIT",
    postingAllowed: true,
    controlAccount: false,
    reconciliationRequired: false,
    cashAccount: false,
    bankAccount: false,
    displayOrder: 500002,
  },
  {
    accountCode: "520001",
    accountName: "Salary Expense",
    shortName: "Salary",
    groupCode: "PAYROLL_EXPENSES",
    accountType: "EXPENSE",
    naturalBalance: "DEBIT",
    postingAllowed: true,
    controlAccount: false,
    reconciliationRequired: false,
    cashAccount: false,
    bankAccount: false,
    displayOrder: 520001,
  },
  {
    accountCode: "530001",
    accountName: "Bank Charges",
    shortName: "Bank Charges",
    groupCode: "FINANCE_COSTS",
    accountType: "EXPENSE",
    naturalBalance: "DEBIT",
    postingAllowed: true,
    controlAccount: false,
    reconciliationRequired: false,
    cashAccount: false,
    bankAccount: false,
    displayOrder: 530001,
  },
];

class DefaultChartOfAccountsSeederRepository extends BaseFinanceRepository {
  constructor(db: D1Database) {
    super(db);
  }

  async findGroup(
    financeTenantId: string,
    organizationId: string,
    groupCode: string,
  ): Promise<{ id: string } | null> {
    return this.first<{ id: string }>(
      `SELECT id
       FROM finance_account_groups
       WHERE finance_tenant_id = ?
         AND organization_id = ?
         AND group_code = ?
         AND deleted_at IS NULL`,
      [financeTenantId, organizationId, this.normalizeCode(groupCode)],
    );
  }

  async findAccount(
    financeTenantId: string,
    organizationId: string,
    accountCode: string,
  ): Promise<{ id: string } | null> {
    return this.first<{ id: string }>(
      `SELECT id
       FROM finance_accounts
       WHERE finance_tenant_id = ?
         AND organization_id = ?
         AND account_code = ?
         AND deleted_at IS NULL`,
      [financeTenantId, organizationId, this.normalizeCode(accountCode)],
    );
  }

  async createGroup(
    context: FinanceSeederContext,
    definition: DefaultAccountGroupDefinition,
    parentGroupId: string | null,
  ): Promise<string> {
    const id = FinanceId.create("fag");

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
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 'ACTIVE', ?, ?, ?, ?, 1)`,
      [
        id,
        context.financeTenantId,
        context.organizationId,
        parentGroupId,
        this.normalizeCode(definition.groupCode),
        definition.groupName,
        definition.groupType,
        definition.naturalBalance,
        definition.level,
        definition.displayOrder,
        context.now,
        context.userId,
        context.now,
        context.userId,
      ],
    );

    return id;
  }

  async createAccount(
    context: FinanceSeederContext,
    definition: DefaultAccountDefinition,
    groupId: string,
  ): Promise<void> {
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
      ) VALUES (?, ?, ?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, 1, 'ACTIVE', ?, ?, ?, ?, 1)`,
      [
        FinanceId.create("fac"),
        context.financeTenantId,
        context.organizationId,
        groupId,
        this.normalizeCode(definition.accountCode),
        definition.accountName,
        definition.shortName,
        definition.accountType,
        definition.naturalBalance,
        this.boolToInt(definition.postingAllowed),
        this.boolToInt(definition.controlAccount),
        this.boolToInt(definition.reconciliationRequired),
        this.boolToInt(definition.cashAccount),
        this.boolToInt(definition.bankAccount),
        definition.naturalBalance,
        context.now,
        context.userId,
        context.now,
        context.userId,
      ],
    );
  }
}

export class DefaultChartOfAccountsSeeder implements FinanceSeeder {
  readonly seederCode = "DEFAULT_CHART_OF_ACCOUNTS";

  constructor(private readonly repository: DefaultChartOfAccountsSeederRepository) {}

  static create(db: D1Database): DefaultChartOfAccountsSeeder {
    return new DefaultChartOfAccountsSeeder(new DefaultChartOfAccountsSeederRepository(db));
  }

  async seed(context: FinanceSeederContext): Promise<FinanceSeederResult> {
    const result = emptySeederResult(this.seederCode);
    const groupIdByCode = new Map<string, string>();

    for (const group of DEFAULT_GROUPS) {
      const existing = await this.repository.findGroup(
        context.financeTenantId,
        context.organizationId,
        group.groupCode,
      );

      if (existing) {
        groupIdByCode.set(group.groupCode, existing.id);
        result.skipped += 1;
        continue;
      }

      const parentGroupId = group.parentGroupCode
        ? groupIdByCode.get(group.parentGroupCode) ?? null
        : null;

      const createdId = await this.repository.createGroup(context, group, parentGroupId);
      groupIdByCode.set(group.groupCode, createdId);
      result.created += 1;
    }

    for (const account of DEFAULT_ACCOUNTS) {
      const existing = await this.repository.findAccount(
        context.financeTenantId,
        context.organizationId,
        account.accountCode,
      );

      if (existing) {
        result.skipped += 1;
        continue;
      }

      const groupId = groupIdByCode.get(account.groupCode);

      if (!groupId) {
        result.warnings.push(`Account ${account.accountCode} skipped. Missing group ${account.groupCode}.`);
        result.skipped += 1;
        continue;
      }

      await this.repository.createAccount(context, account, groupId);
      result.created += 1;
    }

    return result;
  }
}