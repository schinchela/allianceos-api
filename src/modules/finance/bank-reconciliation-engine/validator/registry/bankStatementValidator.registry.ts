import type { BankStatementValidator } from "../entities";

export class BankStatementValidatorRegistry {
  private readonly validators = new Map<string, BankStatementValidator>();

  register(validator: BankStatementValidator): void {
    if (this.validators.has(validator.code)) {
      throw new Error(
        `Bank statement validator already registered: ${validator.code}`,
      );
    }

    this.validators.set(validator.code, validator);
  }

  list(): BankStatementValidator[] {
    return Array.from(this.validators.values());
  }

  clear(): void {
    this.validators.clear();
  }
}

export function createBankStatementValidatorRegistry(
  validators: BankStatementValidator[],
): BankStatementValidatorRegistry {
  const registry = new BankStatementValidatorRegistry();

  for (const validator of validators) {
    registry.register(validator);
  }

  return registry;
}