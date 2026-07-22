import type {
  ChargeAdjustmentCalculationBasis,
  ChargeAdjustmentEffect,
  ChargeAdjustmentLevel,
  ChargeAdjustmentPostingOrientation,
  ChargeAdjustmentStatus,
  ChargeAdjustmentTaxSequence,
  ChargeAdjustmentTransactionType,
} from "../types/chargeAdjustmentTypes.types";

export interface CreateChargeAdjustmentTypeDto {
  code: string;
  name: string;
  description: string | null;
  effect: ChargeAdjustmentEffect;
  applicabilityLevel: ChargeAdjustmentLevel;
  calculationBasis: ChargeAdjustmentCalculationBasis;
  taxableValueImpact: boolean;
  taxSequence: ChargeAdjustmentTaxSequence;
  defaultPostingAccountId: string | null;
  postingOrientation: ChargeAdjustmentPostingOrientation;
  allowedTransactionTypes: ChargeAdjustmentTransactionType[];
  taxCode: string | null;
  approvalRequired: boolean;
  effectiveFrom: string | null;
  effectiveTo: string | null;
  metadata: Record<string, unknown> | null;
}

export interface UpdateChargeAdjustmentTypeDto
  extends Partial<CreateChargeAdjustmentTypeDto> {
  expectedVersion: number;
  status?: ChargeAdjustmentStatus;
}
