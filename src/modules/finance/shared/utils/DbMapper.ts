export class DbMapper {
  static camelCase<T extends Record<string, unknown>>(row: T): Record<string, unknown> {
    const mapped: Record<string, unknown> = {};

    for (const [key, value] of Object.entries(row)) {
      mapped[this.toCamelCase(key)] = value;
    }

    return mapped;
  }

  static snakeCase<T extends Record<string, unknown>>(row: T): Record<string, unknown> {
    const mapped: Record<string, unknown> = {};

    for (const [key, value] of Object.entries(row)) {
      mapped[this.toSnakeCase(key)] = value;
    }

    return mapped;
  }

  private static toCamelCase(value: string): string {
    return value.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());
  }

  private static toSnakeCase(value: string): string {
    return value
      .replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)
      .replace(/^_/, "");
  }
}