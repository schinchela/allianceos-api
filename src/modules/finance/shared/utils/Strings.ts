export class Strings {
  static normalize(value: string): string {
    return value.trim();
  }

  static normalizeCode(value: string, maxLength = 80): string {
    return value
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9._-]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, maxLength);
  }

  static normalizeTenantCode(value: string): string {
    return value
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 60);
  }

  static optional(value: unknown): string | null {
    if (value === null || value === undefined) {
      return null;
    }

    const text = String(value).trim();

    return text.length === 0 ? null : text;
  }

  static required(value: unknown, fieldName: string): string {
    const text = this.optional(value);

    if (!text) {
      throw new Error(`${fieldName} is required.`);
    }

    return text;
  }

  static isBlank(value: unknown): boolean {
    return this.optional(value) === null;
  }
}