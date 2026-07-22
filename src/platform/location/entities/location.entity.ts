export type LocationRegionType =
  | "COUNTRY"
  | "STATE"
  | "PROVINCE"
  | "DISTRICT"
  | "COUNTY"
  | "CITY"
  | "POSTAL_CODE";

export type LocationRegionStatus = "ACTIVE" | "INACTIVE";

export interface LocationRegionEntity {
  id: string;
  countryCode: string;
  regionType: LocationRegionType;
  regionCode: string;
  regionName: string;
  parentRegionId: string | null;
  status: LocationRegionStatus;
  createdAt: string;
  updatedAt: string;
}

export interface LocationRegionRow {
  id: string;
  country_code: string;
  region_type: LocationRegionType;
  region_code: string;
  region_name: string;
  parent_region_id: string | null;
  status: LocationRegionStatus;
  created_at: string;
  updated_at: string;
}

export function mapLocationRegionRow(
  row: LocationRegionRow,
): LocationRegionEntity {
  return {
    id: row.id,
    countryCode: row.country_code,
    regionType: row.region_type,
    regionCode: row.region_code,
    regionName: row.region_name,
    parentRegionId: row.parent_region_id,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}