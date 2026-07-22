export interface DirectTaxMappingContext {
  tenantId: string;

  financeTenantId: string;

  organizationId: string;

  transactionDate?: string;

  transactionType?: string;

  voucherType?: string;

  taxDirection?: "WITHHOLDING" | "COLLECTION";

  ledgerId?: string;

  ledgerName?: string;

  ledgerGroupId?: string;

  ledgerGroupName?: string;

  vendorId?: string;

  vendorName?: string;

  customerId?: string;

  customerName?: string;

  partyId?: string;

  partyName?: string;

  expenseHead?: string;

  inventoryGroupId?: string;

  inventoryGroupName?: string;

  gstTaxability?: string;

  gstHsn?: string;

  gstSac?: string;

  pan?: string;

  panStatus?: string;

  panCategory?: string;

  residency?: string;

  narration?: string;

  amount?: number;

  metadata?: Record<string, unknown>;
}