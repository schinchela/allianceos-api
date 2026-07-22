import { FinanceId } from "../../shared/ids/FinanceId";
import type {
  DecisionAction,
  DecisionInstruction,
} from "../entities";

export function createDecisionInstruction(params: {
  action: DecisionAction;
  targetEngine: string;
  mandatory: boolean;
  reason: string;
  payload: Record<string, unknown>;
}): DecisionInstruction {
  return {
    id: FinanceId.create("sde"),
    action: params.action,
    status: "PENDING",
    targetEngine: params.targetEngine,
    mandatory: params.mandatory,
    reason: params.reason,
    payload: params.payload,
  };
}