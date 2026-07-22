import { FinanceVoucherPipelineService } from "../../../../voucher-framework/services/financeVoucherPipeline.service";
import type {
  FinanceExecutionContext,
  FinanceExecutionEngine,
  FinanceExecutionPlan,
  FinanceExecutionResult,
} from "../../entities";
import type { FinanceExecutionExecutor } from "../financeExecutionExecutor.types";

const voucherEventCodeByEngine: Partial<Record<FinanceExecutionEngine, string>> = {
  JOURNAL: "ACCOUNTING_JOURNAL",
  PAYMENT: "ACCOUNTING_PAYMENT",
  RECEIPT: "ACCOUNTING_RECEIPT",
  CONTRA: "ACCOUNTING_CONTRA",
};

export class VoucherPipelineExecutionExecutor
  implements FinanceExecutionExecutor
{
  readonly executionType = "VOUCHER" as const;
  readonly engine = "JOURNAL" as const;

  private readonly pipelineService = new FinanceVoucherPipelineService();

  canExecute(plan: FinanceExecutionPlan): boolean {
    return (
      plan.executionType === "VOUCHER" &&
      plan.action === "CREATE" &&
      Boolean(voucherEventCodeByEngine[plan.engine])
    );
  }

  async execute(params: {
    plan: FinanceExecutionPlan;
    context: FinanceExecutionContext;
  }): Promise<FinanceExecutionResult> {
    const eventCode = voucherEventCodeByEngine[params.plan.engine];

    if (!eventCode) {
      return {
        success: false,
        executionType: params.plan.executionType,
        engine: params.plan.engine,
        action: params.plan.action,
        createdVoucherId: null,
        createdPostingRequestId: null,
        status: "FAILED",
        message: `No voucher framework event mapping found for ${params.plan.engine}.`,
        metadata: {
          ruleCode: params.plan.ruleCode,
          confidence: params.plan.confidence,
        },
      };
    }

    const frameworkExecution = await this.pipelineService.execute({
      eventCode,
      tenantId: params.context.tenantId,
      financeTenantId: params.context.financeTenantId,
      organizationId: params.context.organizationId,
      financialYearId: params.context.financialYearId ?? undefined,
      sourceModule: "FINANCE_EXECUTION",
      sourceDocumentId:
        typeof params.plan.payload.statementLineId === "string"
          ? params.plan.payload.statementLineId
          : undefined,
      sourceDocumentDate:
        typeof params.plan.payload.transactionDate === "string"
          ? params.plan.payload.transactionDate
          : undefined,
      pipelinePayloads: params.plan.payload,
      metadata: {
        ruleCode: params.plan.ruleCode,
        reason: params.plan.reason,
        confidence: params.plan.confidence,
      },
    });

    return {
      success: frameworkExecution.success,
      executionType: params.plan.executionType,
      engine: params.plan.engine,
      action: params.plan.action,
      createdVoucherId: null,
      createdPostingRequestId: null,
      status: frameworkExecution.success ? "EXECUTED" : "FAILED",
      message: frameworkExecution.success
        ? "Voucher framework pipeline executed."
        : "Voucher framework pipeline failed.",
      metadata: {
        eventCode,
        frameworkExecution,
      },
    };
  }
}