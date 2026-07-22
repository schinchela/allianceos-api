import type {
  ComplianceCalculationInput,
  ComplianceDecision,
} from "../../entities";

export interface ReverseChargeTraceStep {
  step: number;
  type: "FACT" | "RULE" | "DECISION";
  code: string;
  message: string;
}

export interface ReverseChargeResult {
  reverseChargeCode: string;

  reverseChargeName: string;

  countryCode: string;

  lawCode: string;

  lawVersion: string;

  applicable: boolean;

  supplierLiable: boolean;

  recipientLiable: boolean;

  sectionReference?: string | null;

  notificationNumber?: string | null;

  explanation: string;

  trace: ReverseChargeTraceStep[];

  metadata: Record<string, unknown>;
}

export type ReverseChargeDecision =
  ComplianceDecision<ReverseChargeResult>;

export interface ReverseChargeInput
  extends ComplianceCalculationInput {}