import { BaseFinanceService } from "../../shared/base/BaseFinanceService";
import type { FinanceD1Database } from "../../shared/base/BaseFinanceRepository";
import type {
  AccountLookupItem,
  AccountLookupPurpose,
  AccountResolutionPurpose,
  AccountResolutionSource,
  PartyLookupItem,
  ResolvedAccountReference,
  SettlementAccountLookupItem,
  SettlementDirection,
} from "../entities/transactionFoundation.types";
import {
  TransactionFoundationRepository,
  type AccountReferenceRow,
  type PartyReferenceRow,
  type SettlementAccountReferenceRow,
} from "../repositories/transactionFoundation.repository";

export class ReferenceResolutionService extends BaseFinanceService {
  private readonly repo: TransactionFoundationRepository;

  public constructor(db: FinanceD1Database) {
    super();
    this.repo = new TransactionFoundationRepository(db);
  }

  private partyItem(row: PartyReferenceRow): PartyLookupItem {
    return {
      value: row.id,
      label: row.display_name,
      code: row.party_code,
      legalName: row.legal_name,
      partyKind: row.party_kind,
      status: row.status === "ARCHIVED" ? "INACTIVE" : row.status,
      description: [row.party_code, row.legal_name].filter(Boolean).join(" · "),
    };
  }

  private accountItem(row: AccountReferenceRow): AccountLookupItem {
    return {
      value: row.id,
      label: row.account_name,
      code: row.account_code,
      accountType: row.account_type,
      naturalBalance: row.natural_balance,
      cashAccount: row.cash_account === 1,
      bankAccount: row.bank_account === 1,
      controlAccount: row.control_account === 1,
      postingAllowed: row.posting_allowed === 1,
      status: row.status,
      description: `${row.account_code} · ${row.account_type.replaceAll("_", " ")}`,
    };
  }

  private async settlementItem(
    financeTenantId: string,
    organizationId: string,
    row: SettlementAccountReferenceRow,
  ): Promise<SettlementAccountLookupItem> {
    const postingAccount = this.ensureFound(
      await this.repo.account(financeTenantId, organizationId, row.posting_account_id),
      "Settlement account posting ledger was not found.",
    );

    return {
      value: row.id,
      label: row.name,
      code: row.code,
      accountType: row.account_type,
      currencyCode: row.currency_code,
      direction: row.direction,
      bankName: row.bank_name,
      maskedAccountNumber: row.bank_account_number_last4
        ? `•••• ${row.bank_account_number_last4}`
        : null,
      postingAccount: this.accountItem(postingAccount),
      description: [
        row.code,
        row.bank_name,
        row.bank_account_number_last4 ? `•••• ${row.bank_account_number_last4}` : null,
        row.currency_code,
      ]
        .filter(Boolean)
        .join(" · "),
    };
  }

  public async listParties(
    tenantCode: string,
    organizationId: string,
    filter: {
      search: string | null;
      partyKind: "ORGANIZATION" | "INDIVIDUAL" | null;
      limit: number;
    },
  ): Promise<PartyLookupItem[]> {
    await this.repo.context(tenantCode, organizationId);
    const rows = await this.repo.listParties(tenantCode, filter);
    return rows.map((row) => this.partyItem(row));
  }

  public async resolveParty(
    tenantCode: string,
    organizationId: string,
    partyId: string,
  ): Promise<PartyLookupItem> {
    await this.repo.context(tenantCode, organizationId);
    const party = this.ensureFound(
      await this.repo.party(tenantCode, partyId),
      "Party was not found in the canonical Party Master.",
    );
    if (party.status !== "ACTIVE") {
      this.conflict(`Party ${party.display_name} is not active.`);
    }
    return this.partyItem(party);
  }

  public async listAccounts(
    tenantCode: string,
    organizationId: string,
    filter: {
      search: string | null;
      purpose: AccountLookupPurpose;
      limit: number;
    },
  ): Promise<AccountLookupItem[]> {
    const context = await this.repo.context(tenantCode, organizationId);
    const accountType =
      filter.purpose === "INCOME" ||
      filter.purpose === "EXPENSE" ||
      filter.purpose === "ASSET" ||
      filter.purpose === "LIABILITY"
        ? filter.purpose
        : null;
    const rows = await this.repo.listAccounts(
      context.tenant.financeTenantId,
      organizationId,
      {
        search: filter.search,
        accountType,
        postingAllowedOnly: filter.purpose !== "ANY",
        cashOrBankOnly: filter.purpose === "CASH_OR_BANK",
        limit: filter.limit,
      },
    );
    return rows.map((row) => this.accountItem(row));
  }

