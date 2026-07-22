import type {
  FinanceTrace,
  TraceRequest,
} from "../entities/trace.types";
import type { TraceContext } from "../entities/traceContext.types";

export interface TraceContributor {
  readonly code: string;
  readonly label: string;

  contribute(params: {
    trace: FinanceTrace;
    request: TraceRequest;
    context: TraceContext;
  }): Promise<void>;
}