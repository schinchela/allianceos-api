export type TimeZoneStatus =
  | "ACTIVE"
  | "INACTIVE";

export interface TimeZoneEntity {
  id: string;

  timeZoneId: string;
  timeZoneName: string;

  utcOffset: string;

  countryCode: string | null;

  observesDst: boolean;

  status: TimeZoneStatus;

  createdAt: string;
  updatedAt: string;
}

export interface TimeZoneRow {
  id: string;

  timezone_id: string;
  timezone_name: string;

  utc_offset: string;

  country_code: string | null;

  observes_dst: number;

  status: TimeZoneStatus;

  created_at: string;
  updated_at: string;
}

export function mapTimeZoneRow(
  row: TimeZoneRow,
): TimeZoneEntity {
  return {
    id: row.id,

    timeZoneId: row.timezone_id,
    timeZoneName: row.timezone_name,

    utcOffset: row.utc_offset,

    countryCode: row.country_code,

    observesDst: row.observes_dst === 1,

    status: row.status,

    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}