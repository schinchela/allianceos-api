import type { D1Database } from "@cloudflare/workers-types";

import {
  mapCurrencyRow,
  type CurrencyEntity,
  type CurrencyRow,
} from "../entities/currency.entity";

export class CurrencyRepository {
  constructor(private readonly db: D1Database) {}

  async listActive(): Promise<CurrencyEntity[]> {
    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM platform_currencies
        WHERE status = 'ACTIVE'
        ORDER BY currency_name
        `,
      )
      .all<CurrencyRow>();

    return (result.results ?? []).map(mapCurrencyRow);
  }

  async findByCode(
    currencyCode: string,
  ): Promise<CurrencyEntity | null> {
    const row = await this.db
      .prepare(
        `
        SELECT *
        FROM platform_currencies
        WHERE currency_code = ?
          AND status = 'ACTIVE'
        LIMIT 1
        `,
      )
      .bind(currencyCode.toUpperCase())
      .first<CurrencyRow>();

    return row ? mapCurrencyRow(row) : null;
  }

  async findByCountry(
    countryCode: string,
  ): Promise<CurrencyEntity[]> {
    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM platform_currencies
        WHERE country_code = ?
          AND status = 'ACTIVE'
        ORDER BY currency_name
        `,
      )
      .bind(countryCode.toUpperCase())
      .all<CurrencyRow>();

    return (result.results ?? []).map(mapCurrencyRow);
  }
}