import { JournalVoucherRepository } from "../../../../journal-voucher-engine/repositories/journalVoucher.repository";
import { JournalVoucherService } from "../../../../journal-voucher-engine/services/journalVoucher.service";
import type {
  CreateJournalVoucherInput,
  JournalVoucherLineInput,
} from "../../../../journal-voucher-engine/entities";
import { FinanceAccountResolverService } from "../../../account-resolver";
import type { FinanceD1Database } from "../../../base/BaseFinanceRepository";
import type {
  FinanceExecutionContext,
  FinanceExecutionPlan,
  FinanceExecutionResult,
} from "../../entities";
import type { FinanceExecutionExecutor } from "../financeExecutionExecutor.types";

export class JournalExecutionExecutor implements FinanceExecutionExecutor {
  readonly executionType = "VOUCHER" as const;
  readonly engine = "JOURNAL" as const;

  private readonly accountResolver: FinanceAccountResolverService;

  constructor(private readonly db: FinanceD1Database) {
    this.accountResolver = new FinanceAccountResolverService(db);
  }

  canExecute(plan: FinanceExecutionPlan): boolean {
    return (
      plan.executionType === "VOUCHER" &&
      plan.engine === "JOURNAL" &&
      plan.action === "CREATE"
    );
  }

  async execute(params: {
    plan: FinanceExecutionPlan;
    context: FinanceExecutionContext;
  }): Promise<FinanceExecutionResult> {
    try {
      const service = new JournalVoucherService(
        new JournalVoucherRepository(this.db),
      );

      const input = await this.buildCreateInput(params.plan, params.context);

      const created = await service.create({
        tenantId: params.context.tenantId,
        financeTenantId: params.context.financeTenantId,
        userId: params.context.userId ?? null,
        input,
      });

      await service.validate({
        financeTenantId: params.context.financeTenantId,
        organizationId: params.context.organizationId,
        id: created.id,
        userId: params.context.userId ?? null,
      });

      const posted = await service.post({
        tenantId: params.context.tenantId,
        financeTenantId: params.context.financeTenantId,
        organizationId: params.context.organizationId,
        id: created.id,
        userId: params.context.userId ?? null,
        input: {
          postingDate: input.voucherDate,
          narration: input.narration,
        },
      });

      return {
        success: true,
        executionType: params.plan.executionType,
        engine: params.plan.engine,
        action: params.plan.action,
        createdVoucherId: posted.document.id,
        createdPostingRequestId: posted.document.postingRequestId,
        status: "EXECUTED",
        message: "Journal voucher created and posted.",
        metadata: {
          voucherNumber: posted.document.voucherNumber,
          frameworkExecution: posted.frameworkExecution,
          ruleCode: params.plan.ruleCode,
          confidence: params.plan.confidence,
        },
      };
    } catch (error) {
      return {
        success: false,
        executionType: params.plan.executionType,
        engine: params.plan.engine,
        action: params.plan.action,
        createdVoucherId: null,
        createdPostingRequestId: null,
        status: "FAILED",
        message:
          error instanceof Error
            ? error.message
            : "Journal execution failed.",
        metadata: {
          ruleCode: params.plan.ruleCode,
          confidence: params.plan.confidence,
        },
      };
    }
  }

  private async buildCreateInput(
    plan: FinanceExecutionPlan,
    context: FinanceExecutionContext,
  ): Promise<CreateJournalVoucherInput> {
    const payload = plan.payload;

    const amount = Number(payload.amount ?? 0);
    const voucherDate = this.requiredString(
      payload.transactionDate,
      "transactionDate",
    );

    const debitAccountCandidate =
      this.optionalString(payload.debitAccountId) ??
      this.optionalString(payload.debitAccountHint);

    const creditAccountCandidate =
      this.optionalString(payload.creditAccountId) ??
      this.optionalString(payload.creditAccountHint);

    if (!debitAccountCandidate) {
      throw new Error("Journal execution requires debitAccountId.");
    }

    if (!creditAccountCandidate) {
      throw new Error("Journal execution requires creditAccountId.");
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error("Journal execution amount must be greater than zero.");
    }

    const debitAccountId = await this.accountResolver.resolve({
      financeTenantId: context.financeTenantId,
      organizationId: context.organizationId,
      accountIdOrHint: debitAccountCandidate,
    });

    const creditAccountId = await this.accountResolver.resolve({
      financeTenantId: context.financeTenantId,
      organizationId: context.organizationId,
      accountIdOrHint: creditAccountCandidate,
    });

    const narration =
      this.optionalString(payload.narration) ??
      plan.reason;

    const lines: JournalVoucherLineInput[] = [
      {
        accountId: debitAccountId,
        lineType: "DEBIT",
        amount,
        narration,
      },
      {
        accountId: creditAccountId,
        lineType: "CREDIT",
        amount,
        narration,
      },
    ];

    return {
      organizationId: context.organizationId,
      financialYearId: this.requiredString(
        context.financialYearId,
        "financialYearId",
      ),
      voucherDate,
      referenceNumber:
        this.optionalString(payload.statementLineId) ??
        null,
      narration,
      lines,
    };
  }

  private optionalString(value: unknown): string | null {
    if (typeof value !== "string") {
      return null;
    }

    const trimmed = value.trim();

    return trimmed.length > 0 ? trimmed : null;
  }

  private requiredString(value: unknown, field: string): string {
    const result = this.optionalString(value);

    if (!result) {
      throw new Error(`Journal execution requires ${field}.`);
    }

    return result;
  }
}