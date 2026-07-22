import type { ParsedBankStatement } from "../../entities";
import type {
  BankStatementValidationIssue,
  BankStatementValidationReport,
  BankStatementValidator,
} from "../entities";
import { createBankStatementValidatorRegistry } from "../registry";

export class BankStatementValidationService {
  constructor(private readonly validators: BankStatementValidator[]) {}

  async validate(
    statement: ParsedBankStatement,
  ): Promise<BankStatementValidationReport> {
    const registry = createBankStatementValidatorRegistry(this.validators);
    const issues: BankStatementValidationIssue[] = [];

    for (const validator of registry.list()) {
      issues.push(...(await validator.validate(statement)));
    }

    const errors = issues.filter((issue) => issue.severity === "ERROR");
    const warnings = issues.filter((issue) => issue.severity === "WARNING");
    const infos = issues.filter((issue) => issue.severity === "INFO");

    return {
      valid: errors.length === 0,
      score: this.calculateScore(errors.length, warnings.length, infos.length),
      errors,
      warnings,
      infos,
    };
  }

  private calculateScore(
    errorCount: number,
    warningCount: number,
    infoCount: number,
  ): number {
    const penalty = errorCount * 20 + warningCount * 5 + infoCount * 1;

    return Math.max(0, Math.min(100, 100 - penalty));
  }
}