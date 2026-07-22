import { BaseFinanceService } from "../../shared/base/BaseFinanceService";
import type { CreateAccountDto, UpdateAccountDto } from "../dto/account.dto";
import type {
  CreateAccountGroupDto,
  UpdateAccountGroupDto,
} from "../dto/accountGroup.dto";
import type { FinanceAccountEntity } from "../entities/financeAccount.entity";
import type { FinanceAccountGroupEntity } from "../entities/financeAccountGroup.entity";
import { ChartOfAccountsRepository } from "../repository/chartOfAccounts.repository";
import type { FinanceD1Database } from "../types/chartOfAccounts.types";

export class ChartOfAccountsService extends BaseFinanceService {
  private readonly repository: ChartOfAccountsRepository;

  constructor(db: FinanceD1Database) {
    super();
    this.repository = new ChartOfAccountsRepository(db);
  }

  async exportChartOfAccounts(
    tenantCode: string,
    organizationId: string,
  ): Promise<{
    organizationId: string;
    exportedAt: string;
    groups: FinanceAccountGroupEntity[];
    accounts: FinanceAccountEntity[];
  }> {
    const context = await this.resolveContext(tenantCode, organizationId);

    const [groups, accounts] = await Promise.all([
      this.repository.listGroups(context.financeTenantId, organizationId),
      this.repository.listAccounts(context.financeTenantId, organizationId),
    ]);

    return {
      organizationId,
      exportedAt: this.now(),
      groups,
      accounts,
    };
  }
  async listGroups(
    tenantCode: string,
    organizationId: string,
  ): Promise<FinanceAccountGroupEntity[]> {
    const context = await this.resolveContext(tenantCode, organizationId);
    return this.repository.listGroups(context.financeTenantId, organizationId);
  }

  async getGroup(
    tenantCode: string,
    organizationId: string,
    groupId: string,
  ): Promise<FinanceAccountGroupEntity> {
    const context = await this.resolveContext(tenantCode, organizationId);

    const group = await this.repository.findGroupById(
      context.financeTenantId,
      organizationId,
      groupId,
    );

    return this.ensureFound(group, "Account group not found.");
  }

  async createGroup(
    tenantCode: string,
    organizationId: string,
    userId: string | null,
    dto: CreateAccountGroupDto,
  ): Promise<FinanceAccountGroupEntity> {
    const context = await this.resolveContext(tenantCode, organizationId);

    const groupCode = this.normalizeCode(dto.groupCode);

    const existing = await this.repository.findGroupByCode(
      context.financeTenantId,
      organizationId,
      groupCode,
    );

    if (existing) {
      this.conflict("Account group code already exists.");
    }

    let level = 1;

    if (dto.parentGroupId) {
      const parentGroup = this.ensureFound(
        await this.repository.findGroupById(
          context.financeTenantId,
          organizationId,
          dto.parentGroupId,
        ),
        "Parent account group not found.",
      );

      if (parentGroup.status !== "ACTIVE") {
        this.conflict("Parent account group must be active.");
      }

      if (parentGroup.groupType !== dto.groupType) {
        this.conflict("Child group type must match parent group type.");
      }

      if (parentGroup.naturalBalance !== dto.naturalBalance) {
        this.conflict(
          "Child group natural balance must match parent group natural balance.",
        );
      }

      level = parentGroup.level + 1;
    }

    return this.repository.createGroup({
      id: this.createId("fag"),
      financeTenantId: context.financeTenantId,
      organizationId,
      parentGroupId: dto.parentGroupId ?? null,
      groupCode,
      groupName: dto.groupName,
      groupType: dto.groupType,
      naturalBalance: dto.naturalBalance,
      level,
      displayOrder: dto.displayOrder ?? 0,
      isSystem: dto.isSystem ?? false,
      userId,
      now: this.now(),
    });
  }

