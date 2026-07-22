export type PurchaseInvoiceStatus = "DRAFT" | "POSTED" | "CANCELLED" | "REVERSED";
export type PurchaseInvoiceTransition = "POST" | "CANCEL" | "REVERSE";
export type PurchaseInvoiceSourceType = "DIRECT" | "FROM_PO" | "FROM_GRN" | "MIXED";
export type PurchaseInvoiceLineItemType = "GOODS" | "SERVICE" | "ASSET" | "EXPENSE";
export type PurchaseTaxSupplyType = "INTRA_STATE" | "INTER_STATE" | "UNION_TERRITORY";

export interface PurchaseInvoiceLine {
 id:string; tenantId:string; financeTenantId:string; organizationId:string; purchaseInvoiceId:string;
 lineNumber:number; itemType:PurchaseInvoiceLineItemType; description:string; quantity:number; rate:number; discount:number;
 taxRate:number; taxAmount:number; netAmount:number; grossAmount:number;
 taxProfileId?:string|null; hsnSacCode?:string|null; classificationSystem?:"HSN"|"SAC";
 taxTreatment?:"TAXABLE"|"EXEMPT"|"NIL_RATED"|"NON_TAXABLE"|"ZERO_RATED";
 reverseCharge?:boolean; itcEligible?:boolean; itcEligibilityPercent?:number;
 sourceGrnLineId?:string|null; sourcePoLineId?:string|null; debitAccountId:string; inputTaxAccountId?:string|null;
 createdAt:string; createdBy?:string|null;
}
export interface PurchaseInvoice {
 id:string; tenantId:string; financeTenantId:string; organizationId:string; financialYearId:string;
 invoiceNumber?:string|null; supplierInvoiceNumber?:string|null; invoiceDate:string; vendorId:string;
 sourceType:PurchaseInvoiceSourceType; purchaseOrderId?:string|null; grnId?:string|null; status:PurchaseInvoiceStatus;
 taxSupplyType:PurchaseTaxSupplyType; jurisdictionCode:"IN"; taxRegimeCode:"GST"; taxProfileSnapshot?:string|null;
 totalTaxAmount:number; totalAmount:number; netAmount:number; postingRequestId?:string|null;
 version:number; createdAt:string; createdBy?:string|null; updatedAt?:string|null; updatedBy?:string|null;
 cancelledAt?:string|null; cancelledBy?:string|null; cancellationReason?:string|null;
 reversedAt?:string|null; reversedBy?:string|null; reversalReason?:string|null; lines?:PurchaseInvoiceLine[];
}
export interface CreatePurchaseInvoiceLineInput {
 itemType:PurchaseInvoiceLineItemType; description:string; quantity:number; rate:number; discount?:number; taxRate?:number;
 taxProfileId?:string|null; hsnSacCode?:string|null; classificationSystem?:"HSN"|"SAC";
 taxTreatment?:"TAXABLE"|"EXEMPT"|"NIL_RATED"|"NON_TAXABLE"|"ZERO_RATED";
 reverseCharge?:boolean; itcEligible?:boolean; itcEligibilityPercent?:number; sourceGrnLineId?:string; sourcePoLineId?:string;
 debitAccountId:string; inputTaxAccountId?:string|null; taxFacts?:Record<string,unknown>;
}
export interface CreatePurchaseInvoiceInput {
 tenantId:string; financeTenantId:string; organizationId:string; financialYearId:string; invoiceDate:string; vendorId:string;
 supplierInvoiceNumber:string; purchaseOrderId?:string; grnId?:string; taxSupplyType?:PurchaseTaxSupplyType;
 jurisdictionCode?:string; taxRegimeCode?:string; taxProfileSnapshot?:string|null; lines:CreatePurchaseInvoiceLineInput[]; createdBy?:string|null;
}
export interface UpdatePurchaseInvoiceInput extends CreatePurchaseInvoiceInput { invoiceId:string; expectedVersion:number; updatedBy?:string|null; }
