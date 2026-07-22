import type { FinanceImportedDocument } from "../entities";

function stableStringify(value: unknown): string {
  if (value === null || value === undefined) {
    return "null";
  }

  if (typeof value !== "object") {
    return JSON.stringify(value);
  }

  if (Array.isArray(value)) {
    return `[${value.map((item) => stableStringify(item)).join(",")}]`;
  }

  const record = value as Record<string, unknown>;
  const keys = Object.keys(record).sort();

  return `{${keys
    .map((key) => `${JSON.stringify(key)}:${stableStringify(record[key])}`)
    .join(",")}}`;
}

async function sha256(value: unknown): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(
    typeof value === "string" ? value : stableStringify(value),
  );

  const digest = await crypto.subtle.digest("SHA-256", data);

  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export async function computeFinanceDocumentChecksum(
  document: FinanceImportedDocument,
): Promise<string> {
  if (document.contentBytes) {
    const digest = await crypto.subtle.digest("SHA-256", document.contentBytes);

    return Array.from(new Uint8Array(digest))
      .map((byte) => byte.toString(16).padStart(2, "0"))
      .join("");
  }

  return sha256({
    fileName: document.fileName,
    mimeType: document.mimeType,
    format: document.format,
    contentText: document.contentText ?? null,
  });
}

export async function computeFinanceDocumentFingerprint(
  document: FinanceImportedDocument,
): Promise<string> {
  return sha256({
    fileName: document.fileName.trim().toLowerCase(),
    mimeType: document.mimeType,
    format: document.format,
    source: document.source,
    countryCode: document.countryCode ?? null,
    documentType: document.documentType ?? null,
    providerHint: document.providerHint ?? null,
    checksum:
      document.checksum ??
      (await computeFinanceDocumentChecksum(document)),
  });
}