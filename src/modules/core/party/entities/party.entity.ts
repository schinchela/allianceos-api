export const PARTY_KINDS = [
  "ORGANIZATION",
  "INDIVIDUAL",
] as const;

export type PartyKind =
  (typeof PARTY_KINDS)[number];

export const PARTY_STATUSES = [
  "ACTIVE",
  "INACTIVE",
  "BLOCKED",
  "ARCHIVED",
] as const;

export type PartyStatus =
  (typeof PARTY_STATUSES)[number];

export const PARTY_RELATIONSHIP_STATUSES =
  [
    "ACTIVE",
    "INACTIVE",
    "ARCHIVED",
  ] as const;

export type PartyRelationshipStatus =
  (typeof PARTY_RELATIONSHIP_STATUSES)[number];

export const PARTY_LIST_SORT_FIELDS = [
  "PARTY_CODE",
  "DISPLAY_NAME",
  "LEGAL_NAME",
  "PARTY_KIND",
  "STATUS",
  "CREATED_AT",
  "UPDATED_AT",
] as const;

export type PartyListSortField =
  (typeof PARTY_LIST_SORT_FIELDS)[number];

export const PARTY_LIST_SORT_DIRECTIONS =
  [
    "ASC",
    "DESC",
  ] as const;

export type PartyListSortDirection =
  (typeof PARTY_LIST_SORT_DIRECTIONS)[number];

export interface PartyEntity {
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

export interface PartyRow {
  id: string;

  tenant_id: string;

  party_code: string;
  display_name: string;
  legal_name: string | null;

  party_kind: PartyKind;
  status: PartyStatus;

  version: number;

  created_at: string;
  created_by: string | null;

  updated_at: string;
  updated_by: string | null;
}

export interface PartyRelationshipEntity {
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

export interface PartyRelationshipRow {
  id: string;

  tenant_id: string;

  from_party_id: string;
  relationship_type: string;
  to_party_id: string;

  effective_from: string | null;
  effective_to: string | null;

  status: PartyRelationshipStatus;

  version: number;

  created_at: string;
  created_by: string | null;

  updated_at: string;
  updated_by: string | null;
}

export function mapPartyRow(
  row: PartyRow,
): PartyEntity {
  return {
    id: row.id,

    tenantId: row.tenant_id,

    partyCode: row.party_code,
    displayName: row.display_name,
    legalName: row.legal_name,

    partyKind: row.party_kind,
    status: row.status,

    version: row.version,

    createdAt: row.created_at,
    createdBy: row.created_by,

    updatedAt: row.updated_at,
    updatedBy: row.updated_by,
  };
}

export function mapPartyRelationshipRow(
  row: PartyRelationshipRow,
): PartyRelationshipEntity {
  return {
    id: row.id,

    tenantId: row.tenant_id,

    fromPartyId: row.from_party_id,
    relationshipType:
      row.relationship_type,
    toPartyId: row.to_party_id,

    effectiveFrom: row.effective_from,
    effectiveTo: row.effective_to,

    status: row.status,

    version: row.version,

    createdAt: row.created_at,
    createdBy: row.created_by,

    updatedAt: row.updated_at,
    updatedBy: row.updated_by,
  };
}