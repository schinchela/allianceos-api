import { BankStatementValidationService } from "./services";
import {
  BankStatementBalanceValidator,
  BankStatementPeriodValidator,
  BankStatementStructureValidator,
  BankStatementTransactionValidator,
} from "./validators";

export function createDefaultBankStatementValidationService(): BankStatementValidationService {
  return new BankStatementValidationService([
    new BankStatementStructureValidator(),
    new BankStatementPeriodValidator(),
    new BankStatementTransactionValidator(),
    new BankStatementBalanceValidator(),
  ]);
}