import type { D1Database } from "@cloudflare/workers-types";

import {
  mapLocationRegionRow,
  type LocationRegionEntity,
  type LocationRegionRow,
  type LocationRegionType,
} from "../entities/location.entity";

export class LocationRepository {
  constructor(
    private readonly db: D1Database,
  ) {}

  async findById(
    id: string,
  ): Promise<LocationRegionEntity | null> {
    const row = await this.db
      .prepare(
        `
        SELECT *
        FROM geography_regions
        WHERE id = ?
          AND status = 'ACTIVE'
        `,
      )
      .bind(id)
      .first<LocationRegionRow>();

    return row ? mapLocationRegionRow(row) : null;
  }

  async findByCountry(
    countryCode: string,
  ): Promise<LocationRegionEntity[]> {
    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM geography_regions
        WHERE country_code = ?
          AND status = 'ACTIVE'
        ORDER BY
          region_type,
          region_name
        `,
      )
      .bind(countryCode)
      .all<LocationRegionRow>();

    return (result.results ?? []).map(
      mapLocationRegionRow,
    );
  }

  async findByType(
    countryCode: string,
    regionType: LocationRegionType,
  ): Promise<LocationRegionEntity[]> {
    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM geography_regions
        WHERE country_code = ?
          AND region_type = ?
          AND status = 'ACTIVE'
        ORDER BY region_name
        `,
      )
      .bind(countryCode, regionType)
      .all<LocationRegionRow>();

    return (result.results ?? []).map(
      mapLocationRegionRow,
    );
  }

  async findChildren(
    parentRegionId: string,
  ): Promise<LocationRegionEntity[]> {
    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM geography_regions
        WHERE parent_region_id = ?
          AND status = 'ACTIVE'
        ORDER BY region_name
        `,
      )
      .bind(parentRegionId)
      .all<LocationRegionRow>();

    return (result.results ?? []).map(
      mapLocationRegionRow,
    );
  }

  async search(
    countryCode: string,
    query: string,
    limit = 20,
  ): Promise<LocationRegionEntity[]> {
    const search = `%${query.trim()}%`;

    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM geography_regions
        WHERE country_code = ?
          AND status = 'ACTIVE'
          AND (
               region_name LIKE ?
            OR region_code LIKE ?
          )
        ORDER BY region_name
        LIMIT ?
        `,
      )
      .bind(
        countryCode,
        search,
        search,
        limit,
      )
      .all<LocationRegionRow>();

    return (result.results ?? []).map(
      mapLocationRegionRow,
    );
  }
}