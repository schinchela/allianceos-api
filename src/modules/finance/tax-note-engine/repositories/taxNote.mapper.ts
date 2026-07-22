import type {
  TaxNote,
  TaxNoteEvent,
  TaxNoteLine,
  TaxNoteListItem,
  TaxNoteOriginalDocumentType,
  TaxNoteReportingStatus,
  TaxNoteStatus,
  TaxNoteSupplyType,
  TaxNoteTaxComponent,
  TaxNoteType,
  TaxClassificationSystem,
  TaxComponentCode,
  TaxNoteItemType,
} from "../entities";

export type TaxNoteRowDb = {
  id: string;
  tenant_id: string;
  finance_tenant_id: string;
  organization_id: string;
  financial_year_id: string;
  tax_note_type: TaxNoteType;
  tax_note_number: string | null;
  tax_note_date: string;
  original_document_type: TaxNoteOriginalDocumentType;
  original_document_id: string;
  original_document_number: string | null;
  original_document_date: string | null;
  party_id: string;
  statutory_reason_code: string;
  statutory_reason_description: string | null;
  reference_number: string | null;
  narration: string | null;
  jurisdiction_code: string;
  tax_regime_code: string;
  place_of_supply_code: string | null;
  supply_type: TaxNoteSupplyType | null;
  original_taxable_amount: number;
  revised_taxable_amount: number;
  taxable_amount_difference: number;
  original_tax_amount: number;
  revised_tax_amount: number;
  tax_amount_difference: number;
  original_gross_amount: number;
  revised_gross_amount: number;
  gross_amount_difference: number;
  currency_code: string;
  legislative_version_id: string | null;
  determination_snapshot_id: string | null;
  return_period_id: string | null;
  return_period_code: string | null;
  reporting_status: TaxNoteReportingStatus;
  status: TaxNoteStatus;
  posting_request_id: string | null;
  approved_at: string | null;
  approved_by: string | null;
  posted_at: string | null;
  posted_by: string | null;
  cancelled_at: string | null;
  cancelled_by: string | null;
  cancellation_reason: string | null;
  created_at: string;
  created_by: string | null;
  updated_at: string | null;
  updated_by: string | null;
};

export type TaxNoteLineRowDb = {
  id: string;
  tenant_id: string;
  finance_tenant_id: string;
  organization_id: string;
  tax_note_id: string;
  line_number: number;
  original_document_line_id: string | null;
  item_type: TaxNoteItemType;
  item_source_id: string | null;
  description: string;
  classification_system: TaxClassificationSystem | null;
  classification_id: string | null;
  classification_code: string | null;
  classification_description: string | null;
  quantity: number;
  unit_code: string | null;
  original_unit_rate: number;
  revised_unit_rate: number;
  original_taxable_amount: number;
  revised_taxable_amount: number;
  taxable_amount_difference: number;
  original_tax_rate: number;
  revised_tax_rate: number;
  original_tax_amount: number;
  revised_tax_amount: number;
  tax_amount_difference: number;
  original_gross_amount: number;
  revised_gross_amount: number;
  gross_amount_difference: number;
  tax_treatment_code: string | null;
  tax_profile_id: string | null;
  reverse_charge_applicable: number;
  cess_applicable: number;
  revenue_or_expense_account_id: string | null;
  party_control_account_id: string | null;
  cgst_account_id: string | null;
  sgst_account_id: string | null;
  igst_account_id: string | null;
  cess_account_id: string | null;
  legislative_version_id: string | null;
  determination_snapshot_id: string | null;
  reporting_mapping_id: string | null;
  created_at: string;
  created_by: string | null;
  updated_at: string | null;
  updated_by: string | null;
};

export type TaxNoteTaxComponentRowDb = {
  id: string;
  tenant_id: string;
  finance_tenant_id: string;
  organization_id: string;
  tax_note_id: string;
  tax_note_line_id: string;
  component_code: TaxComponentCode;
  original_rate: number;
  revised_rate: number;
  original_amount: number;
  revised_amount: number;
  amount_difference: number;
  tax_account_id: string | null;
  created_at: string;
  created_by: string | null;
};