  async updateGroup(
    tenantCode: string,
    organizationId: string,
    groupId: string,
    userId: string | null,
    dto: UpdateAccountGroupDto,
  ): Promise<FinanceAccountGroupEntity> {
    const context = await this.resolveContext(tenantCode, organizationId);

    const current = this.ensureFound(
      await this.repository.findGroupById(
        context.financeTenantId,
        organizationId,
        groupId,
      ),
      "Account group not found.",
    );

    if (dto.isSystem !== undefined && dto.isSystem !== current.isSystem) {
      this.conflict(
        "The system classification of an account group cannot be changed.",
      );
    }

    if (
      dto.groupCode &&
      this.normalizeCode(dto.groupCode) !== current.groupCode
    ) {
      const existing = await this.repository.findGroupByCode(
        context.financeTenantId,
        organizationId,
        this.normalizeCode(dto.groupCode),
      );

      if (existing && existing.id !== groupId) {
        this.conflict("Account group code already exists.");
      }
    }

    const targetParentGroupId =
      dto.parentGroupId === undefined
        ? current.parentGroupId
        : dto.parentGroupId;

    const targetType = dto.groupType ?? current.groupType;

    const targetBalance = dto.naturalBalance ?? current.naturalBalance;

    const classificationChanged =
      targetType !== current.groupType ||
      targetBalance !== current.naturalBalance;

    if (classificationChanged) {
      const [descendantGroups, accountsInTree] = await Promise.all([
        this.repository.countDescendantGroups(
          context.financeTenantId,
          organizationId,
          groupId,
        ),
        this.repository.countAccountsInGroupTree(
          context.financeTenantId,
          organizationId,
          groupId,
        ),
      ]);

      if (descendantGroups > 0 || accountsInTree > 0) {
        this.conflict(
          "Group type or natural balance cannot be changed while the group hierarchy contains child groups or accounts.",
        );
      }
    }

    let targetLevel = 1;

    if (targetParentGroupId) {
      if (targetParentGroupId === groupId) {
        this.conflict("Account group cannot be its own parent.");
      }

      const parentGroup = this.ensureFound(
        await this.repository.findGroupById(
          context.financeTenantId,
          organizationId,
          targetParentGroupId,
        ),
        "Parent account group not found.",
      );

      if (parentGroup.status !== "ACTIVE") {
        this.conflict("Parent account group must be active.");
      }

      const createsCycle = await this.repository.isGroupDescendantOf(
        context.financeTenantId,
        organizationId,
        targetParentGroupId,
        groupId,
      );

      if (createsCycle) {
        this.conflict(
          "Account group cannot be moved below one of its descendants.",
        );
      }

      if (parentGroup.groupType !== targetType) {
        this.conflict("Parent group type must match child group type.");
      }

      if (parentGroup.naturalBalance !== targetBalance) {
        this.conflict(
          "Parent group natural balance must match child group natural balance.",
        );
      }

      targetLevel = parentGroup.level + 1;
    }

    const now = this.now();
    const levelDelta = targetLevel - current.level;

    const updated = await this.repository.updateGroup({
      id: groupId,
      financeTenantId: context.financeTenantId,
      organizationId,
      parentGroupId: targetParentGroupId,
      groupCode: dto.groupCode ? this.normalizeCode(dto.groupCode) : undefined,
      groupName: dto.groupName,
      groupType: dto.groupType,
      naturalBalance: dto.naturalBalance,
      level: targetLevel,
      displayOrder: dto.displayOrder,
      isSystem: current.isSystem,
      status: dto.status,
      userId,
      now,
    });

    if (levelDelta !== 0) {
      await this.repository.updateDescendantGroupLevels({
        financeTenantId: context.financeTenantId,
        organizationId,
        groupId,
        levelDelta,
        userId,
        now,
      });
    }

    return updated;
  }

  async deleteGroup(
    tenantCode: string,
    organizationId: string,
    groupId: string,
    userId: string | null,
  ): Promise<void> {
    const context = await this.resolveContext(tenantCode, organizationId);

    const group = this.ensureFound(
      await this.repository.findGroupById(
        context.financeTenantId,
        organizationId,
        groupId,
      ),
      "Account group not found.",
    );

    if (group.isSystem) {
      this.conflict("System account groups cannot be deleted.");
    }

    const childGroups = await this.repository.countChildGroups(
      context.financeTenantId,
      organizationId,
      groupId,
    );

    if (childGroups > 0) {
      this.conflict(
        "Cannot delete an account group that contains child groups.",
      );
    }

    const accounts = await this.repository.countAccountsInGroup(
      context.financeTenantId,
      organizationId,
      groupId,
    );

    if (accounts > 0) {
      this.conflict("Cannot delete an account group that contains accounts.");
    }

    await this.repository.softDeleteGroup({
      financeTenantId: context.financeTenantId,
      organizationId,
      groupId,
      userId,
      now: this.now(),
    });
  }

