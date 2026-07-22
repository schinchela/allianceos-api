export interface NotificationEvaluationRequest {
  countryCode: string;
  lawCode: string;
  lawVersion: string;
  transactionDate: string;
  notificationNumber: string;
  classificationCode?: string | null;
  conditions?: Record<string, unknown>;
  supplyType?: string | null;
  taxableValue?: number | null;
  metadata?: Record<string, unknown>;
}

export interface NotificationEvaluationResult {
  matched: boolean;
  notificationNumber: string;
  entryCode: string | null;
  schedule?: string | null;
  serialNumber?: string | null;
  rate: number | null;
  effectiveFrom: string | null;
  effectiveTo?: string | null;
  conditionSatisfied: boolean;
  explanation: string;
  metadata: Record<string, unknown>;
}