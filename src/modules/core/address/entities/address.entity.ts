export type AddressOwnerType =
  | "PARTY"
  | "EMPLOYEE"
  | "MEMBER"
  | "WAREHOUSE"
  | "PROJECT"
  | "BANK"
  | "ASSET"
  | "OTHER";

export type AddressType =
  | "REGISTERED_OFFICE"
  | "CORPORATE_OFFICE"
  | "HEAD_OFFICE"
  | "BRANCH"
  | "FACTORY"
  | "PLANT"
  | "WAREHOUSE"
  | "SHOP"
  | "PRINCIPAL_PLACE_OF_BUSINESS"
  | "PLACE_OF_BUSINESS"
  | "BILLING"
  | "SHIPPING"
  | "COMMUNICATION"
  | "RESIDENTIAL"
  | "TEMPORARY"
  | "SITE"
  | "OTHER";

export type AddressStatus = "ACTIVE" | "INACTIVE" | "ARCHIVED";

export interface AddressEntity {
  id: string;
  tenantId: string;
  ownerType: AddressOwnerType;
  ownerId: string;
  addressType: AddressType;
  line1: string;
  line2: string | null;
  landmark: string | null;
  locality: string | null;
  city: string | null;
  district: string | null;
  state: string | null;
  postalCode: string | null;
  countryCode: string;
  latitude: number | null;
  longitude: number | null;
  isDefault: boolean;
  status: AddressStatus;
  version: number;
  createdAt: string;
  createdBy: string | null;
  updatedAt: string;
  updatedBy: string | null;
}

export interface AddressRow {
  id: string;
  tenant_id: string;
  owner_type: AddressOwnerType;
  owner_id: string;
  address_type: AddressType;
  line1: string;
  line2: string | null;
  landmark: string | null;
  locality: string | null;
  city: string | null;
  district: string | null;
  state: string | null;
  postal_code: string | null;
  country_code: string;
  latitude: number | null;
  longitude: number | null;
  is_default: number;
  status: AddressStatus;
  version: number;
  created_at: string;
  created_by: string | null;
  updated_at: string;
  updated_by: string | null;
}

export function mapAddressRow(row: AddressRow): AddressEntity {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    ownerType: row.owner_type,
    ownerId: row.owner_id,
    addressType: row.address_type,
    line1: row.line1,
    line2: row.line2,
    landmark: row.landmark,
    locality: row.locality,
    city: row.city,
    district: row.district,
    state: row.state,
    postalCode: row.postal_code,
    countryCode: row.country_code,
    latitude: row.latitude,
    longitude: row.longitude,
    isDefault: Boolean(row.is_default),
    status: row.status,
    version: row.version,
    createdAt: row.created_at,
    createdBy: row.created_by,
    updatedAt: row.updated_at,
    updatedBy: row.updated_by,
  };
}