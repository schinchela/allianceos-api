import type { FinanceD1Database } from "../../shared/base/BaseFinanceRepository";
import type {
  BankReconciliationContext,
  BankReconciliationEvent,
  BankReconciliationSession,
  BankReconciliationSessionListFilters,
  BankReconciliationValidationResult,
  BankStatementLine,
  CreateBankReconciliationSessionInput,
  ImportParsedBankStatementInput,
  ParsedBankStatement,
} from "../entities";
import { BankReconciliationRepository } from "../repository";
import { createDefaultBankStatementValidationService } from "../validator";

export class BankReconciliationService {
  private readonly repository: BankReconciliationRepository;

  constructor(db: FinanceD1Database) {
    this.repository = new BankReconciliationRepository(db);
  }

  async createSession(params: {
    context: BankReconciliationContext;
    input: CreateBankReconciliationSessionInput;
  }): Promise<BankReconciliationSession> {
    const validation = this.validateCreateSession(params.input);

    if (!validation.valid) {
      throw new Error(validation.errors.join(" "));
    }

    return this.repository.createSession({
      context: params.context,
      input: {
        ...params.input,
        providerCode: params.input.providerCode?.trim() || null,
        documentId: params.input.documentId?.trim() || null,
        metadata: params.input.metadata ?? null,
      },
      now: new Date().toISOString(),
    });
  }

  async listSessions(params: {
    context: BankReconciliationContext;
    filters: BankReconciliationSessionListFilters;
  }): Promise<BankReconciliationSession[]> {
    if (!params.filters.organizationId) {
      throw new Error("organizationId is required.");
    }

    return this.repository.listSessions({
      context: params.context,
      filters: params.filters,
    });
  }

  async getSession(params: {
    context: BankReconciliationContext;
    organizationId: string;
    sessionId: string;
  }): Promise<BankReconciliationSession> {
    return this.loadSession(params);
  }

  async importParsedStatement(params: {
    context: BankReconciliationContext;
    input: ImportParsedBankStatementInput;
  }): Promise<{
    session: BankReconciliationSession;
    validationReport: Awaited<
      ReturnType<
        ReturnType<typeof createDefaultBankStatementValidationService>["validate"]
      >
    >;
  }> {
    const basicValidation = this.validateParsedStatement(params.input.statement);

    if (!basicValidation.valid) {
      throw new Error(basicValidation.errors.join(" "));
    }

    const validationService = createDefaultBankStatementValidationService();
    const validationReport = await validationService.validate(
      params.input.statement,
    );

    if (!validationReport.valid) {
      throw new Error(
        validationReport.errors.map((error) => error.message).join(" "),
      );
    }

    const session = await this.loadSession({
      context: params.context,
      organizationId: params.input.organizationId,
      sessionId: params.input.sessionId,
    });

    if (
      session.status !== "DRAFT" &&
      session.status !== "IMPORTING" &&
      session.status !== "FAILED"
    ) {
      throw new Error(
        "Bank statement can be imported only into draft, importing, or failed sessions.",
      );
    }

    const importedSession = await this.repository.importParsedStatement({
      context: params.context,
      input: {
        ...params.input,
        statement: {
          ...params.input.statement,
          metadata: {
            ...(params.input.statement.metadata ?? {}),
            validationScore: validationReport.score,
            validationWarnings: validationReport.warnings.length,
            validationInfos: validationReport.infos.length,
          },
        },
      },
      session,
      now: new Date().toISOString(),
    });

    return {
      session: importedSession,
      validationReport,
    };
  }

  async listStatementLines(params: {
    context: BankReconciliationContext;
    organizationId: string;
    sessionId: string;
  }): Promise<BankStatementLine[]> {
    await this.loadSession({
      context: params.context,
      organizationId: params.organizationId,
      sessionId: params.sessionId,
    });

    return this.repository.listStatementLines({
      context: params.context,
      organizationId: params.organizationId,
      sessionId: params.sessionId,
    });
  }

  async listEvents(params: {
    context: BankReconciliationContext;
    organizationId: string;
    sessionId: string;
  }): Promise<BankReconciliationEvent[]> {
    await this.loadSession({
      context: params.context,
      organizationId: params.organizationId,
      sessionId: params.sessionId,
    });

    return this.repository.listEvents({
      context: params.context,
      organizationId: params.organizationId,
      sessionId: params.sessionId,
    });
  }

  private async loadSession(params: {
    context: BankReconciliationContext;
    organizationId: string;
    sessionId: string;
  }): Promise<BankReconciliationSession> {
    if (!params.organizationId) {
      throw new Error("organizationId is required.");
    }

    if (!params.sessionId) {
      throw new Error("sessionId is required.");
    }

    const session = await this.repository.findSessionById({
      context: params.context,
      organizationId: params.organizationId,
      sessionId: params.sessionId,
    });

    if (!session) {
      throw new Error("Bank reconciliation session was not found.");
    }

    return session;
  }

  private validateCreateSession(
    input: CreateBankReconciliationSessionInput,
  ): BankReconciliationValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!input.organizationId) {
      errors.push("organizationId is required.");
    }

    if (!input.financialYearId) {
      errors.push("financialYearId is required.");
    }

    if (!input.bankAccountId) {
      errors.push("bankAccountId is required.");
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
    };
  }

  private validateParsedStatement(
    statement: ParsedBankStatement,
  ): BankReconciliationValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!statement.providerCode) {
      errors.push("statement.providerCode is required.");
    }

    if (!statement.providerVersion) {
      errors.push("statement.providerVersion is required.");
    }

    if (!Array.isArray(statement.lines)) {
      errors.push("statement.lines must be an array.");
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
    };
  }
}