  async listAccounts(
    tenantCode: string,
    organizationId: string,
  ): Promise<FinanceAccountEntity[]> {
    const context = await this.resolveContext(tenantCode, organizationId);
    return this.repository.listAccounts(
      context.financeTenantId,
      organizationId,
    );
  }

  async getAccount(
    tenantCode: string,
    organizationId: string,
    accountId: string,
  ): Promise<FinanceAccountEntity> {
    const context = await this.resolveContext(tenantCode, organizationId);

    const account = await this.repository.findAccountById(
      context.financeTenantId,
      organizationId,
      accountId,
    );

    return this.ensureFound(account, "Account not found.");
  }

  async createAccount(
    tenantCode: string,
    organizationId: string,
    userId: string | null,
    dto: CreateAccountDto,
  ): Promise<FinanceAccountEntity> {
    const context = await this.resolveContext(tenantCode, organizationId);

    const accountCode = this.normalizeCode(dto.accountCode);

    const existing = await this.repository.findAccountByCode(
      context.financeTenantId,
      organizationId,
      accountCode,
    );

    if (existing) {
      this.conflict("Account code already exists.");
    }

    const group = this.ensureFound(
      await this.repository.findGroupById(
        context.financeTenantId,
        organizationId,
        dto.groupId,
      ),
      "Account group not found.",
    );

    if (group.status !== "ACTIVE") {
      this.conflict("Account group must be active.");
    }

    if (group.groupType !== dto.accountType) {
      this.conflict("Account type must match account group type.");
    }

    if (group.naturalBalance !== dto.naturalBalance) {
      this.conflict(
        "Account natural balance must match account group natural balance.",
      );
    }

    let parentAccountId: string | null = dto.parentAccountId ?? null;

    if (parentAccountId) {
      const parentAccount = this.ensureFound(
        await this.repository.findAccountById(
          context.financeTenantId,
          organizationId,
          parentAccountId,
        ),
        "Parent account not found.",
      );

      this.validateParentAccount({
        parentAccount,
        targetGroupId: dto.groupId,
        targetAccountType: dto.accountType,
        targetNaturalBalance: dto.naturalBalance,
      });
    }

    const postingAllowed = dto.postingAllowed ?? true;
    const controlAccount = dto.controlAccount ?? false;
    const reconciliationRequired = dto.reconciliationRequired ?? false;
    const cashAccount = dto.cashAccount ?? false;
    const bankAccount = dto.bankAccount ?? false;

    this.validateAccountFlags({
      postingAllowed,
      controlAccount,
      reconciliationRequired,
      cashAccount,
      bankAccount,
      accountType: dto.accountType,
    });

    return this.repository.createAccount({
      id: this.createId("fac"),
      financeTenantId: context.financeTenantId,
      organizationId,
      groupId: dto.groupId,
      parentAccountId,
      accountCode,
      accountName: dto.accountName,
      shortName: dto.shortName ?? null,
      accountType: dto.accountType,
      naturalBalance: dto.naturalBalance,
      postingAllowed,
      controlAccount,
      reconciliationRequired,
      cashAccount,
      bankAccount,
      openingBalance: 0,
      openingBalanceType: dto.naturalBalance,
      isSystem: dto.isSystem ?? false,
      userId,
      now: this.now(),
    });
  }

