import type {
  DirectTaxMappingTaxDirection,
  DirectTaxMappingType,
} from "./mapping.enums";

export interface DirectTaxMapping {
  id: string;

  tenantId: string;
  financeTenantId: string;
  organizationId: string;

  mappingName: string;
  mappingCode?: string;

  mappingType: DirectTaxMappingType;

  priority: number;

  enabled: boolean;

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

  panStatus?: string;
  panCategory?: string;

  residency?: string;

  transactionType?: string;
  voucherType?: string;

  narrationContains?: string;

  amountMin?: number;
  amountMax?: number;

  taxDirection?: DirectTaxMappingTaxDirection;

  withholdingCode: string;

  paymentNatureCode: string;

  category?: string;

  confidence: number;

  effectiveFrom?: string;
  effectiveTo?: string;

  notes?: string;

  metadata?: Record<string, unknown>;

  createdAt: string;
  updatedAt: string;
  createdBy?: string;
  updatedBy?: string;
}