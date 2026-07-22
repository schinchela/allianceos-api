export interface DirectTaxChallanLine {
  id: string;

  challanId: string;

  sourceDocumentId: string;

  sourceDocumentType: string;

  postingRequestId?: string | null;

  ledgerEntryId?: string | null;

  withholdingCode: string;

  sectionReference: string;

  paymentNatureCode: string;

  taxAmount: number;

  interestAmount: number;

  feeAmount: number;

  totalAmount: number;

  metadata?: Record<string, unknown>;
}