import type { FinanceRecordStatus } from "../types/financeFoundation.types";

export interface CreateFinanceOrganizationDto {
  organizationCode?: string | null;
  organizationName: string;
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
}

export interface UpdateFinanceOrganizationDto {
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
}