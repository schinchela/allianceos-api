export interface ParsedCsvText {
  headers: string[];
  rows: Record<string, string>[];
}

function normaliseNewlines(
  value: string,
): string {
  return value
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n");
}

export function parseCsvText(
  content: string,
  delimiter = ",",
): ParsedCsvText {
  const text = normaliseNewlines(content);

  const records: string[][] = [];
  let record: string[] = [];
  let field = "";
  let quoted = false;

  for (
    let index = 0;
    index < text.length;
    index += 1
  ) {
    const character = text[index];
    const nextCharacter =
      text[index + 1];

    if (quoted) {
      if (
        character === '"' &&
        nextCharacter === '"'
      ) {
        field += '"';
        index += 1;
        continue;
      }

      if (character === '"') {
        quoted = false;
        continue;
      }

      field += character;
      continue;
    }

    if (character === '"') {
      quoted = true;
      continue;
    }

    if (character === delimiter) {
      record.push(field);
      field = "";
      continue;
    }

    if (character === "\n") {
      record.push(field);
      records.push(record);
      record = [];
      field = "";
      continue;
    }

    field += character;
  }

  if (
    field.length > 0 ||
    record.length > 0
  ) {
    record.push(field);
    records.push(record);
  }

  const nonEmptyRecords = records.filter(
    (row) =>
      row.some(
        (value) =>
          value.trim().length > 0,
      ),
  );

  if (nonEmptyRecords.length === 0) {
    return {
      headers: [],
      rows: [],
    };
  }

  const headers = nonEmptyRecords[0].map(
    (value, index) => {
      const cleaned = value
        .replace(/^\uFEFF/, "")
        .trim();

      return cleaned || `column_${index + 1}`;
    },
  );

  const rows = nonEmptyRecords
    .slice(1)
    .map((values) => {
      const row: Record<string, string> =
        {};

      headers.forEach(
        (header, index) => {
          row[header] =
            values[index] ?? "";
        },
      );

      return row;
    });

  return {
    headers,
    rows,
  };
}