export type TaxNoteEventRowDb = {
  id: string;
  tenant_id: string;
  finance_tenant_id: string;
  organization_id: string;
  tax_note_id: string;
  event_type: string;
  event_payload: string | null;
  created_at: string;
  created_by: string | null;
};

export class TaxNoteMapper {
  public static mapHeader(
    row: TaxNoteRowDb,
  ): Omit<TaxNote, "lines"> {
    return {
      id: row.id,
      tenantId: row.tenant_id,
      financeTenantId: row.finance_tenant_id,
      organizationId: row.organization_id,
      financialYearId: row.financial_year_id,
      taxNoteType: row.tax_note_type,
      taxNoteNumber: row.tax_note_number,
      taxNoteDate: row.tax_note_date,
      originalDocumentType: row.original_document_type,
      originalDocumentId: row.original_document_id,
      originalDocumentNumber: row.original_document_number,
      originalDocumentDate: row.original_document_date,
      partyId: row.party_id,
      statutoryReasonCode: row.statutory_reason_code,
      statutoryReasonDescription:
        row.statutory_reason_description,
      referenceNumber: row.reference_number,
      narration: row.narration,
      jurisdictionCode: row.jurisdiction_code,
      taxRegimeCode: row.tax_regime_code,
      placeOfSupplyCode: row.place_of_supply_code,
      supplyType: row.supply_type,
      originalTaxableAmount:
        Number(row.original_taxable_amount || 0),
      revisedTaxableAmount:
        Number(row.revised_taxable_amount || 0),
      taxableAmountDifference:
        Number(row.taxable_amount_difference || 0),
      originalTaxAmount:
        Number(row.original_tax_amount || 0),
      revisedTaxAmount:
        Number(row.revised_tax_amount || 0),
      taxAmountDifference:
        Number(row.tax_amount_difference || 0),
      originalGrossAmount:
        Number(row.original_gross_amount || 0),
      revisedGrossAmount:
        Number(row.revised_gross_amount || 0),
      grossAmountDifference:
        Number(row.gross_amount_difference || 0),
      currencyCode: row.currency_code,
      legislativeVersionId: row.legislative_version_id,
      determinationSnapshotId: row.determination_snapshot_id,
      returnPeriodId: row.return_period_id,
      returnPeriodCode: row.return_period_code,
      reportingStatus: row.reporting_status,
      status: row.status,
      postingRequestId: row.posting_request_id,
      approvedAt: row.approved_at,
      approvedBy: row.approved_by,
      postedAt: row.posted_at,
      postedBy: row.posted_by,
      cancelledAt: row.cancelled_at,
      cancelledBy: row.cancelled_by,
      cancellationReason: row.cancellation_reason,
      createdAt: row.created_at,
      createdBy: row.created_by,
      updatedAt: row.updated_at,
      updatedBy: row.updated_by,
    };
  }

