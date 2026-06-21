export type PayrollPeriodStatus =
  | "DRAFT"
  | "OPEN"
  | "PROCESSING"
  | "APPROVAL_PENDING"
  | "APPROVED"
  | "LOCKED"
  | "PAID";

export type PayrollPeriodInput = {
  payrollYear: number;
  payrollMonth: number;
  periodName?: string | null;
  startDate: string;
  endDate: string;
  payrollDate?: string | null;
  status?: PayrollPeriodStatus;
  remarks?: string | null;
};

function nowIso(): string {
  return new Date().toISOString();
}

function text(value: unknown): string {
  return String(value ?? "").trim();
}

function nullableText(value: unknown): string | null {
  const valueText = text(value);
  return valueText ? valueText : null;
}

function numberOrZero(value: unknown): number {
  const valueNumber = Number(value ?? 0);
  return Number.isFinite(valueNumber) ? valueNumber : 0;
}

function defaultPeriodName(year: number, month: number): string {
  const date = new Date(Date.UTC(year, month - 1, 1));
  return date.toLocaleString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

function validateInput(input: PayrollPeriodInput): void {
  const year = numberOrZero(input.payrollYear);
  const month = numberOrZero(input.payrollMonth);

  if (!year || year < 2000 || year > 2100) {
    throw new Error("Valid payroll year is required.");
  }

  if (!month || month < 1 || month > 12) {
    throw new Error("Valid payroll month is required.");
  }

  if (!text(input.startDate)) {
    throw new Error("Start date is required.");
  }

  if (!text(input.endDate)) {
    throw new Error("End date is required.");
  }

  const validStatuses: PayrollPeriodStatus[] = [
    "DRAFT",
    "OPEN",
    "PROCESSING",
    "APPROVAL_PENDING",
    "APPROVED",
    "LOCKED",
    "PAID",
  ];

  if (input.status && !validStatuses.includes(input.status)) {
    throw new Error("Invalid payroll period status.");
  }
}

export class PayrollPeriodsService {
  constructor(private readonly db: D1Database) {}

  async list(associationId: string) {
    return await this.db
      .prepare(
        `
        SELECT *
        FROM hr_payroll_periods
        WHERE association_id = ?
        ORDER BY payroll_year DESC, payroll_month DESC
        `
      )
      .bind(associationId)
      .all();
  }

  async getById(associationId: string, id: string) {
    return await this.db
      .prepare(
        `
        SELECT *
        FROM hr_payroll_periods
        WHERE association_id = ?
          AND id = ?
        LIMIT 1
        `
      )
      .bind(associationId, id)
      .first();
  }

  async create(associationId: string, input: PayrollPeriodInput) {
    validateInput(input);

    const id = `pay_period_${crypto.randomUUID()}`;
    const timestamp = nowIso();

    const payrollYear = numberOrZero(input.payrollYear);
    const payrollMonth = numberOrZero(input.payrollMonth);

    await this.db
      .prepare(
        `
        INSERT INTO hr_payroll_periods (
          id,
          association_id,
          payroll_year,
          payroll_month,
          period_name,
          start_date,
          end_date,
          payroll_date,
          status,
          remarks,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `
      )
      .bind(
        id,
        associationId,
        payrollYear,
        payrollMonth,
        nullableText(input.periodName) || defaultPeriodName(payrollYear, payrollMonth),
        input.startDate,
        input.endDate,
        nullableText(input.payrollDate),
        input.status || "DRAFT",
        nullableText(input.remarks),
        timestamp,
        timestamp
      )
      .run();

    return await this.getById(associationId, id);
  }

  async update(associationId: string, id: string, input: PayrollPeriodInput) {
    validateInput(input);

    const existing = await this.getById(associationId, id);

    if (!existing) {
      throw new Error("Payroll period not found.");
    }

    const payrollYear = numberOrZero(input.payrollYear);
    const payrollMonth = numberOrZero(input.payrollMonth);

    await this.db
      .prepare(
        `
        UPDATE hr_payroll_periods
        SET
          payroll_year = ?,
          payroll_month = ?,
          period_name = ?,
          start_date = ?,
          end_date = ?,
          payroll_date = ?,
          status = ?,
          remarks = ?,
          updated_at = ?
        WHERE association_id = ?
          AND id = ?
        `
      )
      .bind(
        payrollYear,
        payrollMonth,
        nullableText(input.periodName) || defaultPeriodName(payrollYear, payrollMonth),
        input.startDate,
        input.endDate,
        nullableText(input.payrollDate),
        input.status || "DRAFT",
        nullableText(input.remarks),
        nowIso(),
        associationId,
        id
      )
      .run();

    return await this.getById(associationId, id);
  }

  async changeStatus(
    associationId: string,
    id: string,
    status: PayrollPeriodStatus
  ) {
    const existing = await this.getById(associationId, id);

    if (!existing) {
      throw new Error("Payroll period not found.");
    }

    await this.db
      .prepare(
        `
        UPDATE hr_payroll_periods
        SET
          status = ?,
          updated_at = ?
        WHERE association_id = ?
          AND id = ?
        `
      )
      .bind(status, nowIso(), associationId, id)
      .run();

    return await this.getById(associationId, id);
  }

  async delete(associationId: string, id: string) {
    const existing = await this.getById(associationId, id);

    if (!existing) {
      throw new Error("Payroll period not found.");
    }

    const runCount = await this.db
      .prepare(
        `
        SELECT COUNT(*) AS count
        FROM hr_payroll_runs
        WHERE association_id = ?
          AND payroll_period_id = ?
        `
      )
      .bind(associationId, id)
      .first<{ count: number }>();

    if ((runCount?.count || 0) > 0) {
      throw new Error("Payroll period has payroll runs and cannot be deleted.");
    }

    await this.db
      .prepare(
        `
        DELETE FROM hr_payroll_periods
        WHERE association_id = ?
          AND id = ?
        `
      )
      .bind(associationId, id)
      .run();

    return { success: true };
  }
}