  async updateAccount(
    tenantCode: string,
    organizationId: string,
    accountId: string,
    userId: string | null,
    dto: UpdateAccountDto,
  ): Promise<FinanceAccountEntity> {
    const context = await this.resolveContext(tenantCode, organizationId);

    const current = this.ensureFound(
      await this.repository.findAccountById(
        context.financeTenantId,
        organizationId,
        accountId,
      ),
      "Account not found.",
    );

    if (dto.isSystem !== undefined && dto.isSystem !== current.isSystem) {
      this.conflict(
        "The system classification of an account cannot be changed.",
      );
    }

    if (
      dto.accountCode &&
      this.normalizeCode(dto.accountCode) !== current.accountCode
    ) {
      const existing = await this.repository.findAccountByCode(
        context.financeTenantId,
        organizationId,
        this.normalizeCode(dto.accountCode),
      );

      if (existing && existing.id !== accountId) {
        this.conflict("Account code already exists.");
      }
    }

    const targetGroupId = dto.groupId ?? current.groupId;
    const targetParentAccountId =
      dto.parentAccountId === undefined
        ? current.parentAccountId
        : dto.parentAccountId;
    const targetType = dto.accountType ?? current.accountType;
    const targetNaturalBalance = dto.naturalBalance ?? current.naturalBalance;
    const targetPostingAllowed = dto.postingAllowed ?? current.postingAllowed;
    const targetControlAccount = dto.controlAccount ?? current.controlAccount;
    const targetReconciliationRequired =
      dto.reconciliationRequired ?? current.reconciliationRequired;
    const targetCashAccount = dto.cashAccount ?? current.cashAccount;
    const targetBankAccount = dto.bankAccount ?? current.bankAccount;

    const targetGroup = this.ensureFound(
      await this.repository.findGroupById(
        context.financeTenantId,
        organizationId,
        targetGroupId,
      ),
      "Account group not found.",
    );

    if (targetGroup.status !== "ACTIVE") {
      this.conflict("Account group must be active.");
    }

    if (targetGroup.groupType !== targetType) {
      this.conflict("Account type must match account group type.");
    }

    if (targetGroup.naturalBalance !== targetNaturalBalance) {
      this.conflict(
        "Account natural balance must match account group natural balance.",
      );
    }

    const classificationChanged =
      targetType !== current.accountType ||
      targetNaturalBalance !== current.naturalBalance ||
      targetGroupId !== current.groupId;

    const descendantAccounts = await this.repository.countDescendantAccounts(
      context.financeTenantId,
      organizationId,
      accountId,
    );

    if (classificationChanged && descendantAccounts > 0) {
      this.conflict(
        "An account with child accounts cannot be moved to another group or have its type or natural balance changed.",
      );
    }

    if (targetPostingAllowed && descendantAccounts > 0) {
      this.conflict("An account with child accounts must remain non-posting.");
    }

    if (targetParentAccountId) {
      if (targetParentAccountId === accountId) {
        this.conflict("Account cannot be its own parent.");
      }

      const createsCycle = await this.repository.isAccountDescendantOf(
        context.financeTenantId,
        organizationId,
        targetParentAccountId,
        accountId,
      );

      if (createsCycle) {
        this.conflict("Account cannot be moved below one of its descendants.");
      }

      const parentAccount = this.ensureFound(
        await this.repository.findAccountById(
          context.financeTenantId,
          organizationId,
          targetParentAccountId,
        ),
        "Parent account not found.",
      );

      this.validateParentAccount({
        parentAccount,
        targetGroupId,
        targetAccountType: targetType,
        targetNaturalBalance,
      });
    }

    this.validateAccountFlags({
      postingAllowed: targetPostingAllowed,
      controlAccount: targetControlAccount,
      reconciliationRequired: targetReconciliationRequired,
      cashAccount: targetCashAccount,
      bankAccount: targetBankAccount,
      accountType: targetType,
    });

    return this.repository.updateAccount({
      id: accountId,
      financeTenantId: context.financeTenantId,
      organizationId,
      groupId: targetGroupId,
      parentAccountId: targetParentAccountId,
      accountCode: dto.accountCode
        ? this.normalizeCode(dto.accountCode)
        : undefined,
      accountName: dto.accountName,
      shortName: dto.shortName,
      accountType: targetType,
      naturalBalance: targetNaturalBalance,
      postingAllowed: targetPostingAllowed,
      controlAccount: targetControlAccount,
      reconciliationRequired: targetReconciliationRequired,
      cashAccount: targetCashAccount,
      bankAccount: targetBankAccount,
      openingBalance: current.openingBalance,
      openingBalanceType: current.openingBalanceType,
      isSystem: current.isSystem,
      status: dto.status,
      userId,
      now: this.now(),
    });
  }