  public static mapLine(
    row: TaxNoteLineRowDb,
    taxComponents: TaxNoteTaxComponent[],
  ): TaxNoteLine {
    return {
      id: row.id,
      tenantId: row.tenant_id,
      financeTenantId: row.finance_tenant_id,
      organizationId: row.organization_id,
      taxNoteId: row.tax_note_id,
      lineNumber: Number(row.line_number || 0),
      originalDocumentLineId:
        row.original_document_line_id,
      itemType: row.item_type,
      itemSourceId: row.item_source_id,
      description: row.description,
      classificationSystem: row.classification_system,
      classificationId: row.classification_id,
      classificationCode: row.classification_code,
      classificationDescription:
        row.classification_description,
      quantity: Number(row.quantity || 0),
      unitCode: row.unit_code,
      originalUnitRate:
        Number(row.original_unit_rate || 0),
      revisedUnitRate:
        Number(row.revised_unit_rate || 0),
      originalTaxableAmount:
        Number(row.original_taxable_amount || 0),
      revisedTaxableAmount:
        Number(row.revised_taxable_amount || 0),
      taxableAmountDifference:
        Number(row.taxable_amount_difference || 0),
      originalTaxRate:
        Number(row.original_tax_rate || 0),
      revisedTaxRate:
        Number(row.revised_tax_rate || 0),
      originalTaxAmount:
        Number(row.original_tax_amount || 0),
      revisedTaxAmount:
        Number(row.revised_tax_amount || 0),
      taxAmountDifference:
        Number(row.tax_amount_difference || 0),
      originalGrossAmount:
        Number(row.original_gross_amount || 0),
      revisedGrossAmount:
        Number(row.revised_gross_amount || 0),
      grossAmountDifference:
        Number(row.gross_amount_difference || 0),
      taxTreatmentCode: row.tax_treatment_code,
      taxProfileId: row.tax_profile_id,
      reverseChargeApplicable:
        Number(row.reverse_charge_applicable || 0) === 1,
      cessApplicable:
        Number(row.cess_applicable || 0) === 1,
      revenueOrExpenseAccountId:
        row.revenue_or_expense_account_id,
      partyControlAccountId:
        row.party_control_account_id,
      cgstAccountId: row.cgst_account_id,
      sgstAccountId: row.sgst_account_id,
      igstAccountId: row.igst_account_id,
      cessAccountId: row.cess_account_id,
      legislativeVersionId:
        row.legislative_version_id,
      determinationSnapshotId:
        row.determination_snapshot_id,
      reportingMappingId:
        row.reporting_mapping_id,
      createdAt: row.created_at,
      createdBy: row.created_by,
      updatedAt: row.updated_at,
      updatedBy: row.updated_by,
      taxComponents,
    };
  }

  public static mapComponent(
    row: TaxNoteTaxComponentRowDb,
  ): TaxNoteTaxComponent {
    return {
      id: row.id,
      tenantId: row.tenant_id,
      financeTenantId: row.finance_tenant_id,
      organizationId: row.organization_id,
      taxNoteId: row.tax_note_id,
      taxNoteLineId: row.tax_note_line_id,
      componentCode: row.component_code,
      originalRate: Number(row.original_rate || 0),
      revisedRate: Number(row.revised_rate || 0),
      originalAmount: Number(row.original_amount || 0),
      revisedAmount: Number(row.revised_amount || 0),
      amountDifference: Number(row.amount_difference || 0),
      taxAccountId: row.tax_account_id,
      createdAt: row.created_at,
      createdBy: row.created_by,
    };
  }

  public static mapEvent(
    row: TaxNoteEventRowDb,
  ): TaxNoteEvent {
    return {
      id: row.id,
      tenantId: row.tenant_id,
      financeTenantId: row.finance_tenant_id,
      organizationId: row.organization_id,
      taxNoteId: row.tax_note_id,
      eventType: row.event_type,
      eventPayload: row.event_payload,
      createdAt: row.created_at,
      createdBy: row.created_by,
    };
  }

  public static mapListItem(
    row: TaxNoteRowDb,
  ): TaxNoteListItem {
    return {
      id: row.id,
      taxNoteType: row.tax_note_type,
      taxNoteNumber: row.tax_note_number,
      taxNoteDate: row.tax_note_date,
      originalDocumentType:
        row.original_document_type,
      originalDocumentId:
        row.original_document_id,
      originalDocumentNumber:
        row.original_document_number,
      partyId: row.party_id,
      taxableAmountDifference:
        Number(row.taxable_amount_difference || 0),
      taxAmountDifference:
        Number(row.tax_amount_difference || 0),
      grossAmountDifference:
        Number(row.gross_amount_difference || 0),
      reportingStatus: row.reporting_status,
      status: row.status,
    };
  }
}
