export class BooleanMapper {
  static toDatabase(value: boolean): number {
    return value ? 1 : 0;
  }

  static fromDatabase(value: unknown): boolean {
    return Number(value) === 1;
  }

  static toNullableDatabase(value: boolean | null | undefined): number | null {
    if (value === null || value === undefined) {
      return null;
    }

    return value ? 1 : 0;
  }

  static fromNullableDatabase(value: unknown): boolean | null {
    if (value === null || value === undefined) {
      return null;
    }

    return Number(value) === 1;
  }
}