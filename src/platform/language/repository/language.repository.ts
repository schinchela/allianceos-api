import type { D1Database } from "@cloudflare/workers-types";

import {
  mapLanguageRow,
  type LanguageEntity,
  type LanguageRow,
} from "../entities/language.entity";

export class LanguageRepository {
  constructor(private readonly db: D1Database) {}

  async listActive(): Promise<LanguageEntity[]> {
    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM platform_languages
        WHERE status = 'ACTIVE'
        ORDER BY language_name
        `,
      )
      .all<LanguageRow>();

    return (result.results ?? []).map(mapLanguageRow);
  }

  async findByCode(languageCode: string): Promise<LanguageEntity | null> {
    const row = await this.db
      .prepare(
        `
        SELECT *
        FROM platform_languages
        WHERE language_code = ?
          AND status = 'ACTIVE'
        LIMIT 1
        `,
      )
      .bind(languageCode)
      .first<LanguageRow>();

    return row ? mapLanguageRow(row) : null;
  }
}