import type { FinanceDocumentProcessingIssue } from "../entities";

export function createFinanceDocumentIssue(params: {
  code: string;
  message: string;
  severity: FinanceDocumentProcessingIssue["severity"];
  metadata?: Record<string, unknown>;
}): FinanceDocumentProcessingIssue {
  return {
    code: params.code,
    message: params.message,
    severity: params.severity,
    metadata: params.metadata,
  };
}

export function hasFinanceDocumentErrors(
  issues: FinanceDocumentProcessingIssue[],
): boolean {
  return issues.some((issue) => issue.severity === "ERROR");
}

export function hasFinanceDocumentWarnings(
  issues: FinanceDocumentProcessingIssue[],
): boolean {
  return issues.some((issue) => issue.severity === "WARNING");
}