  async deleteAccount(
    tenantCode: string,
    organizationId: string,
    accountId: string,
    userId: string | null,
  ): Promise<void> {
    const context = await this.resolveContext(tenantCode, organizationId);

    const account = this.ensureFound(
      await this.repository.findAccountById(
        context.financeTenantId,
        organizationId,
        accountId,
      ),
      "Account not found.",
    );

    if (account.isSystem) {
      this.conflict("System accounts cannot be deleted.");
    }

    const childAccounts = await this.repository.countChildAccounts(
      context.financeTenantId,
      organizationId,
      accountId,
    );

    if (childAccounts > 0) {
      this.conflict("Cannot delete an account that contains child accounts.");
    }

    await this.repository.softDeleteAccount({
      financeTenantId: context.financeTenantId,
      organizationId,
      accountId,
      userId,
      now: this.now(),
    });
  }

  async validateImport(
    tenantCode: string,
    organizationId: string,
    payload: unknown,
  ): Promise<ChartOfAccountsImportValidationResult> {
    const context = await this.resolveContext(tenantCode, organizationId);
    const parsed = this.parseImportPayload(payload);

    const existingGroups = await this.repository.listGroups(
      context.financeTenantId,
      organizationId,
    );

    const existingAccounts = await this.repository.listAccounts(
      context.financeTenantId,
      organizationId,
    );

    const existingGroupCodes = new Set(
      existingGroups.map((group) => group.groupCode),
    );

    const existingAccountCodes = new Set(
      existingAccounts.map((account) => account.accountCode),
    );

    const incomingGroupCodes = new Set<string>();
    const incomingAccountCodes = new Set<string>();
    const errors: ChartOfAccountsImportIssue[] = [];
    const warnings: ChartOfAccountsImportIssue[] = [];

    parsed.groups.forEach((group, index) => {
      const code = this.normalizeCode(String(group.groupCode ?? ""));

      if (!code) {
        errors.push({
          rowType: "GROUP",
          rowIndex: index,
          code: "-",
          message: "Group code is required.",
        });
        return;
      }

      if (!group.groupName) {
        errors.push({
          rowType: "GROUP",
          rowIndex: index,
          code,
          message: "Group name is required.",
        });
      }

      if (!group.groupType) {
        errors.push({
          rowType: "GROUP",
          rowIndex: index,
          code,
          message: "Group type is required.",
        });
      }

      if (!group.naturalBalance) {
        errors.push({
          rowType: "GROUP",
          rowIndex: index,
          code,
          message: "Natural balance is required.",
        });
      }

      if (incomingGroupCodes.has(code)) {
        errors.push({
          rowType: "GROUP",
          rowIndex: index,
          code,
          message: "Duplicate group code in import file.",
        });
      }

      if (existingGroupCodes.has(code)) {
        warnings.push({
          rowType: "GROUP",
          rowIndex: index,
          code,
          message: "Group already exists and will be skipped.",
        });
      }

      incomingGroupCodes.add(code);
    });

    parsed.accounts.forEach((account, index) => {
      const code = this.normalizeCode(String(account.accountCode ?? ""));

      if (!code) {
        errors.push({
          rowType: "ACCOUNT",
          rowIndex: index,
          code: "-",
          message: "Account code is required.",
        });
        return;
      }

      if (!account.accountName) {
        errors.push({
          rowType: "ACCOUNT",
          rowIndex: index,
          code,
          message: "Account name is required.",
        });
      }

      if (!account.groupId) {
        errors.push({
          rowType: "ACCOUNT",
          rowIndex: index,
          code,
          message: "Group ID is required.",
        });
      }

      if (!account.accountType) {
        errors.push({
          rowType: "ACCOUNT",
          rowIndex: index,
          code,
          message: "Account type is required.",
        });
      }

      if (!account.naturalBalance) {
        errors.push({
          rowType: "ACCOUNT",
          rowIndex: index,
          code,
          message: "Natural balance is required.",
        });
      }

      if (incomingAccountCodes.has(code)) {
        errors.push({
          rowType: "ACCOUNT",
          rowIndex: index,
          code,
          message: "Duplicate account code in import file.",
        });
      }

      if (existingAccountCodes.has(code)) {
        warnings.push({
          rowType: "ACCOUNT",
          rowIndex: index,
          code,
          message: "Account already exists and will be skipped.",
        });
      }

      incomingAccountCodes.add(code);
    });

    return {
      summary: {
        groups: parsed.groups.length,
        accounts: parsed.accounts.length,
        errors: errors.length,
        warnings: warnings.length,
      },
      errors,
      warnings,
    };
  }

