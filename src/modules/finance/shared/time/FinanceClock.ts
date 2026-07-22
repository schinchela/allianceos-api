export class FinanceClock {
  static now(): Date {
    return new Date();
  }

  static nowIso(): string {
    return this.now().toISOString();
  }

  static todayIso(): string {
    return this.nowIso().slice(0, 10);
  }

  static fromIso(value: string): Date {
    const parsed = new Date(value);

    if (Number.isNaN(parsed.getTime())) {
      throw new Error("Invalid ISO date value.");
    }

    return parsed;
  }

  static assertDateOnly(value: unknown, fieldName = "date"): string {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      throw new Error(`${fieldName} must be in YYYY-MM-DD format.`);
    }

    const parsed = new Date(`${value}T00:00:00.000Z`);

    if (Number.isNaN(parsed.getTime())) {
      throw new Error(`${fieldName} must be a valid date.`);
    }

    return value;
  }

  static financialYearStartDate(year: number, startMonth = 4, startDay = 1): string {
    this.assertInteger(year, "year", 1900, 9999);
    this.assertInteger(startMonth, "startMonth", 1, 12);
    this.assertInteger(startDay, "startDay", 1, 31);

    return `${year}-${String(startMonth).padStart(2, "0")}-${String(startDay).padStart(2, "0")}`;
  }

  static financialYearEndDate(year: number, startMonth = 4, startDay = 1): string {
    this.assertInteger(year, "year", 1900, 9999);
    this.assertInteger(startMonth, "startMonth", 1, 12);
    this.assertInteger(startDay, "startDay", 1, 31);

    const start = new Date(
      Date.UTC(year + 1, startMonth - 1, startDay, 0, 0, 0, 0),
    );
    start.setUTCDate(start.getUTCDate() - 1);

    return start.toISOString().slice(0, 10);
  }

  static getFinancialYearLabel(dateIso: string, startMonth = 4): string {
    const date = this.fromIso(`${this.assertDateOnly(dateIso)}T00:00:00.000Z`);
    this.assertInteger(startMonth, "startMonth", 1, 12);

    const month = date.getUTCMonth() + 1;
    const year = date.getUTCFullYear();
    const startYear = month >= startMonth ? year : year - 1;
    const endYear = startYear + 1;

    return `${startYear}-${String(endYear).slice(2)}`;
  }

  private static assertInteger(
    value: number,
    fieldName: string,
    min: number,
    max: number,
  ): void {
    if (!Number.isInteger(value) || value < min || value > max) {
      throw new Error(`${fieldName} must be an integer between ${min} and ${max}.`);
    }
  }
}