export type VoucherSettlementTreatment =
  | "MANUAL"
  | "AUTO_FIFO"
  | "AUTO_DUE_DATE"
  | "AUTO_REFERENCE"
  | "ADVANCE";

export interface SettlementRequest {
  obligationId: string;
  amount: number;

  discountAmount?: number;
  writeOffAmount?: number;
  taxAdjustmentAmount?: number;
  exchangeDifferenceAmount?: number;

  remarks?: string;
}