  async importChartOfAccounts(
    tenantCode: string,
    organizationId: string,
    userId: string | null,
    payload: unknown,
  ): Promise<{
    createdGroups: number;
    createdAccounts: number;
    skippedGroups: number;
    skippedAccounts: number;
    errors: ChartOfAccountsImportIssue[];
    warnings: ChartOfAccountsImportIssue[];
  }> {
    const validation = await this.validateImport(
      tenantCode,
      organizationId,
      payload,
    );

    if (validation.errors.length > 0) {
      return {
        createdGroups: 0,
        createdAccounts: 0,
        skippedGroups: 0,
        skippedAccounts: 0,
        errors: validation.errors,
        warnings: validation.warnings,
      };
    }

    const context = await this.resolveContext(tenantCode, organizationId);
    const parsed = this.parseImportPayload(payload);

    let createdGroups = 0;
    let createdAccounts = 0;
    let skippedGroups = 0;
    let skippedAccounts = 0;

    for (const group of parsed.groups) {
      const groupCode = this.normalizeCode(String(group.groupCode));

      const existing = await this.repository.findGroupByCode(
        context.financeTenantId,
        organizationId,
        groupCode,
      );

      if (existing) {
        skippedGroups += 1;
        continue;
      }

      await this.createGroup(tenantCode, organizationId, userId, {
        parentGroupId: group.parentGroupId ?? null,
        groupCode,
        groupName: String(group.groupName),
        groupType: group.groupType as CreateAccountGroupDto["groupType"],
        naturalBalance:
          group.naturalBalance as CreateAccountGroupDto["naturalBalance"],
        level: typeof group.level === "number" ? group.level : 1,
        displayOrder:
          typeof group.displayOrder === "number" ? group.displayOrder : 0,
        isSystem: false,
      });

      createdGroups += 1;
    }

    for (const account of parsed.accounts) {
      const accountCode = this.normalizeCode(String(account.accountCode));

      const existing = await this.repository.findAccountByCode(
        context.financeTenantId,
        organizationId,
        accountCode,
      );

      if (existing) {
        skippedAccounts += 1;
        continue;
      }

      await this.createAccount(tenantCode, organizationId, userId, {
        groupId: String(account.groupId),
        parentAccountId: account.parentAccountId ?? null,
        accountCode,
        accountName: String(account.accountName),
        shortName:
          typeof account.shortName === "string" ? account.shortName : null,
        accountType: account.accountType as CreateAccountDto["accountType"],
        naturalBalance:
          account.naturalBalance as CreateAccountDto["naturalBalance"],
        postingAllowed:
          typeof account.postingAllowed === "boolean"
            ? account.postingAllowed
            : true,
        controlAccount:
          typeof account.controlAccount === "boolean"
            ? account.controlAccount
            : false,
        reconciliationRequired:
          typeof account.reconciliationRequired === "boolean"
            ? account.reconciliationRequired
            : false,
        cashAccount:
          typeof account.cashAccount === "boolean"
            ? account.cashAccount
            : false,
        bankAccount:
          typeof account.bankAccount === "boolean"
            ? account.bankAccount
            : false,
           isSystem: false,
      });

      createdAccounts += 1;
    }

    return {
      createdGroups,
      createdAccounts,
      skippedGroups,
      skippedAccounts,
      errors: [],
      warnings: validation.warnings,
    };
  }

