import type { BusinessContext } from "../../../../../kernel";
import { PurchasePaymentValidator } from "../validators";
import { PurchasePaymentRules } from "../business-rules";
import { PurchasePaymentRepository } from "../repositories";
import { ObligationExecutor } from "../../../obligation-engine/executors/obligation.executor";
import type { AdjustObligationInput } from "../../../obligation-engine/entities";
import { ObligationRepository } from "../../../obligation-engine/repositories";
import { PostingService } from "../../../posting-engine/services/posting.service";
import { PostingRepository } from "../../../posting-engine/repositories/posting.repository";
import { ReferenceResolutionService } from "../../../transaction-foundation/services/referenceResolution.service";
import { TransactionImpactPreviewService } from "../../../transaction-foundation/services/transactionImpactPreview.service";
import type { FinanceD1Database } from "../../../shared/base/BaseFinanceRepository";
import type { CreatePurchasePaymentInput } from "../entities";
import { FinancePaymentApprovalService } from "../../../payment-approval";

export class PurchasePaymentService {
  private readonly repo:PurchasePaymentRepository; private readonly references:ReferenceResolutionService; private readonly previews:TransactionImpactPreviewService;
  constructor(private readonly db:FinanceD1Database){this.repo=new PurchasePaymentRepository(db);this.references=new ReferenceResolutionService(db);this.previews=new TransactionImpactPreviewService(db);}
  async create(input:CreatePurchasePaymentInput){const errors=PurchasePaymentValidator.validate(input);if(errors.length)throw new Error(errors.join(", "));
    await this.references.resolveParty(input.tenantId,input.organizationId,input.vendorId);
    await this.references.resolveConfiguredAccount(input.tenantId,input.organizationId,{purpose:"PAYMENT_SETTLEMENT",partyId:null,explicitAccountId:null,settlementAccountId:input.bankAccountId});
    return this.repo.create(input,PurchasePaymentRules.calculateTotal(input.lines));}
  async findById(params:{tenantId:string;financeTenantId:string;organizationId:string;paymentId:string}){return this.repo.findById(params.tenantId,params.financeTenantId,params.organizationId,params.paymentId);}
  async list(params:{tenantId:string;financeTenantId:string;organizationId:string;limit?:number}){return this.repo.list(params.tenantId,params.financeTenantId,params.organizationId,params.limit??50);}
  async preview(params:{tenantId:string;financeTenantId:string;organizationId:string;paymentId:string}){const payment=await this.findById(params);if(!payment)throw new Error("Purchase payment not found.");
    const payable=await this.references.resolveConfiguredAccount(payment.tenantId,payment.organizationId,{purpose:"PAYABLE_CONTROL",partyId:payment.vendorId,explicitAccountId:null,settlementAccountId:null});
    const settlement=await this.references.resolveConfiguredAccount(payment.tenantId,payment.organizationId,{purpose:"PAYMENT_SETTLEMENT",partyId:null,explicitAccountId:null,settlementAccountId:payment.bankAccountId});
    return this.previews.preview(payment.tenantId,payment.organizationId,{documentType:"PURCHASE_PAYMENT",currencyCode:"INR",grossAmount:payment.totalAmount,netAmount:payment.totalAmount,
      allocatedAmount:payment.totalAmount,unallocatedAmount:0,ledgerLines:[{accountId:payable.account.value,partyId:payment.vendorId,debitAmount:payment.totalAmount,creditAmount:0,source:payable.source,sourceLabel:payable.sourceLabel},
      {accountId:settlement.account.value,debitAmount:0,creditAmount:payment.totalAmount,source:settlement.source,sourceLabel:settlement.sourceLabel}],partyMovements:[{partyId:payment.vendorId,movementAmount:-payment.totalAmount}]});}
  async post(params:{tenantId:string;financeTenantId:string;organizationId:string;paymentId:string;userId?:string|null}){const existing=await this.findById(params);if(!existing)throw new Error("Purchase payment not found.");if(existing.status!=="DRAFT")throw new Error("Only draft purchase payments can be posted.");
    await new FinancePaymentApprovalService(this.db).assertApprovedOrCreate({tenantId:existing.tenantId,financeTenantId:existing.financeTenantId,organizationId:existing.organizationId,paymentType:"PURCHASE_PAYMENT",paymentId:existing.id,amount:existing.totalAmount,currencyCode:"INR",title:`Purchase Payment ${existing.paymentNumber??existing.id}`,description:existing.narration??"Purchase Payment requires approval before posting.",userId:params.userId??null});
    const payment=await this.repo.updateStatus(params.tenantId,params.financeTenantId,params.organizationId,params.paymentId,"POSTED");if(!payment)throw new Error("Purchase payment not found after update.");
    const context:BusinessContext={tenantId:payment.tenantId,financeTenantId:payment.financeTenantId,organizationId:payment.organizationId,financialYearId:payment.financialYearId,userId:params.userId??"system",timestamp:new Date().toISOString()};
    const obligationExecutor=new ObligationExecutor(new ObligationRepository(this.db));for(const line of payment.lines??[]){const adjustInput:AdjustObligationInput={organizationId:payment.organizationId,financialYearId:payment.financialYearId,
      obligationId:line.obligationId,settledAmountDelta:line.paymentAmount,reason:"Purchase payment posted.",metadata:{purchasePaymentId:payment.id}};const result=await obligationExecutor.execute(context,{action:"ADJUST",input:adjustInput});
      if(!result.success||!result.data)throw new Error(result.issues.map(i=>`${i.code}: ${i.message}`).join(" ")||"Failed to adjust payable obligation.");}
    const payable=await this.references.resolveConfiguredAccount(payment.tenantId,payment.organizationId,{purpose:"PAYABLE_CONTROL",partyId:payment.vendorId,explicitAccountId:null,settlementAccountId:null});
    const settlement=await this.references.resolveConfiguredAccount(payment.tenantId,payment.organizationId,{purpose:"PAYMENT_SETTLEMENT",partyId:null,explicitAccountId:null,settlementAccountId:payment.bankAccountId});
    const postingService=new PostingService(new PostingRepository(this.db));const postingRequest=await postingService.createRequest({tenantId:payment.tenantId,financeTenantId:payment.financeTenantId,
      organizationId:payment.organizationId,sourceEngine:"FINANCE",sourceType:"PAYMENT",sourceId:payment.id,postingDate:payment.paymentDate,financialYearId:payment.financialYearId,accountingPeriodId:null,
      referenceNumber:payment.paymentNumber??payment.id,narration:payment.narration??"Purchase Payment",userId:params.userId??null,lines:[{accountId:payable.account.value,partyId:payment.vendorId,debit:payment.totalAmount,credit:0,lineNarration:"Vendor payable settled",sourceLineId:payment.id,sequenceNumber:10},
      {accountId:settlement.account.value,partyId:null,debit:0,credit:payment.totalAmount,lineNarration:"Settlement outflow",sourceLineId:payment.id,sequenceNumber:20}]});
    await this.repo.updatePostingRequest(payment.tenantId,payment.financeTenantId,payment.organizationId,payment.id,postingRequest.id);await postingService.validateRequest(payment.tenantId,payment.financeTenantId,payment.organizationId,postingRequest.id,params.userId??null);
    await postingService.postRequest(payment.tenantId,payment.financeTenantId,payment.organizationId,postingRequest.id,params.userId??null);return this.findById(params);}
  async cancel(params:{tenantId:string;financeTenantId:string;organizationId:string;paymentId:string}){return this.repo.updateStatus(params.tenantId,params.financeTenantId,params.organizationId,params.paymentId,"CANCELLED");}
}
