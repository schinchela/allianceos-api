import type { D1Database } from "@cloudflare/workers-types";

import {
  mapLocaleRow,
  type LocaleEntity,
  type LocaleRow,
} from "../entities/locale.entity";

export class LocaleRepository {
  constructor(private readonly db: D1Database) {}

  async listActive(): Promise<LocaleEntity[]> {
    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM platform_locales
        WHERE status = 'ACTIVE'
        ORDER BY locale_name
        `,
      )
      .all<LocaleRow>();

    return (result.results ?? []).map(mapLocaleRow);
  }

  async findByCode(localeCode: string): Promise<LocaleEntity | null> {
    const row = await this.db
      .prepare(
        `
        SELECT *
        FROM platform_locales
        WHERE locale_code = ?
          AND status = 'ACTIVE'
        LIMIT 1
        `,
      )
      .bind(localeCode)
      .first<LocaleRow>();

    return row ? mapLocaleRow(row) : null;
  }

  async findByCountry(countryCode: string): Promise<LocaleEntity[]> {
    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM platform_locales
        WHERE country_code = ?
          AND status = 'ACTIVE'
        ORDER BY locale_name
        `,
      )
      .bind(countryCode.toUpperCase())
      .all<LocaleRow>();

    return (result.results ?? []).map(mapLocaleRow);
  }
}