import type { ReasonCodeCategory, ReasonCodeStatus, ReasonCodeTransactionType } from "../types/reasonCodes.types";

export interface CreateReasonCodeDto {
  code: string;
  name: string;
  description: string | null;
  category: ReasonCodeCategory;
  allowedTransactionTypes: ReasonCodeTransactionType[];
  remarksRequired: boolean;
  approvalRequired: boolean;
  supportingDocumentRequired: boolean;
  accountingImpact: boolean;
  effectiveFrom: string | null;
  effectiveTo: string | null;
  metadata: Record<string, unknown> | null;
}

export interface UpdateReasonCodeDto extends Partial<CreateReasonCodeDto> {
  expectedVersion: number;
  status?: ReasonCodeStatus;
}
