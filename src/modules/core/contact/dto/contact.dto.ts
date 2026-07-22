import type {
  ContactOwnerType,
  ContactRoleCode,
  ContactStatus,
} from "../entities/contact.entity";

export interface CreateContactDto {
  ownerType: ContactOwnerType;
  ownerId: string;

  contactCode: string;

  salutation?: string | null;

  firstName: string;
  middleName?: string | null;
  lastName: string;

  displayName: string;

  designation?: string | null;

  email?: string | null;
  mobile?: string | null;
  alternateMobile?: string | null;

  officePhone?: string | null;
  extensionNumber?: string | null;

  preferredLanguage?: string | null;
  preferredContactMethod?: string | null;

  isPrimary?: boolean;

  status?: ContactStatus;

  roles: ContactRoleCode[];
}

export interface UpdateContactDto {
  salutation?: string | null;

  firstName?: string;
  middleName?: string | null;
  lastName?: string;

  displayName?: string;

  designation?: string | null;

  email?: string | null;
  mobile?: string | null;
  alternateMobile?: string | null;

  officePhone?: string | null;
  extensionNumber?: string | null;

  preferredLanguage?: string | null;
  preferredContactMethod?: string | null;

  isPrimary?: boolean;

  status?: ContactStatus;

  roles?: ContactRoleCode[];
}