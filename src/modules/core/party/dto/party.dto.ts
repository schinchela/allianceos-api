import type {
  PartyEntity,
  PartyKind,
  PartyListSortDirection,
  PartyListSortField,
  PartyRelationshipStatus,
  PartyStatus,
} from "../entities/party.entity";

export interface PartyDto {
  id: string;

  tenantId: string;

  partyCode: string;
  displayName: string;
  legalName: string | null;

  partyKind: PartyKind;
  status: PartyStatus;

  version: number;

  createdAt: string;
  createdBy: string | null;

  updatedAt: string;
  updatedBy: string | null;
}

export interface CreatePartyDto {
  partyCode: string;
  displayName: string;
  legalName: string | null;

  partyKind: PartyKind;
  status: Exclude<
    PartyStatus,
    "ARCHIVED"
  >;
}

export interface UpdatePartyDto {
  version: number;

  partyCode?: string;
  displayName?: string;
  legalName?: string | null;

  partyKind?: PartyKind;
  status?: PartyStatus;
}

export interface PartyListQueryDto {
  search: string | null;

  statuses: PartyStatus[];
  partyKinds: PartyKind[];

  sortBy: PartyListSortField;
  sortDirection: PartyListSortDirection;

  page: number;
  pageSize: number;
}

export interface PartyListResultDto {
  parties: PartyEntity[];

  pagination: {
    page: number;
    pageSize: number;

    totalRecords: number;
    totalPages: number;

    hasPreviousPage: boolean;
    hasNextPage: boolean;
  };
}

export interface PartyReferenceDto {
  id: string;
  code: string;
  label: string;

  partyKind: PartyKind;
  status: PartyStatus;

  version: number;
}

export interface PartyRelationshipDto {
  id: string;

  tenantId: string;

  fromPartyId: string;
  relationshipType: string;
  toPartyId: string;

  effectiveFrom: string | null;
  effectiveTo: string | null;

  status: PartyRelationshipStatus;

  version: number;

  createdAt: string;
  createdBy: string | null;

  updatedAt: string;
  updatedBy: string | null;
}

export interface CreatePartyRelationshipDto {
  fromPartyId: string;
  relationshipType: string;
  toPartyId: string;

  effectiveFrom: string | null;
  effectiveTo: string | null;

  status: Exclude<
    PartyRelationshipStatus,
    "ARCHIVED"
  >;
}

export interface UpdatePartyRelationshipDto {
  version: number;

  relationshipType?: string;

  effectiveFrom?: string | null;
  effectiveTo?: string | null;

  status?: PartyRelationshipStatus;
}