  public async resolveAccount(
    tenantCode: string,
    organizationId: string,
    accountId: string,
    requirement: {
      postingAllowed?: boolean;
      cashOrBank?: boolean;
      accountTypes?: string[];
    } = {},
  ): Promise<AccountLookupItem> {
    const context = await this.repo.context(tenantCode, organizationId);
    const account = this.ensureFound(
      await this.repo.account(
        context.tenant.financeTenantId,
        organizationId,
        accountId,
      ),
      "Chart of Accounts record was not found.",
    );

    if (account.status !== "ACTIVE") {
      this.conflict(`Account ${account.account_code} · ${account.account_name} is not active.`);
    }
    if (requirement.postingAllowed !== false && account.posting_allowed !== 1) {
      this.conflict(`Account ${account.account_code} · ${account.account_name} does not allow direct posting.`);
    }
    if (requirement.cashOrBank && account.cash_account !== 1 && account.bank_account !== 1) {
      this.conflict(`Account ${account.account_code} · ${account.account_name} is not a cash or bank account.`);
    }
    if (
      requirement.accountTypes?.length &&
      !requirement.accountTypes.includes(account.account_type)
    ) {
      this.conflict(
        `Account ${account.account_code} · ${account.account_name} is not eligible for this field.`,
      );
    }

    return this.accountItem(account);
  }

  public async listSettlementAccounts(
    tenantCode: string,
    organizationId: string,
    filter: {
      search: string | null;
      direction: SettlementDirection | null;
      currencyCode: string | null;
      limit: number;
    },
  ): Promise<SettlementAccountLookupItem[]> {
    const context = await this.repo.context(tenantCode, organizationId);
    const rows = await this.repo.listSettlementAccounts(
      context.tenant.financeTenantId,
      organizationId,
      filter,
    );
    return Promise.all(
      rows.map((row) =>
        this.settlementItem(context.tenant.financeTenantId, organizationId, row),
      ),
    );
  }

