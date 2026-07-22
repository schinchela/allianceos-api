export type EngineIssueSeverity =
  | "INFO"
  | "WARNING"
  | "ERROR";

export interface EngineIssue {
  code: string;

  severity: EngineIssueSeverity;

  message: string;
}