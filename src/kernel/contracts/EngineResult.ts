import type { BusinessEvent } from "./BusinessEvent";
import type { EngineExplanation } from "./EngineExplanation";
import type { EngineIssue } from "./EngineIssue";

export interface EngineResult<T> {
  success: boolean;

  data: T | null;

  issues: EngineIssue[];

  events: BusinessEvent[];

  explanation: EngineExplanation[];

  executionTimeMs: number;
}