  public async resolveConfiguredAccount(
    tenantCode: string,
    organizationId: string,
    input: {
      purpose: AccountResolutionPurpose;
      partyId: string | null;
      explicitAccountId: string | null;
      settlementAccountId: string | null;
    },
  ): Promise<ResolvedAccountReference> {
    const context = await this.repo.context(tenantCode, organizationId);
    const financeTenantId = context.tenant.financeTenantId;

    if (input.explicitAccountId) {
      const accountTypes: Partial<Record<AccountResolutionPurpose, string[]>> = {
        SALES_REVENUE: ["INCOME"],
        PURCHASE_DEBIT: ["EXPENSE", "ASSET"],
        OUTPUT_TAX: ["LIABILITY"],
        OUTPUT_CGST: ["LIABILITY"],
        OUTPUT_SGST: ["LIABILITY"],
        OUTPUT_IGST: ["LIABILITY"],
        OUTPUT_UTGST: ["LIABILITY"],
        OUTPUT_CESS: ["LIABILITY"],
        INPUT_TAX: ["ASSET"],
      };

      return {
        account: await this.resolveAccount(
          tenantCode,
          organizationId,
          input.explicitAccountId,
          {
            postingAllowed: true,
            accountTypes: accountTypes[input.purpose],
          },
        ),
        source: "MANUAL_SELECTION",
        sourceLabel: "Selected from Chart of Accounts",
        settlementAccount: null,
      };
    }

    if (
      input.purpose === "SALES_REVENUE" ||
      input.purpose === "PURCHASE_DEBIT" ||
      input.purpose === "OUTPUT_TAX" ||
      input.purpose === "INPUT_TAX"
    ) {
      this.notFound(
        `${input.purpose.replaceAll("_", " ").toLowerCase()} account must be selected from Chart of Accounts.`,
      );
    }

    if (
      input.purpose === "RECEIPT_SETTLEMENT" ||
      input.purpose === "PAYMENT_SETTLEMENT"
    ) {
      const defaults = await this.repo.organizationDefaults(financeTenantId, organizationId);
      const settlementAccountId =
        input.settlementAccountId ??
        (input.purpose === "RECEIPT_SETTLEMENT"
          ? defaults?.default_receipt_settlement_account_id
          : defaults?.default_payment_settlement_account_id) ??
        null;

      if (!settlementAccountId) {
        this.notFound(
          input.purpose === "RECEIPT_SETTLEMENT"
            ? "No receipt settlement account is configured."
            : "No payment settlement account is configured.",
        );
      }

      const settlement = this.ensureFound(
        await this.repo.settlementAccount(
          financeTenantId,
          organizationId,
          settlementAccountId,
        ),
        "Settlement account was not found.",
      );
      if (settlement.status !== "ACTIVE") {
        this.conflict(`Settlement account ${settlement.name} is not active.`);
      }
      const direction =
        input.purpose === "RECEIPT_SETTLEMENT" ? "INBOUND" : "OUTBOUND";
      if (settlement.direction !== "BOTH" && settlement.direction !== direction) {
        this.conflict(`Settlement account ${settlement.name} is not valid for ${direction.toLowerCase()} transactions.`);
      }
      const settlementItem = await this.settlementItem(
        financeTenantId,
        organizationId,
        settlement,
      );
      return {
        account: settlementItem.postingAccount,
        source: "SETTLEMENT_ACCOUNT",
        sourceLabel: `Resolved from settlement account ${settlementItem.label}`,
        settlementAccount: settlementItem,
      };
    }

    const partyPurposeField: Partial<
      Record<
        AccountResolutionPurpose,
        | "receivable_control_account_id"
        | "payable_control_account_id"
        | "advance_received_account_id"
        | "advance_paid_account_id"
      >
    > = {
      RECEIVABLE_CONTROL: "receivable_control_account_id",
      PAYABLE_CONTROL: "payable_control_account_id",
      ADVANCE_RECEIVED: "advance_received_account_id",
      ADVANCE_PAID: "advance_paid_account_id",
    };
    const defaultsPurposeField: Partial<
      Record<
        AccountResolutionPurpose,
        | "receivable_control_account_id"
        | "payable_control_account_id"
        | "advance_received_account_id"
        | "advance_paid_account_id"
        | "round_off_account_id"
        | "bank_charges_account_id"
        | "suspense_account_id"
        | "output_cgst_account_id"
        | "output_sgst_account_id"
        | "output_igst_account_id"
        | "output_utgst_account_id"
        | "output_cess_account_id"
      >
    > = {
      RECEIVABLE_CONTROL: "receivable_control_account_id",
      PAYABLE_CONTROL: "payable_control_account_id",
      ADVANCE_RECEIVED: "advance_received_account_id",
      ADVANCE_PAID: "advance_paid_account_id",
      ROUND_OFF: "round_off_account_id",
      BANK_CHARGES: "bank_charges_account_id",
      SUSPENSE: "suspense_account_id",
      OUTPUT_CGST: "output_cgst_account_id",
      OUTPUT_SGST: "output_sgst_account_id",
      OUTPUT_IGST: "output_igst_account_id",
      OUTPUT_UTGST: "output_utgst_account_id",
      OUTPUT_CESS: "output_cess_account_id",
    };

    if (input.partyId && partyPurposeField[input.purpose]) {
      await this.resolveParty(tenantCode, organizationId, input.partyId);
      const profile = await this.repo.partyAccountingProfile(
        financeTenantId,
        organizationId,
        input.partyId,
      );
      const field = partyPurposeField[input.purpose];
      const profileAccountId =
        profile && profile.status === "ACTIVE" && field
          ? (profile[field] as string | null)
          : null;
      if (profileAccountId) {
        return {
          account: await this.resolveAccount(tenantCode, organizationId, profileAccountId),
          source: "PARTY_ACCOUNTING_PROFILE",
          sourceLabel: "Resolved from Party Accounting Profile",
          settlementAccount: null,
        };
      }
    }

    const defaults = await this.repo.organizationDefaults(financeTenantId, organizationId);
    const defaultsField = defaultsPurposeField[input.purpose];
    const defaultAccountId =
      defaults && defaults.status === "ACTIVE" && defaultsField
        ? (defaults[defaultsField] as string | null)
        : null;

    if (!defaultAccountId) {
      this.notFound(`No configured account mapping was found for ${input.purpose.replaceAll("_", " ").toLowerCase()}.`);
    }

    return {
      account: await this.resolveAccount(tenantCode, organizationId, defaultAccountId),
      source: "ORGANIZATION_DEFAULT",
      sourceLabel: "Resolved from Organization Finance Defaults",
      settlementAccount: null,
    };
  }
}