  private parseImportPayload(
    payload: unknown,
  ): Required<ChartOfAccountsImportPayload> {
    if (
      typeof payload !== "object" ||
      payload === null ||
      Array.isArray(payload)
    ) {
      this.conflict("Import payload must be an object.");
    }

    const data = payload as ChartOfAccountsImportPayload;

    return {
      groups: Array.isArray(data.groups) ? data.groups : [],
      accounts: Array.isArray(data.accounts) ? data.accounts : [],
    };
  }

  private validateParentAccount(input: {
    parentAccount: FinanceAccountEntity;
    targetGroupId: string;
    targetAccountType: FinanceAccountEntity["accountType"];
    targetNaturalBalance: FinanceAccountEntity["naturalBalance"];
  }): void {
    if (input.parentAccount.status !== "ACTIVE") {
      this.conflict("Parent account must be active.");
    }

    if (input.parentAccount.groupId !== input.targetGroupId) {
      this.conflict(
        "Parent and child accounts must belong to the same account group.",
      );
    }

    if (input.parentAccount.accountType !== input.targetAccountType) {
      this.conflict("Child account type must match parent account type.");
    }

    if (input.parentAccount.naturalBalance !== input.targetNaturalBalance) {
      this.conflict(
        "Child account natural balance must match parent account natural balance.",
      );
    }

    if (input.parentAccount.postingAllowed) {
      this.conflict(
        "A posting account cannot be used as a parent account. Mark the parent as non-posting first.",
      );
    }
  }

  private validateAccountFlags(input: {
    postingAllowed: boolean;
    controlAccount: boolean;
    reconciliationRequired: boolean;
    cashAccount: boolean;
    bankAccount: boolean;
    accountType: FinanceAccountEntity["accountType"];
  }): void {
    if (input.cashAccount && input.bankAccount) {
      this.conflict("An account cannot be classified as both cash and bank.");
    }

    if (
      (input.cashAccount || input.bankAccount) &&
      input.accountType !== "ASSET"
    ) {
      this.conflict("Cash and bank accounts must have the ASSET account type.");
    }

    if ((input.cashAccount || input.bankAccount) && !input.postingAllowed) {
      this.conflict("Cash and bank accounts must allow posting.");
    }

    if (input.bankAccount && !input.reconciliationRequired) {
      this.conflict("Bank accounts must require reconciliation.");
    }

    if (input.controlAccount && (input.cashAccount || input.bankAccount)) {
      this.conflict(
        "A control account cannot also be classified as cash or bank.",
      );
    }
  }

  private async resolveContext(
    tenantCode: string,
    organizationId: string,
  ): Promise<{ financeTenantId: string }> {
    const normalizedTenantCode = this.normalizeTenantCode(
      tenantCode || "DEFAULT",
    );

    const tenant =
      await this.repository.findFinanceTenantByCodePublic(normalizedTenantCode);

    const activeTenant = this.ensureFound(
      tenant,
      "Finance tenant is not initialized.",
    );

    if (activeTenant.status === "SUSPENDED") {
      this.conflict("Finance tenant is suspended.");
    }

    const organization = await this.repository.findOrganizationByIdPublic(
      activeTenant.id,
      organizationId,
    );

    const activeOrganization = this.ensureFound(
      organization,
      "Finance organization not found.",
    );

    if (activeOrganization.status !== "ACTIVE") {
      this.conflict("Finance organization is not active.");
    }

    return {
      financeTenantId: activeTenant.id,
    };
  }
}

type ChartOfAccountsImportPayload = {
  groups?: Array<Partial<CreateAccountGroupDto> & { id?: string }>;
  accounts?: Array<Partial<CreateAccountDto> & { id?: string }>;
};

type ChartOfAccountsImportIssue = {
  rowType: "GROUP" | "ACCOUNT";
  rowIndex: number;
  code: string;
  message: string;
};

type ChartOfAccountsImportValidationResult = {
  summary: {
    groups: number;
    accounts: number;
    errors: number;
    warnings: number;
  };
  errors: ChartOfAccountsImportIssue[];
  warnings: ChartOfAccountsImportIssue[];
};
