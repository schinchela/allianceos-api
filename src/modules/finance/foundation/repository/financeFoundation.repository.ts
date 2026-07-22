import { BaseFinanceRepository } from "../../shared/base/BaseFinanceRepository";
import {
  mapFinanceOrganizationRow,
  type FinanceOrganizationEntity,
  type FinanceOrganizationRow,
} from "../entities/financeOrganization.entity";
import {
  mapFinanceSettingsRow,
  type FinanceSettingsEntity,
  type FinanceSettingsRow,
} from "../entities/financeSettings.entity";
import {
  mapFinanceTenantRow,
  type FinanceTenantEntity,
  type FinanceTenantRow,
} from "../entities/financeTenant.entity";
import type {
  FinanceD1Database,
  FinanceRecordStatus,
  FinanceTenantStatus,
  FinanceTenantType,
} from "../types/financeFoundation.types";

export class FinanceFoundationRepository extends BaseFinanceRepository {
  constructor(db: FinanceD1Database) {
    super(db);
  }

  async findTenantByCode(tenantCode: string): Promise<FinanceTenantEntity | null> {
    const row = await this.first<FinanceTenantRow>(
      `SELECT *
       FROM finance_tenants
       WHERE tenant_code = ?
         AND deleted_at IS NULL`,
      [this.normalizeTenantCode(tenantCode)],
    );

    return row ? mapFinanceTenantRow(row) : null;
  }

