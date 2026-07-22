export interface SalesGstRegistrationResolutionInput {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  customerId: string;
}

export interface ResolvedSalesGstParty {
  partyId: string;
  gstin: string | null;
  stateCode: string | null;
  countryCode: "IN";
  isRegistered: boolean;
  source:
    | "DEFAULT_INVOICING_BRANCH"
    | "ORGANIZATION_CANONICAL_PARTY"
    | "PARTY_DEFAULT_GSTIN"
    | "PARTY_ACTIVE_GSTIN"
    | "PARTY_ADDRESS"
    | "NOT_CONFIGURED";
  branchId: string | null;
  addressId: string | null;
}

export interface SalesGstRegistrationResolution {
  supplier: ResolvedSalesGstParty;
  recipient: ResolvedSalesGstParty;
}

interface OrganizationRow {
  canonical_party_id: string;
}

interface BranchRow {
  id: string;
  address_id: string | null;
  tax_registration_id: string | null;
}

interface RegistrationRow {
  id: string;
  owner_id: string;
  registration_number: string;
  country_code: string | null;
}

interface AddressRow {
  id: string;
  state: string | null;
  country_code: string | null;
}

const INDIA_STATE_CODES: Record<string, string> = {
  "JAMMU AND KASHMIR": "01",
  "HIMACHAL PRADESH": "02",
  PUNJAB: "03",
  CHANDIGARH: "04",
  UTTARAKHAND: "05",
  HARYANA: "06",
  DELHI: "07",
  RAJASTHAN: "08",
  "UTTAR PRADESH": "09",
  BIHAR: "10",
  SIKKIM: "11",
  "ARUNACHAL PRADESH": "12",
  NAGALAND: "13",
  MANIPUR: "14",
  MIZORAM: "15",
  TRIPURA: "16",
  MEGHALAYA: "17",
  ASSAM: "18",
  "WEST BENGAL": "19",
  JHARKHAND: "20",
  ODISHA: "21",
  CHHATTISGARH: "22",
  "MADHYA PRADESH": "23",
  GUJARAT: "24",
  "DADRA AND NAGAR HAVELI AND DAMAN AND DIU": "26",
  MAHARASHTRA: "27",
  KARNATAKA: "29",
  GOA: "30",
  LAKSHADWEEP: "31",
  KERALA: "32",
  "TAMIL NADU": "33",
  PUDUCHERRY: "34",
  "ANDAMAN AND NICOBAR ISLANDS": "35",
  TELANGANA: "36",
  "ANDHRA PRADESH": "37",
  LADAKH: "38",
};

function stateCodeFromGstin(
  gstin: string | null,
): string | null {
  if (
    !gstin ||
    !/^\d{2}[A-Z0-9]{13}$/.test(
      gstin.toUpperCase(),
    )
  ) {
    return null;
  }

  return gstin.slice(0, 2);
}

function stateCodeFromAddress(
  address: AddressRow | null,
): string | null {
  if (!address?.state) {
    return null;
  }

  return INDIA_STATE_CODES[
    address.state
      .trim()
      .toUpperCase()
  ] ?? null;
}

export class SalesGstRegistrationResolutionService {
  public constructor(
    private readonly db: D1Database,
  ) {}

