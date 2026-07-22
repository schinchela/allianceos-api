import {
  BaseFinanceService,
} from "../../shared/base/BaseFinanceService";

import {
  OrganizationIdentityRepository,
} from "../repository/organizationIdentity.repository";

export class OrganizationIdentityService extends BaseFinanceService {
  public constructor(
    private readonly repo:
      OrganizationIdentityRepository,
  ) {
    super();
  }

  private generateId(
    prefix: string,
  ): string {
    return `${prefix}_${crypto
      .randomUUID()
      .replaceAll("-", "")}`;
  }

  private requiredText(
    value: unknown,
    field: string,
  ): string {
    if (
      typeof value !== "string" ||
      !value.trim()
    ) {
      this.validation({
        [field]: "Required.",
      });
    }

    return value.trim();
  }

  private optionalText(
    value: unknown,
  ): string | null {
    if (
      typeof value !== "string"
    ) {
      return null;
    }

    const normalized =
      value.trim();

    return normalized || null;
  }

  private requiredRowText(
    row: Record<string, unknown>,
    key: string,
    label: string,
  ): string {
    const value = row[key];

    if (
      typeof value !== "string" ||
      !value.trim()
    ) {
      this.validation({
        [key]: `${label} is missing.`,
      });
    }

    return value.trim();
  }

  private optionalRowText(
    row: Record<string, unknown> | null,
    key: string,
  ): string | null {
    if (!row) {
      return null;
    }

    return this.optionalText(
      row[key],
    );
  }

  private mapRow(
    row: Record<string, unknown> | null,
  ): Record<string, unknown> | null {
    if (!row) {
      return null;
    }

    const mapped:
      Record<string, unknown> = {};

    for (
      const [
        key,
        value,
      ] of Object.entries(row)
    ) {
      const camelKey =
        key.replace(
          /_([a-z])/g,
          (
            _match,
            character: string,
          ) =>
            character.toUpperCase(),
        );

      mapped[camelKey] =
        value;
    }

    if (
      typeof mapped.metadataJson ===
        "string" &&
      mapped.metadataJson
    ) {
      mapped.metadata =
        JSON.parse(
          mapped.metadataJson,
        ) as unknown;

      delete mapped.metadataJson;
    }

    if (
      "isDefaultInvoicingBranch" in
      mapped
    ) {
      mapped.isDefaultInvoicingBranch =
        Number(
          mapped.isDefaultInvoicingBranch,
        ) === 1;
    }

    return mapped;
  }

  public async getProfile(
    tenantCode: string,
    organizationId: string,
  ): Promise<
    Record<string, unknown> | null
  > {
    const context =
      await this.repo.context(
        tenantCode,
        organizationId,
      );

    return this.mapRow(
      await this.repo.profile(
        context.tenant.financeTenantId,
        organizationId,
      ),
    );
  }

