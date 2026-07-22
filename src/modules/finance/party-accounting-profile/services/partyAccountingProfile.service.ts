import { BaseFinanceService } from "../../shared/base/BaseFinanceService";
import type {
  CreatePartyAccountingProfileDto,
  UpdatePartyAccountingProfileDto,
} from "../dto/partyAccountingProfile.dto";
import type { PartyAccountingProfileEntity } from "../entities/partyAccountingProfile.entity";
import { PartyAccountingProfileRepository } from "../repository/partyAccountingProfile.repository";
import type {
  FinanceD1Database,
  PartyAccountingAccountRole,
  PartyAccountingProfileStatus,
} from "../types/partyAccountingProfile.types";

const ASSET_ROLES = new Set<PartyAccountingAccountRole>([
  "receivableControlAccountId",
  "advancePaidAccountId",
  "depositAccountId",
  "retentionReceivableAccountId",
]);

const LIABILITY_ROLES = new Set<PartyAccountingAccountRole>([
  "payableControlAccountId",
  "advanceReceivedAccountId",
  "retentionPayableAccountId",
]);

export class PartyAccountingProfileService extends BaseFinanceService {
  private readonly repository: PartyAccountingProfileRepository;

  constructor(db: FinanceD1Database) {
    super();
    this.repository = new PartyAccountingProfileRepository(db);
  }

  async list(
    tenantCode: string,
    organizationId: string,
    status?: PartyAccountingProfileStatus,
  ): Promise<PartyAccountingProfileEntity[]> {
    const context = await this.repository.resolvePublicContext(tenantCode, organizationId);
    return this.repository.list(context.tenant.financeTenantId, organizationId, status);
  }

  async getById(
    tenantCode: string,
    organizationId: string,
    profileId: string,
  ): Promise<PartyAccountingProfileEntity> {
    const context = await this.repository.resolvePublicContext(tenantCode, organizationId);
    return this.ensureFound(
      await this.repository.findById(context.tenant.financeTenantId, organizationId, profileId),
      "Party Accounting Profile not found.",
    );
  }

  async getByPartyId(
    tenantCode: string,
    organizationId: string,
    partyId: string,
  ): Promise<PartyAccountingProfileEntity | null> {
    const context = await this.repository.resolvePublicContext(tenantCode, organizationId);
    return this.repository.findByPartyId(context.tenant.financeTenantId, organizationId, partyId);
  }

  async create(
    tenantCode: string,
    organizationId: string,
    userId: string | null,
    dto: CreatePartyAccountingProfileDto,
  ): Promise<PartyAccountingProfileEntity> {
    const context = await this.repository.resolvePublicContext(tenantCode, organizationId);
    const party = await this.repository.findParty(context.tenant.tenantCode, dto.partyId);
    this.ensureFound(party, "Party not found.");
    this.ensure(party?.status === "ACTIVE", "Only an active Party can receive an accounting profile.");

    const existing = await this.repository.findByPartyId(
      context.tenant.financeTenantId,
      organizationId,
      dto.partyId,
    );
    this.ensure(!existing, "A Party Accounting Profile already exists for this Party and organization.");

    await this.validateAccounts(context.tenant.financeTenantId, organizationId, dto);
    const defaultCurrency = (dto.defaultCurrency ?? "INR").trim().toUpperCase();
    await this.validateCurrency(context.tenant.financeTenantId, organizationId, defaultCurrency);

    return this.repository.create({
      id: `fpap_${crypto.randomUUID().replace(/-/g, "")}`,
      financeTenantId: context.tenant.financeTenantId,
      organizationId,
      partyId: dto.partyId,
      receivableControlAccountId: dto.receivableControlAccountId ?? null,
      payableControlAccountId: dto.payableControlAccountId ?? null,
      advanceReceivedAccountId: dto.advanceReceivedAccountId ?? null,
      advancePaidAccountId: dto.advancePaidAccountId ?? null,
      depositAccountId: dto.depositAccountId ?? null,
      retentionReceivableAccountId: dto.retentionReceivableAccountId ?? null,
      retentionPayableAccountId: dto.retentionPayableAccountId ?? null,
      defaultCurrency,
      paymentTermsCode: dto.paymentTermsCode ?? null,
      creditLimit: dto.creditLimit ?? 0,
      creditDays: dto.creditDays ?? 0,
      settlementPreference: dto.settlementPreference ?? "EXPLICIT_ALLOCATION",
      withholdingApplicable: dto.withholdingApplicable ?? false,
      taxApplicable: dto.taxApplicable ?? true,
      complianceMetadata: dto.complianceMetadata ?? null,
      userId,
      now: this.now(),
    });
  }

