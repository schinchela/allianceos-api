import type {
  AddressOwnerType,
  AddressStatus,
  AddressType,
} from "../entities/address.entity";

export interface CreateAddressDto {
  ownerType: AddressOwnerType;
  ownerId: string;

  addressType: AddressType;

  line1: string;
  line2?: string | null;
  landmark?: string | null;

  locality?: string | null;
  city?: string | null;
  district?: string | null;
  state?: string | null;

  postalCode?: string | null;

  countryCode: string;

  latitude?: number | null;
  longitude?: number | null;

  isDefault?: boolean;

  status?: AddressStatus;
}

export interface UpdateAddressDto {
  addressType?: AddressType;

  line1?: string;
  line2?: string | null;
  landmark?: string | null;

  locality?: string | null;
  city?: string | null;
  district?: string | null;
  state?: string | null;

  postalCode?: string | null;

  countryCode?: string;

  latitude?: number | null;
  longitude?: number | null;

  isDefault?: boolean;

  status?: AddressStatus;
}