  public async resolve(
    input:
      SalesGstRegistrationResolutionInput,
  ): Promise<SalesGstRegistrationResolution> {
    const organization =
      await this.db
        .prepare(
          `SELECT canonical_party_id
             FROM finance_organizations
            WHERE id = ?
              AND finance_tenant_id = ?
            LIMIT 1`,
        )
        .bind(
          input.organizationId,
          input.financeTenantId,
        )
        .first<OrganizationRow>();

    if (!organization) {
      throw new Error(
        "Finance organization was not found while resolving GST registrations.",
      );
    }

    const branch =
      await this.db
        .prepare(
          `SELECT id,
                  address_id,
                  tax_registration_id
             FROM finance_organization_branches
            WHERE organization_id = ?
              AND finance_tenant_id = ?
              AND status = 'ACTIVE'
            ORDER BY is_default_invoicing_branch DESC,
                     created_at ASC
            LIMIT 1`,
        )
        .bind(
          input.organizationId,
          input.financeTenantId,
        )
        .first<BranchRow>();

    const branchRegistration =
      branch?.tax_registration_id
        ? await this.registrationById(
            input.tenantId,
            branch
              .tax_registration_id,
            organization
              .canonical_party_id,
          )
        : null;

    const supplierRegistration =
      branchRegistration ??
      await this.partyGstin(
        input.tenantId,
        organization
          .canonical_party_id,
      );

    const supplierAddress =
      branch?.address_id
        ? await this.addressById(
            input.tenantId,
            branch.address_id,
            organization
              .canonical_party_id,
          )
        : await this.partyAddress(
            input.tenantId,
            organization
              .canonical_party_id,
          );

    const recipientRegistration =
      await this.partyGstin(
        input.tenantId,
        input.customerId,
      );

    const recipientAddress =
      await this.partyAddress(
        input.tenantId,
        input.customerId,
      );

    return {
      supplier: {
        partyId:
          organization
            .canonical_party_id,
        gstin:
          supplierRegistration
            ?.registration_number ??
          null,
        stateCode:
          stateCodeFromGstin(
            supplierRegistration
              ?.registration_number ??
            null,
          ) ??
          stateCodeFromAddress(
            supplierAddress,
          ),
        countryCode: "IN",
        isRegistered:
          Boolean(
            supplierRegistration,
          ),
        source:
          branchRegistration
            ? "DEFAULT_INVOICING_BRANCH"
            : supplierRegistration
              ? "ORGANIZATION_CANONICAL_PARTY"
              : supplierAddress
                ? "PARTY_ADDRESS"
                : "NOT_CONFIGURED",
        branchId:
          branch?.id ??
          null,
        addressId:
          supplierAddress?.id ??
          null,
      },
      recipient: {
        partyId:
          input.customerId,
        gstin:
          recipientRegistration
            ?.registration_number ??
          null,
        stateCode:
          stateCodeFromGstin(
            recipientRegistration
              ?.registration_number ??
            null,
          ) ??
          stateCodeFromAddress(
            recipientAddress,
          ),
        countryCode: "IN",
        isRegistered:
          Boolean(
            recipientRegistration,
          ),
        source:
          recipientRegistration
            ? "PARTY_DEFAULT_GSTIN"
            : recipientAddress
              ? "PARTY_ADDRESS"
              : "NOT_CONFIGURED",
        branchId:
          null,
        addressId:
          recipientAddress?.id ??
          null,
      },
    };
  }

  private async registrationById(
    tenantId: string,
    registrationId: string,
    ownerId: string,
  ): Promise<RegistrationRow | null> {
    return this.db
      .prepare(
        `SELECT id,
                owner_id,
                registration_number,
                country_code
           FROM core_tax_registrations
          WHERE id = ?
            AND owner_id = ?
            AND lower(tenant_id) =
                lower(?)
            AND registration_type =
                'GSTIN'
            AND status = 'ACTIVE'
          LIMIT 1`,
      )
      .bind(
        registrationId,
        ownerId,
        tenantId,
      )
      .first<RegistrationRow>();
  }

  private async partyGstin(
    tenantId: string,
    partyId: string,
  ): Promise<RegistrationRow | null> {
    return this.db
      .prepare(
        `SELECT id,
                owner_id,
                registration_number,
                country_code
           FROM core_tax_registrations
          WHERE owner_type = 'PARTY'
            AND owner_id = ?
            AND lower(tenant_id) =
                lower(?)
            AND registration_type =
                'GSTIN'
            AND status = 'ACTIVE'
          ORDER BY is_default DESC,
                   is_verified DESC,
                   created_at ASC
          LIMIT 1`,
      )
      .bind(
        partyId,
        tenantId,
      )
      .first<RegistrationRow>();
  }

  private async addressById(
    tenantId: string,
    addressId: string,
    ownerId: string,
  ): Promise<AddressRow | null> {
    return this.db
      .prepare(
        `SELECT id,
                state,
                country_code
           FROM addresses
          WHERE id = ?
            AND owner_id = ?
            AND lower(tenant_id) =
                lower(?)
            AND status = 'ACTIVE'
          LIMIT 1`,
      )
      .bind(
        addressId,
        ownerId,
        tenantId,
      )
      .first<AddressRow>();
  }

  private async partyAddress(
    tenantId: string,
    partyId: string,
  ): Promise<AddressRow | null> {
    return this.db
      .prepare(
        `SELECT id,
                state,
                country_code
           FROM addresses
          WHERE owner_type = 'PARTY'
            AND owner_id = ?
            AND lower(tenant_id) =
                lower(?)
            AND status = 'ACTIVE'
          ORDER BY is_default DESC,
                   created_at ASC
          LIMIT 1`,
      )
      .bind(
        partyId,
        tenantId,
      )
      .first<AddressRow>();
  }
}