  async update(
    tenantCode: string,
    organizationId: string,
    profileId: string,
    userId: string | null,
    dto: UpdatePartyAccountingProfileDto,
  ): Promise<PartyAccountingProfileEntity> {
    const context = await this.repository.resolvePublicContext(tenantCode, organizationId);
    this.ensureFound(
      await this.repository.findById(context.tenant.financeTenantId, organizationId, profileId),
      "Party Accounting Profile not found.",
    );
    await this.validateAccounts(context.tenant.financeTenantId, organizationId, dto);
    if (dto.defaultCurrency !== undefined) {
      const defaultCurrency = dto.defaultCurrency.trim().toUpperCase();
      await this.validateCurrency(context.tenant.financeTenantId, organizationId, defaultCurrency);
      dto.defaultCurrency = defaultCurrency;
    }
    const updated = await this.repository.update({
      id: profileId,
      financeTenantId: context.tenant.financeTenantId,
      organizationId,
      expectedVersion: dto.expectedVersion,
      values: dto,
      userId,
      now: this.now(),
    });
    this.ensure(updated !== null, "Party Accounting Profile changed since it was loaded. Refresh and retry.");
    return updated as PartyAccountingProfileEntity;
  }

  async archive(
    tenantCode: string,
    organizationId: string,
    profileId: string,
    expectedVersion: number,
    userId: string | null,
  ): Promise<void> {
    const context = await this.repository.resolvePublicContext(tenantCode, organizationId);
    this.ensureFound(
      await this.repository.findById(context.tenant.financeTenantId, organizationId, profileId),
      "Party Accounting Profile not found.",
    );
    const archived = await this.repository.archive({
      id: profileId,
      financeTenantId: context.tenant.financeTenantId,
      organizationId,
      expectedVersion,
      userId,
      now: this.now(),
    });
    this.ensure(archived, "Party Accounting Profile changed since it was loaded. Refresh and retry.");
  }

  private async validateAccounts(
  financeTenantId: string,
  organizationId: string,
  values: Partial<Record<PartyAccountingAccountRole, string | null>>,
): Promise<void> {
  const roles: PartyAccountingAccountRole[] = [
    "receivableControlAccountId",
    "payableControlAccountId",
    "advanceReceivedAccountId",
    "advancePaidAccountId",
    "depositAccountId",
    "retentionReceivableAccountId",
    "retentionPayableAccountId",
  ];

  for (const role of roles) {
    const accountId = values[role];

    if (!accountId) {
      continue;
    }

    const account = this.ensureFound(
      await this.repository.findAccount(
        financeTenantId,
        organizationId,
        accountId,
      ),
      `Account mapped to ${role} was not found.`,
    );

    this.ensure(
      account.status === "ACTIVE",
      `Account mapped to ${role} must be active.`,
    );

    this.ensure(
      account.postingAllowed === 1,
      `Account mapped to ${role} must allow posting.`,
    );

    if (ASSET_ROLES.has(role)) {
      this.ensure(
        account.accountType === "ASSET",
        `Account mapped to ${role} must be an ASSET account.`,
      );
    }

    if (LIABILITY_ROLES.has(role)) {
      this.ensure(
        account.accountType === "LIABILITY",
        `Account mapped to ${role} must be a LIABILITY account.`,
      );
    }
  }
}
  private async validateCurrency(
    financeTenantId: string,
    organizationId: string,
    code: string,
  ): Promise<void> {
    const currency = this.ensureFound(
      await this.repository.findCurrency(financeTenantId, organizationId, code),
      `Currency ${code} was not found.`,
    );

    this.ensure(
      currency.status === "ACTIVE",
      `Currency ${code} must be active.`,
    );

    this.ensure(
      currency.allowTransactions === 1,
      `Currency ${code} must be enabled for transactions.`,
    );
  }

}
