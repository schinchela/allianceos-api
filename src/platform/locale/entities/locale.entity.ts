export type LocaleStatus =
  | "ACTIVE"
  | "INACTIVE";

export interface LocaleEntity {
  id: string;

  localeCode: string;
  localeName: string;

  languageCode: string;
  languageName: string;

  countryCode: string | null;

  status: LocaleStatus;

  createdAt: string;
  updatedAt: string;
}

export interface LocaleRow {
  id: string;

  locale_code: string;
  locale_name: string;

  language_code: string;
  language_name: string;

  country_code: string | null;

  status: LocaleStatus;

  created_at: string;
  updated_at: string;
}

export function mapLocaleRow(
  row: LocaleRow,
): LocaleEntity {
  return {
    id: row.id,

    localeCode: row.locale_code,
    localeName: row.locale_name,

    languageCode: row.language_code,
    languageName: row.language_name,

    countryCode: row.country_code,

    status: row.status,

    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}