  public async upsertProfile(
    tenantCode: string,
    coreTenantId: string,
    organizationId: string,
    userId: string | null,
    body: Record<string, unknown>,
  ): Promise<Record<string, unknown>> {
    const context =
      await this.repo.context(
        tenantCode,
        organizationId,
      );

    const financeTenantId =
      context.tenant.financeTenantId;

    const canonicalPartyId =
      this.requiredText(
        body.canonicalPartyId,
        "canonicalPartyId",
      );

    const party =
      this.ensureFound(
        await this.repo.party(
          coreTenantId,
          canonicalPartyId,
        ),
        "Canonical Party was not found.",
      ) as Record<string, unknown>;

    const partyId =
      this.requiredRowText(
        party,
        "id",
        "Canonical Party ID",
      );

    const ensureOwnedRecord =
      async (
        tableName: string,
        id: unknown,
        label: string,
      ): Promise<string | null> => {
        if (
          id === undefined ||
          id === null ||
          id === ""
        ) {
          return null;
        }

        const recordId =
          this.requiredText(
            id,
            label,
          );

        this.ensureFound(
          await this.repo.owned(
            coreTenantId,
            tableName,
            recordId,
            partyId,
          ),
          `${label} does not belong to the canonical Party.`,
        );

        return recordId;
      };

    const row =
      await this.repo.saveProfile({
        id:
          this.generateId(
            "folp",
          ),

        ft:
          financeTenantId,

        org:
          organizationId,

        user:
          userId,

        now:
          this.now(),

        expectedVersion:
          body.expectedVersion,

        canonicalPartyId:
          partyId,

        tradeName:
          this.optionalText(
            body.tradeName,
          ),

        registeredAddressId:
          await ensureOwnedRecord(
            "addresses",
            body.registeredAddressId,
            "Registered address",
          ),

        principalAddressId:
          await ensureOwnedRecord(
            "addresses",
            body.principalAddressId,
            "Principal address",
          ),

        primaryContactId:
          await ensureOwnedRecord(
            "contacts",
            body.primaryContactId,
            "Primary contact",
          ),

        panRegistrationId:
          await ensureOwnedRecord(
            "core_tax_registrations",
            body.panRegistrationId,
            "PAN registration",
          ),

        incorporationRegistrationId:
          await ensureOwnedRecord(
            "core_tax_registrations",
            body.incorporationRegistrationId,
            "Incorporation registration",
          ),

        remittanceBankAccountId:
          await ensureOwnedRecord(
            "core_bank_accounts",
            body.remittanceBankAccountId,
            "Bank account",
          ),

        authorizedSignatoryId:
          await ensureOwnedRecord(
            "core_signatories",
            body.authorizedSignatoryId,
            "Signatory",
          ),

        logoAttachmentId:
          this.optionalText(
            body.logoAttachmentId,
          ),

        invoiceFooter:
          this.optionalText(
            body.invoiceFooter,
          ),

        metadata:
          body.metadata ?? null,

        status:
          typeof body.status ===
            "string"
            ? body.status
            : "ACTIVE",
      });

    if (!row) {
      this.conflict(
        "Organization legal profile version conflict.",
      );
    }

    return this.mapRow(
      row,
    ) as Record<string, unknown>;
  }

  public async listBranches(
    tenantCode: string,
    organizationId: string,
  ): Promise<
    Record<string, unknown>[]
  > {
    const context =
      await this.repo.context(
        tenantCode,
        organizationId,
      );

    const rows =
      await this.repo.branches(
        context.tenant.financeTenantId,
        organizationId,
      );

    return rows.map(
      (row) =>
        this.mapRow(
          row,
        ) as Record<string, unknown>,
    );
  }

  public async saveBranch(
    tenantCode: string,
    coreTenantId: string,
    organizationId: string,
    userId: string | null,
    body: Record<string, unknown>,
    existingId?: string,
  ): Promise<Record<string, unknown>> {
    const context =
      await this.repo.context(
        tenantCode,
        organizationId,
      );

    const financeTenantId =
      context.tenant.financeTenantId;

    const profile =
      this.ensureFound(
        await this.repo.profile(
          financeTenantId,
          organizationId,
        ),
        "Organization legal profile must be configured first.",
      ) as Record<string, unknown>;

    const canonicalPartyId =
      this.requiredRowText(
        profile,
        "canonical_party_id",
        "Canonical Party ID",
      );

    const ensureOwnedRecord =
      async (
        tableName: string,
        id: unknown,
        label: string,
        required = false,
      ): Promise<string | null> => {
        if (
          id === undefined ||
          id === null ||
          id === ""
        ) {
          if (required) {
            this.validation({
              [label]: "Required.",
            });
          }

          return null;
        }

        const recordId =
          this.requiredText(
            id,
            label,
          );

        this.ensureFound(
          await this.repo.owned(
            coreTenantId,
            tableName,
            recordId,
            canonicalPartyId,
          ),
          `${label} does not belong to the organization Party.`,
        );

        return recordId;
      };

    const row =
      await this.repo.saveBranch({
        id:
          this.generateId(
            "fob",
          ),

        idExisting:
          existingId,

        ft:
          financeTenantId,

        org:
          organizationId,

        user:
          userId,

        now:
          this.now(),

        expectedVersion:
          body.expectedVersion,

        code:
          this.normalizeCode(
            this.requiredText(
              body.branchCode,
              "branchCode",
            ),
          ),

        name:
          this.requiredText(
            body.branchName,
            "branchName",
          ),

        type:
          typeof body.branchType ===
            "string"
            ? body.branchType
            : "PLACE_OF_BUSINESS",

        addressId:
          await ensureOwnedRecord(
            "addresses",
            body.addressId,
            "addressId",
            true,
          ),

        taxId:
          await ensureOwnedRecord(
            "core_tax_registrations",
            body.taxRegistrationId,
            "taxRegistrationId",
          ),

        contactId:
          await ensureOwnedRecord(
            "contacts",
            body.contactId,
            "contactId",
          ),

        bankId:
          await ensureOwnedRecord(
            "core_bank_accounts",
            body.bankAccountId,
            "bankAccountId",
          ),

        signatoryId:
          await ensureOwnedRecord(
            "core_signatories",
            body.signatoryId,
            "signatoryId",
          ),

        isDefault:
          Boolean(
            body.isDefaultInvoicingBranch,
          ),

        effectiveFrom:
          this.optionalText(
            body.effectiveFrom,
          ),

        effectiveTo:
          this.optionalText(
            body.effectiveTo,
          ),

        metadata:
          body.metadata ?? null,

        status:
          typeof body.status ===
            "string"
            ? body.status
            : "ACTIVE",
      });

    if (!row) {
      this.conflict(
        "Branch version conflict.",
      );
    }

    return this.mapRow(
      row,
    ) as Record<string, unknown>;
  }

