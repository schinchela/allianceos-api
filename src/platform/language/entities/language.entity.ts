export type LanguageTextDirection = "LTR" | "RTL";

export type LanguageStatus = "ACTIVE" | "INACTIVE";

export interface LanguageEntity {
  id: string;
  languageCode: string;
  languageName: string;
  nativeName: string | null;
  textDirection: LanguageTextDirection;
  status: LanguageStatus;
  createdAt: string;
  updatedAt: string;
}

export interface LanguageRow {
  id: string;
  language_code: string;
  language_name: string;
  native_name: string | null;
  text_direction: LanguageTextDirection;
  status: LanguageStatus;
  created_at: string;
  updated_at: string;
}

export function mapLanguageRow(row: LanguageRow): LanguageEntity {
  return {
    id: row.id,
    languageCode: row.language_code,
    languageName: row.language_name,
    nativeName: row.native_name,
    textDirection: row.text_direction,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}