function cleanPart(
  value: string,
): string {
  return String(value || "")
    .trim()
    .replace(
      /[^a-zA-Z0-9-_]/g,
      "_",
    )
    .replace(/_+/g, "_")
    .slice(0, 120);
}

function extensionFromName(
  fileName: string,
): string {
  const parts =
    fileName.split(".");

  if (parts.length <= 1) {
    return "";
  }

  const extension =
    cleanPart(
      parts.pop() || "",
    ).toLowerCase();

  return extension
    ? `.${extension}`
    : "";
}

export interface CoreStorageKeyInput {
  tenantId: string;
  ownerType: string;
  ownerId: string;
  originalFileName: string;
}

export function makeCoreAttachmentStorageKey(
  input: CoreStorageKeyInput,
): string {
  const tenantId =
    cleanPart(input.tenantId);

  const ownerType =
    cleanPart(
      input.ownerType.toLowerCase(),
    );

  const ownerId =
    cleanPart(input.ownerId);

  const extension =
    extensionFromName(
      input.originalFileName,
    );

  return [
    "tenants",
    tenantId,
    "core",
    ownerType,
    ownerId,
    "attachments",
    `${crypto.randomUUID()}${extension}`,
  ].join("/");
}