  async createTenant(record: {
    id: string;
    tenantCode: string;
    tenantType: FinanceTenantType;
    sourceAssociationId: string | null;
    displayName: string;
    legalName: string | null;
    status: FinanceTenantStatus;
    userId: string | null;
    now: string;
  }): Promise<FinanceTenantEntity> {
    await this.run(
      `INSERT INTO finance_tenants (
        id,
        tenant_code,
        tenant_type,
        source_association_id,
        display_name,
        legal_name,
        status,
        created_at,
        created_by,
        updated_at,
        updated_by,
        version
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      [
        record.id,
        this.normalizeTenantCode(record.tenantCode),
        record.tenantType,
        record.sourceAssociationId,
        record.displayName,
        record.legalName,
        record.status,
        record.now,
        record.userId,
        record.now,
        record.userId,
      ],
    );

    const created = await this.findTenantByCode(record.tenantCode);
    return this.ensureFound(created, "Unable to read created finance tenant.");
  }

  async updateTenant(record: {
    tenantCode: string;
    displayName?: string;
    legalName?: string | null;
    status?: FinanceTenantStatus;
    userId: string | null;
    now: string;
  }): Promise<FinanceTenantEntity> {
    const current = this.ensureFound(
      await this.findTenantByCode(record.tenantCode),
      "Finance tenant not found.",
    );

    await this.run(
      `UPDATE finance_tenants
       SET display_name = ?,
           legal_name = ?,
           status = ?,
           updated_at = ?,
           updated_by = ?,
           version = version + 1
       WHERE tenant_code = ?
         AND deleted_at IS NULL`,
      [
        record.displayName ?? current.displayName,
        record.legalName === undefined ? current.legalName : record.legalName,
        record.status ?? current.status,
        record.now,
        record.userId,
        this.normalizeTenantCode(record.tenantCode),
      ],
    );

    const updated = await this.findTenantByCode(record.tenantCode);
    return this.ensureFound(updated, "Unable to read updated finance tenant.");
  }

  async listOrganizations(financeTenantId: string): Promise<FinanceOrganizationEntity[]> {
    const rows = await this.all<FinanceOrganizationRow>(
      `SELECT *
       FROM finance_organizations
       WHERE finance_tenant_id = ?
         AND deleted_at IS NULL
       ORDER BY is_primary DESC, organization_name ASC`,
      [financeTenantId],
    );

    return rows.map(mapFinanceOrganizationRow);
  }

  async findOrganizationById(
    financeTenantId: string,
    organizationId: string,
  ): Promise<FinanceOrganizationEntity | null> {
    const row = await this.first<FinanceOrganizationRow>(
      `SELECT *
       FROM finance_organizations
       WHERE finance_tenant_id = ?
         AND id = ?
         AND deleted_at IS NULL`,
      [financeTenantId, organizationId],
    );

    return row ? mapFinanceOrganizationRow(row) : null;
  }

  async createOrganization(record: {
    id: string;
    financeTenantId: string;
    organizationCode: string;
    organizationName: string;
    legalName: string | null;
    registrationNumber: string | null;
    taxRegistrationNumber: string | null;
    countryCode: string;
    baseCurrency: string;
    currencySymbol: string;
    phone: string | null;
    email: string | null;
    website: string | null;
    addressLine1: string | null;
    addressLine2: string | null;
    city: string | null;
    state: string | null;
    postalCode: string | null;
    isPrimary: boolean;
    userId: string | null;
    now: string;
  }): Promise<FinanceOrganizationEntity> {
    await this.run(
      `INSERT INTO finance_organizations (
        id,
        finance_tenant_id,
        organization_code,
        organization_name,
        legal_name,
        registration_number,
        tax_registration_number,
        country_code,
        base_currency,
        currency_symbol,
        phone,
        email,
        website,
        address_line1,
        address_line2,
        city,
        state,
        postal_code,
        is_primary,
        status,
        created_at,
        created_by,
        updated_at,
        updated_by,
        version
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE', ?, ?, ?, ?, 1)`,
      [
        record.id,
        record.financeTenantId,
        this.normalizeCode(record.organizationCode),
        record.organizationName,
        record.legalName,
        record.registrationNumber,
        record.taxRegistrationNumber,
        record.countryCode,
        record.baseCurrency,
        record.currencySymbol,
        record.phone,
        record.email,
        record.website,
        record.addressLine1,
        record.addressLine2,
        record.city,
        record.state,
        record.postalCode,
        this.boolToInt(record.isPrimary),
        record.now,
        record.userId,
        record.now,
        record.userId,
      ],
    );

    const created = await this.findOrganizationById(record.financeTenantId, record.id);
    return this.ensureFound(created, "Unable to read created finance organization.");
  }

  async updateOrganization(record: {
    id: string;
    financeTenantId: string;
    organizationCode?: string | null;
    organizationName?: string;
    legalName?: string | null;
    registrationNumber?: string | null;
    taxRegistrationNumber?: string | null;
    countryCode?: string | null;
    baseCurrency?: string | null;
    currencySymbol?: string | null;
    phone?: string | null;
    email?: string | null;
    website?: string | null;
    addressLine1?: string | null;
    addressLine2?: string | null;
    city?: string | null;
    state?: string | null;
    postalCode?: string | null;
    isPrimary?: boolean;
    status?: FinanceRecordStatus;
    userId: string | null;
    now: string;
  }): Promise<FinanceOrganizationEntity> {
    const current = this.ensureFound(
      await this.findOrganizationById(record.financeTenantId, record.id),
      "Finance organization not found.",
    );

    await this.run(
      `UPDATE finance_organizations
       SET organization_code = ?,
           organization_name = ?,
           legal_name = ?,
           registration_number = ?,
           tax_registration_number = ?,
           country_code = ?,
           base_currency = ?,
           currency_symbol = ?,
           phone = ?,
           email = ?,
           website = ?,
           address_line1 = ?,
           address_line2 = ?,
           city = ?,
           state = ?,
           postal_code = ?,
           is_primary = ?,
           status = ?,
           updated_at = ?,
           updated_by = ?,
           version = version + 1
       WHERE finance_tenant_id = ?
         AND id = ?
         AND deleted_at IS NULL`,
      [
        record.organizationCode === undefined || record.organizationCode === null
          ? current.organizationCode
          : this.normalizeCode(record.organizationCode),
        record.organizationName ?? current.organizationName,
        record.legalName === undefined ? current.legalName : record.legalName,
        record.registrationNumber === undefined
          ? current.registrationNumber
          : record.registrationNumber,
        record.taxRegistrationNumber === undefined
          ? current.taxRegistrationNumber
          : record.taxRegistrationNumber,
        record.countryCode === undefined || record.countryCode === null
          ? current.countryCode
          : record.countryCode,
        record.baseCurrency === undefined || record.baseCurrency === null
          ? current.baseCurrency
          : record.baseCurrency,
        record.currencySymbol === undefined || record.currencySymbol === null
          ? current.currencySymbol
          : record.currencySymbol,
        record.phone === undefined ? current.phone : record.phone,
        record.email === undefined ? current.email : record.email,
        record.website === undefined ? current.website : record.website,
        record.addressLine1 === undefined ? current.addressLine1 : record.addressLine1,
        record.addressLine2 === undefined ? current.addressLine2 : record.addressLine2,
        record.city === undefined ? current.city : record.city,
        record.state === undefined ? current.state : record.state,
        record.postalCode === undefined ? current.postalCode : record.postalCode,
        record.isPrimary === undefined
          ? this.boolToInt(current.isPrimary)
          : this.boolToInt(record.isPrimary),
        record.status ?? current.status,
        record.now,
        record.userId,
        record.financeTenantId,
        record.id,
      ],
    );

    const updated = await this.findOrganizationById(record.financeTenantId, record.id);
    return this.ensureFound(updated, "Unable to read updated finance organization.");
  }

  async findSettingsByOrganizationId(
    financeTenantId: string,
    organizationId: string,
  ): Promise<FinanceSettingsEntity | null> {
    const row = await this.first<FinanceSettingsRow>(
      `SELECT *
       FROM finance_settings
       WHERE finance_tenant_id = ?
         AND organization_id = ?
         AND deleted_at IS NULL`,
      [financeTenantId, organizationId],
    );

    return row ? mapFinanceSettingsRow(row) : null;
  }

  async createSettings(record: {
    id: string;
    financeTenantId: string;
    organizationId: string;
    baseCurrency: string;
    currencySymbol: string;
    countryCode: string;
    userId: string | null;
    now: string;
  }): Promise<FinanceSettingsEntity> {
    await this.run(
      `INSERT INTO finance_settings (
        id,
        finance_tenant_id,
        organization_id,
        base_currency,
        currency_symbol,
        country_code,
        timezone,
        locale,
        date_format,
        accounting_standard,
        decimal_precision,
        financial_year_start_month,
        financial_year_start_day,
        default_number_length,
        voucher_number_reset_policy,
        allow_negative_cash,
        allow_manual_voucher_number,
        require_approval_before_posting,
        status,
        created_at,
        created_by,
        updated_at,
        updated_by,
        version
      ) VALUES (?, ?, ?, ?, ?, ?, 'Asia/Kolkata', 'en-IN', 'DD/MM/YYYY', 'INDIAN_GAAP', 2, 4, 1, 6, 'FINANCIAL_YEAR', 0, 0, 0, 'ACTIVE', ?, ?, ?, ?, 1)`,
      [
        record.id,
        record.financeTenantId,
        record.organizationId,
        record.baseCurrency,
        record.currencySymbol,
        record.countryCode,
        record.now,
        record.userId,
        record.now,
        record.userId,
      ],
    );

    const created = await this.findSettingsByOrganizationId(
      record.financeTenantId,
      record.organizationId,
    );

    return this.ensureFound(created, "Unable to read created finance settings.");
  }

  async updateSettings(record: {
    financeTenantId: string;
    organizationId: string;
    baseCurrency?: string | null;
    currencySymbol?: string | null;
    countryCode?: string | null;
    timezone?: string | null;
    locale?: string | null;
    dateFormat?: string | null;
    accountingStandard?: string | null;
    decimalPrecision?: number | null;
    financialYearStartMonth?: number | null;
    financialYearStartDay?: number | null;
    defaultNumberLength?: number | null;
    voucherNumberResetPolicy?: string | null;
    allowNegativeCash?: boolean;
    allowManualVoucherNumber?: boolean;
    requireApprovalBeforePosting?: boolean;
    status?: FinanceRecordStatus;
    userId: string | null;
    now: string;
  }): Promise<FinanceSettingsEntity> {
    const current = this.ensureFound(
      await this.findSettingsByOrganizationId(record.financeTenantId, record.organizationId),
      "Finance settings not found.",
    );

    await this.run(
      `UPDATE finance_settings
       SET base_currency = ?,
           currency_symbol = ?,
           country_code = ?,
           timezone = ?,
           locale = ?,
           date_format = ?,
           accounting_standard = ?,
           decimal_precision = ?,
           financial_year_start_month = ?,
           financial_year_start_day = ?,
           default_number_length = ?,
           voucher_number_reset_policy = ?,
           allow_negative_cash = ?,
           allow_manual_voucher_number = ?,
           require_approval_before_posting = ?,
           status = ?,
           updated_at = ?,
           updated_by = ?,
           version = version + 1
       WHERE finance_tenant_id = ?
         AND organization_id = ?
         AND deleted_at IS NULL`,
      [
        record.baseCurrency ?? current.baseCurrency,
        record.currencySymbol ?? current.currencySymbol,
        record.countryCode ?? current.countryCode,
        record.timezone ?? current.timezone,
        record.locale ?? current.locale,
        record.dateFormat ?? current.dateFormat,
        record.accountingStandard ?? current.accountingStandard,
        record.decimalPrecision ?? current.decimalPrecision,
        record.financialYearStartMonth ?? current.financialYearStartMonth,
        record.financialYearStartDay ?? current.financialYearStartDay,
        record.defaultNumberLength ?? current.defaultNumberLength,
        record.voucherNumberResetPolicy ?? current.voucherNumberResetPolicy,
        record.allowNegativeCash === undefined
          ? this.boolToInt(current.allowNegativeCash)
          : this.boolToInt(record.allowNegativeCash),
        record.allowManualVoucherNumber === undefined
          ? this.boolToInt(current.allowManualVoucherNumber)
          : this.boolToInt(record.allowManualVoucherNumber),
        record.requireApprovalBeforePosting === undefined
          ? this.boolToInt(current.requireApprovalBeforePosting)
          : this.boolToInt(record.requireApprovalBeforePosting),
        record.status ?? current.status,
        record.now,
        record.userId,
        record.financeTenantId,
        record.organizationId,
      ],
    );

    const updated = await this.findSettingsByOrganizationId(
      record.financeTenantId,
      record.organizationId,
    );

    return this.ensureFound(updated, "Unable to read updated finance settings.");
  }
}