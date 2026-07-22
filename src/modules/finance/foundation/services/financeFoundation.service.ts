import { BaseFinanceService } from "../../shared/base/BaseFinanceService";
import type { UpdateFinanceSettingsDto } from "../dto/financeSettings.dto";
import type {
  CreateFinanceOrganizationDto,
  UpdateFinanceOrganizationDto,
} from "../dto/financeOrganization.dto";
import type { BootstrapFinanceTenantDto, UpdateFinanceTenantDto } from "../dto/financeTenant.dto";
import type { FinanceOrganizationEntity } from "../entities/financeOrganization.entity";
import type { FinanceSettingsEntity } from "../entities/financeSettings.entity";
import type { FinanceTenantEntity } from "../entities/financeTenant.entity";
import { FinanceFoundationRepository } from "../repository/financeFoundation.repository";
import type { FinanceD1Database } from "../types/financeFoundation.types";

export class FinanceFoundationService extends BaseFinanceService {
  private readonly repository: FinanceFoundationRepository;

  constructor(db: FinanceD1Database) {
    super();
    this.repository = new FinanceFoundationRepository(db);
  }

  async getTenant(tenantCode: string): Promise<FinanceTenantEntity | null> {
    return this.repository.findTenantByCode(this.normalizeTenantCode(tenantCode));
  }

  async bootstrapTenant(
    tenantCode: string,
    userId: string | null,
    dto: BootstrapFinanceTenantDto,
  ): Promise<FinanceTenantEntity> {
    const normalizedTenantCode = this.normalizeTenantCode(tenantCode || "default");
    const existing = await this.repository.findTenantByCode(normalizedTenantCode);

    if (existing) {
      return existing;
    }

    const displayName = dto.displayName ?? normalizedTenantCode.replace(/_/g, " ");

    return this.repository.createTenant({
      id: this.createId("ft"),
      tenantCode: normalizedTenantCode,
      tenantType: dto.tenantType ?? "ASSOCIATION",
      sourceAssociationId: dto.sourceAssociationId ?? tenantCode,
      displayName,
      legalName: dto.legalName ?? displayName,
      status: dto.status ?? "ACTIVE",
      userId,
      now: this.now(),
    });
  }

  async updateTenant(
    tenantCode: string,
    userId: string | null,
    dto: UpdateFinanceTenantDto,
  ): Promise<FinanceTenantEntity> {
    await this.ensureTenantActive(tenantCode);

    return this.repository.updateTenant({
      tenantCode: this.normalizeTenantCode(tenantCode),
      ...dto,
      userId,
      now: this.now(),
    });
  }

  async listOrganizations(tenantCode: string): Promise<FinanceOrganizationEntity[]> {
    const tenant = await this.ensureTenantActive(tenantCode);

    return this.repository.listOrganizations(tenant.id);
  }

  async getOrganization(
    tenantCode: string,
    organizationId: string,
  ): Promise<FinanceOrganizationEntity> {
    const tenant = await this.ensureTenantActive(tenantCode);

    const organization = await this.repository.findOrganizationById(
      tenant.id,
      organizationId,
    );

    return this.ensureFound(organization, "Finance organization not found.");
  }

  async createOrganization(
    tenantCode: string,
    userId: string | null,
    dto: CreateFinanceOrganizationDto,
  ): Promise<{
    organization: FinanceOrganizationEntity;
    settings: FinanceSettingsEntity;
  }> {
    const tenant = await this.ensureTenantActive(tenantCode);

    const organizationCode = this.normalizeCode(dto.organizationCode ?? dto.organizationName);
    const baseCurrency = dto.baseCurrency ?? "INR";
    const countryCode = dto.countryCode ?? "IN";
    const currencySymbol = dto.currencySymbol ?? this.defaultCurrencySymbol(baseCurrency);
    const now = this.now();

    const organization = await this.repository.createOrganization({
      id: this.createId("forg"),
      financeTenantId: tenant.id,
      organizationCode,
      organizationName: dto.organizationName,
      legalName: dto.legalName ?? dto.organizationName,
      registrationNumber: dto.registrationNumber ?? null,
      taxRegistrationNumber: dto.taxRegistrationNumber ?? null,
      countryCode,
      baseCurrency,
      currencySymbol,
      phone: dto.phone ?? null,
      email: dto.email ?? null,
      website: dto.website ?? null,
      addressLine1: dto.addressLine1 ?? null,
      addressLine2: dto.addressLine2 ?? null,
      city: dto.city ?? null,
      state: dto.state ?? null,
      postalCode: dto.postalCode ?? null,
      isPrimary: dto.isPrimary ?? true,
      userId,
      now,
    });

    const settings = await this.repository.createSettings({
      id: this.createId("fset"),
      financeTenantId: tenant.id,
      organizationId: organization.id,
      baseCurrency,
      currencySymbol,
      countryCode,
      userId,
      now,
    });

    return {
      organization,
      settings,
    };
  }

  async updateOrganization(
    tenantCode: string,
    organizationId: string,
    userId: string | null,
    dto: UpdateFinanceOrganizationDto,
  ): Promise<FinanceOrganizationEntity> {
    const tenant = await this.ensureTenantActive(tenantCode);

    const existing = await this.repository.findOrganizationById(
      tenant.id,
      organizationId,
    );

    this.ensureFound(existing, "Finance organization not found.");

    return this.repository.updateOrganization({
      id: organizationId,
      financeTenantId: tenant.id,
      ...dto,
      organizationCode:
        dto.organizationCode === undefined || dto.organizationCode === null
          ? undefined
          : this.normalizeCode(dto.organizationCode),
      userId,
      now: this.now(),
    });
  }

  async getSettings(
    tenantCode: string,
    organizationId: string,
  ): Promise<FinanceSettingsEntity> {
    const tenant = await this.ensureTenantActive(tenantCode);
    await this.ensureOrganizationExists(tenant.id, organizationId);

    const settings = await this.repository.findSettingsByOrganizationId(
      tenant.id,
      organizationId,
    );

    return this.ensureFound(settings, "Finance settings not found.");
  }

  async updateSettings(
    tenantCode: string,
    organizationId: string,
    userId: string | null,
    dto: UpdateFinanceSettingsDto,
  ): Promise<FinanceSettingsEntity> {
    const tenant = await this.ensureTenantActive(tenantCode);
    await this.ensureOrganizationExists(tenant.id, organizationId);

    return this.repository.updateSettings({
      financeTenantId: tenant.id,
      organizationId,
      ...dto,
      userId,
      now: this.now(),
    });
  }

  private async ensureTenantActive(tenantCode: string): Promise<FinanceTenantEntity> {
    const tenant = await this.repository.findTenantByCode(
      this.normalizeTenantCode(tenantCode),
    );

    const activeTenant = this.ensureFound(
      tenant,
      "Finance tenant is not initialized.",
    );

    if (activeTenant.status === "SUSPENDED") {
      this.conflict("Finance tenant is suspended.");
    }

    return activeTenant;
  }

  private async ensureOrganizationExists(
    financeTenantId: string,
    organizationId: string,
  ): Promise<void> {
    const organization = await this.repository.findOrganizationById(
      financeTenantId,
      organizationId,
    );

    this.ensureFound(organization, "Finance organization not found.");
  }

  private defaultCurrencySymbol(currency: string): string {
    if (currency === "INR") return "₹";
    if (currency === "USD") return "$";
    if (currency === "EUR") return "€";
    if (currency === "GBP") return "£";
    return currency;
  }
}