  public async archiveBranch(
    tenantCode: string,
    organizationId: string,
    branchId: string,
    expectedVersion: number,
    userId: string | null,
  ): Promise<void> {
    const context =
      await this.repo.context(
        tenantCode,
        organizationId,
      );

    const archived =
      await this.repo.archiveBranch(
        context.tenant.financeTenantId,
        organizationId,
        branchId,
        expectedVersion,
        userId,
        this.now(),
      );

    if (!archived) {
      this.conflict(
        "Branch version conflict or branch not found.",
      );
    }
  }

  public async resolveSnapshot(
    tenantCode: string,
    coreTenantId: string,
    organizationId: string,
    userId: string | null,
    body: Record<string, unknown>,
  ): Promise<Record<string, unknown>> {
    const context =
      await this.repo.context(
        tenantCode,
        organizationId,
      );

    const financeTenantId =
      context.tenant.financeTenantId;

    const organization =
      this.ensureFound(
        await this.repo.organization(
          financeTenantId,
          organizationId,
        ),
        "Finance organization was not found.",
      ) as Record<string, unknown>;

    const profile =
      this.ensureFound(
        await this.repo.profile(
          financeTenantId,
          organizationId,
        ),
        "Organization legal profile is not configured.",
      ) as Record<string, unknown>;

    const canonicalPartyId =
      this.requiredRowText(
        profile,
        "canonical_party_id",
        "Canonical Party ID",
      );

    const branches =
      await this.repo.branches(
        financeTenantId,
        organizationId,
      ) as Record<string, unknown>[];

    const requestedBranchId =
      this.optionalText(
        body.branchId,
      );

    const branch =
      requestedBranchId
        ? this.ensureFound(
            await this.repo.branch(
              financeTenantId,
              organizationId,
              requestedBranchId,
            ),
            "Branch was not found.",
          ) as Record<string, unknown>
        : branches.find(
            (candidate) =>
              Number(
                candidate.is_default_invoicing_branch,
              ) === 1 &&
              candidate.status ===
                "ACTIVE",
          ) ?? null;

    const addressId =
      this.optionalRowText(
        branch,
        "address_id",
      ) ??
      this.optionalRowText(
        profile,
        "principal_address_id",
      ) ??
      this.optionalRowText(
        profile,
        "registered_address_id",
      );

    if (!addressId) {
      this.notFound(
        "Invoice address is not configured.",
      );
    }

    const address =
      this.ensureFound(
        await this.repo.owned(
          coreTenantId,
          "addresses",
          addressId,
          canonicalPartyId,
        ),
        "Invoice address is not configured.",
      ) as Record<string, unknown>;

    const taxRegistrationId =
      this.optionalRowText(
        branch,
        "tax_registration_id",
      );

    const taxRegistration =
      taxRegistrationId
        ? await this.repo.owned(
            coreTenantId,
            "core_tax_registrations",
            taxRegistrationId,
            canonicalPartyId,
          ) as Record<string, unknown> | null
        : null;

    const panRegistrationId =
      this.optionalRowText(
        profile,
        "pan_registration_id",
      );

    const pan =
      panRegistrationId
        ? await this.repo.owned(
            coreTenantId,
            "core_tax_registrations",
            panRegistrationId,
            canonicalPartyId,
          ) as Record<string, unknown> | null
        : null;

    const contactId =
      this.optionalRowText(
        branch,
        "contact_id",
      ) ??
      this.optionalRowText(
        profile,
        "primary_contact_id",
      );

    const contact =
      contactId
        ? await this.repo.owned(
            coreTenantId,
            "contacts",
            contactId,
            canonicalPartyId,
          ) as Record<string, unknown> | null
        : null;

    const bankAccountId =
      this.optionalRowText(
        branch,
        "bank_account_id",
      ) ??
      this.optionalRowText(
        profile,
        "remittance_bank_account_id",
      );

    const bankAccount =
      bankAccountId
        ? await this.repo.owned(
            coreTenantId,
            "core_bank_accounts",
            bankAccountId,
            canonicalPartyId,
          ) as Record<string, unknown> | null
        : null;

    const signatoryId =
      this.optionalRowText(
        branch,
        "signatory_id",
      ) ??
      this.optionalRowText(
        profile,
        "authorized_signatory_id",
      );

    const signatory =
      signatoryId
        ? await this.repo.owned(
            coreTenantId,
            "core_signatories",
            signatoryId,
            canonicalPartyId,
          ) as Record<string, unknown> | null
        : null;

    const sellerLegalName =
      this.optionalRowText(
        organization,
        "legal_name",
      ) ??
      this.requiredRowText(
        organization,
        "organization_name",
        "Organization name",
      );

    const sellerTradeName =
      this.optionalRowText(
        profile,
        "trade_name",
      );

    const sellerPan =
      this.optionalRowText(
        pan,
        "registration_number",
      );

    const branchId =
      this.optionalRowText(
        branch,
        "id",
      );

    const snapshot = {
      sellerLegalName,
      sellerTradeName,
      address,
      taxRegistration,
      pan:
        sellerPan,
      contact,
      remittanceBank:
        bankAccount,
      authorizedSignatory:
        signatory,
      branchId,
    };

    const row =
      await this.repo.createSnapshot({
        id:
          this.generateId(
            "fiis",
          ),

        ft:
          financeTenantId,

        org:
          organizationId,

        branchId,

        sourceType:
          this.optionalText(
            body.sourceDocumentType,
          ),

        sourceId:
          this.optionalText(
            body.sourceDocumentId,
          ),

        legalName:
          sellerLegalName,

        tradeName:
          sellerTradeName,

        address,

        tax:
          taxRegistration,

        pan:
          sellerPan,

        stateCode:
          this.optionalText(
            body.sellerStateCode,
          ),

        contact,

        bank:
          bankAccount,

        signatory,

        logoAttachmentId:
          this.optionalRowText(
            profile,
            "logo_attachment_id",
          ),

        invoiceFooter:
          this.optionalRowText(
            profile,
            "invoice_footer",
          ),

        snapshot,

        now:
          this.now(),

        user:
          userId,
      });

    return this.mapRow(
      row,
    ) as Record<string, unknown>;
  }

  public async getSnapshot(
    tenantCode: string,
    organizationId: string,
    snapshotId: string,
  ): Promise<Record<string, unknown>> {
    const context =
      await this.repo.context(
        tenantCode,
        organizationId,
      );

    const snapshot =
      this.ensureFound(
        await this.repo.snapshot(
          context.tenant.financeTenantId,
          organizationId,
          snapshotId,
        ),
        "Invoice identity snapshot was not found.",
      );

    return this.mapRow(
      snapshot,
    ) as Record<string, unknown>;
  }
}