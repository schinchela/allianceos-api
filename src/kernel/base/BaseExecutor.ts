import type {
  BusinessContext,
  BusinessEvent,
  EngineExecutor,
  EngineExplanation,
  EngineIssue,
  EngineResult,
} from "../contracts";

export abstract class BaseExecutor<TCommand, TResult>
  implements EngineExecutor<TCommand, TResult>
{
  protected readonly issues: EngineIssue[] = [];
  protected readonly events: BusinessEvent[] = [];
  protected readonly explanation: EngineExplanation[] = [];

  async execute(
    context: BusinessContext,
    command: TCommand,
  ): Promise<EngineResult<TResult>> {
    const started = Date.now();

    this.reset();

    try {
      const result = await this.onExecute(context, command);

      return {
        success: true,
        data: result,
        issues: this.issues,
        events: this.events,
        explanation: this.explanation,
        executionTimeMs: Date.now() - started,
      };
    } catch (error) {
      this.addIssue(
        "EXECUTION_ERROR",
        "ERROR",
        error instanceof Error ? error.message : "Unknown error.",
      );

      return {
        success: false,
        data: null,
        issues: this.issues,
        events: this.events,
        explanation: this.explanation,
        executionTimeMs: Date.now() - started,
      };
    }
  }

  protected abstract onExecute(
    context: BusinessContext,
    command: TCommand,
  ): Promise<TResult>;

  protected addIssue(
    code: string,
    severity: "INFO" | "WARNING" | "ERROR",
    message: string,
  ): void {
    this.issues.push({
      code,
      severity,
      message,
    });
  }

  protected addEvent(
    event: BusinessEvent,
  ): void {
    this.events.push(event);
  }

  protected explain(
    context: BusinessContext,
    step: string,
    message: string,
  ): void {
    this.explanation.push({
      engine: this.constructor.name,
      step,
      message,
      timestamp: context.timestamp,
    });
  }

  private reset(): void {
    this.issues.length = 0;
    this.events.length = 0;
    this.explanation.length = 0;
  }
}