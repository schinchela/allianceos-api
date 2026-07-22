import type {
  CompleteSettlementIdempotencyInput,
  FailSettlementIdempotencyInput,
  ReserveSettlementIdempotencyInput,
  SettlementIdempotencyRecord,
} from "../entities";

import {
  SettlementIdempotencyRepository,
} from "../repositories";

function stableStringify(value: unknown): string {
  if (
    value === null ||
    typeof value !== "object" ||
    Array.isArray(value)
  ) {
    return JSON.stringify(value);
  }

  const record = value as Record<string, unknown>;

  return JSON.stringify(
    Object.keys(record)
      .sort()
      .reduce<Record<string, unknown>>((acc, key) => {
        acc[key] = record[key];
        return acc;
      }, {}),
  );
}

export class SettlementIdempotencyService {
  constructor(
    private readonly repository: SettlementIdempotencyRepository,
  ) {}

  requestHash(value: unknown): string {
    return stableStringify(value);
  }

  async reserve(
    input: ReserveSettlementIdempotencyInput,
  ): Promise<SettlementIdempotencyRecord> {
    if (!input.idempotencyKey.trim()) {
      throw new Error("Idempotency key is required.");
    }

    const existing = await this.repository.find(input);

    if (existing) {
      return existing;
    }

    return this.repository.reserve(input);
  }

  async complete(
    input: CompleteSettlementIdempotencyInput,
  ): Promise<void> {
    await this.repository.complete(input);
  }

  async fail(
    input: FailSettlementIdempotencyInput,
  ): Promise<void> {
    await this.repository.fail(input);
  }
}