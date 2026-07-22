export type ComplianceDecisionTraceType =
  | "FACT"
  | "RULE"
  | "DECISION"
  | "WARNING"
  | "ERROR";

export interface ComplianceDecisionTraceStep {
  step: number;
  type: ComplianceDecisionTraceType;
  code: string;
  message: string;
  metadata?: Record<string, unknown>;
}

export interface ComplianceDecisionLegalBasis {
  countryCode: string;
  lawCode: string;
  lawVersion: string;
  sectionReference?: string | null;
  ruleReference?: string | null;
  notificationReference?: string | null;
  circularReference?: string | null;
  caseLawReference?: string | null;
}

export interface ComplianceDecision<TDecision> {
  decision: TDecision;
  legalBasis: ComplianceDecisionLegalBasis;
  confidence: number;
  explanation: string;
  trace: ComplianceDecisionTraceStep[];
  warnings: string[];
  metadata?: Record<string, unknown>;
}