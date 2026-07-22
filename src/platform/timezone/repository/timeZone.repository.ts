import type { D1Database } from "@cloudflare/workers-types";

import {
  mapTimeZoneRow,
  type TimeZoneEntity,
  type TimeZoneRow,
} from "../entities/timeZone.entity";

export class TimeZoneRepository {
  constructor(private readonly db: D1Database) {}

  async listActive(): Promise<TimeZoneEntity[]> {
    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM platform_timezones
        WHERE status = 'ACTIVE'
        ORDER BY timezone_name
        `,
      )
      .all<TimeZoneRow>();

    return (result.results ?? []).map(mapTimeZoneRow);
  }

  async findByTimeZoneId(
    timeZoneId: string,
  ): Promise<TimeZoneEntity | null> {
    const row = await this.db
      .prepare(
        `
        SELECT *
        FROM platform_timezones
        WHERE timezone_id = ?
          AND status = 'ACTIVE'
        LIMIT 1
        `,
      )
      .bind(timeZoneId)
      .first<TimeZoneRow>();

    return row ? mapTimeZoneRow(row) : null;
  }

  async findByCountry(
    countryCode: string,
  ): Promise<TimeZoneEntity[]> {
    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM platform_timezones
        WHERE country_code = ?
          AND status = 'ACTIVE'
        ORDER BY timezone_name
        `,
      )
      .bind(countryCode.toUpperCase())
      .all<TimeZoneRow>();

    return (result.results ?? []).map(mapTimeZoneRow);
  }
}