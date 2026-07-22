import type { CreatePurchasePaymentInput, PurchasePayment } from "../entities";
function id(prefix:string){return `${prefix}_${crypto.randomUUID().replace(/-/g,"")}`;}
export class PurchasePaymentRepository {
  constructor(private readonly db:any){}
  async create(input:CreatePurchasePaymentInput,total:number){const paymentId=id("pp");await this.db.prepare(`INSERT INTO finance_purchase_payments
    (id,tenant_id,finance_tenant_id,organization_id,financial_year_id,payment_date,vendor_id,bank_account_id,payment_mode,narration,status,total_amount,created_at,created_by)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,datetime('now'),?)`).bind(paymentId,input.tenantId,input.financeTenantId,input.organizationId,input.financialYearId,input.paymentDate,
    input.vendorId,input.bankAccountId,input.paymentMode,input.narration??null,"DRAFT",total,input.createdBy??null).run();
    for(const line of input.lines){await this.db.prepare(`INSERT INTO finance_purchase_payment_lines (id,payment_id,obligation_id,payment_amount) VALUES (?,?,?,?)`)
      .bind(id("ppl"),paymentId,line.obligationId,line.paymentAmount).run();}return this.findById(input.tenantId,input.financeTenantId,input.organizationId,paymentId);}
  async findById(tenantId:string,financeTenantId:string,organizationId:string,paymentId:string):Promise<PurchasePayment|null>{const payment=await this.db.prepare(`SELECT * FROM finance_purchase_payments
    WHERE tenant_id=? AND finance_tenant_id=? AND organization_id=? AND id=?`).bind(tenantId,financeTenantId,organizationId,paymentId).first();if(!payment)return null;
    const lines=await this.db.prepare(`SELECT obligation_id AS obligationId,payment_amount AS paymentAmount FROM finance_purchase_payment_lines WHERE payment_id=?`).bind(paymentId).all();
    return {id:payment.id,tenantId:payment.tenant_id,financeTenantId:payment.finance_tenant_id,organizationId:payment.organization_id,financialYearId:payment.financial_year_id,
      paymentNumber:payment.payment_number??null,paymentDate:payment.payment_date,vendorId:payment.vendor_id,bankAccountId:payment.bank_account_id,paymentMode:payment.payment_mode,
      narration:payment.narration,status:payment.status,totalAmount:Number(payment.total_amount),postingRequestId:payment.posting_request_id??null,createdAt:payment.created_at,
      createdBy:payment.created_by,lines:lines.results} as PurchasePayment;}
  async list(tenantId:string,financeTenantId:string,organizationId:string,limit=50):Promise<PurchasePayment[]>{const rows=await this.db.prepare(`SELECT id FROM finance_purchase_payments
    WHERE tenant_id=? AND finance_tenant_id=? AND organization_id=? ORDER BY created_at DESC LIMIT ?`).bind(tenantId,financeTenantId,organizationId,limit).all();
    const items=await Promise.all(rows.results.map((r:any)=>this.findById(tenantId,financeTenantId,organizationId,r.id)));return items.filter(Boolean) as PurchasePayment[];}
  async updateStatus(tenantId:string,financeTenantId:string,organizationId:string,paymentId:string,status:string){await this.db.prepare(`UPDATE finance_purchase_payments SET status=?
    WHERE tenant_id=? AND finance_tenant_id=? AND organization_id=? AND id=?`).bind(status,tenantId,financeTenantId,organizationId,paymentId).run();
    return this.findById(tenantId,financeTenantId,organizationId,paymentId);}
  async updatePostingRequest(tenantId:string,financeTenantId:string,organizationId:string,paymentId:string,postingRequestId:string){await this.db.prepare(`UPDATE finance_purchase_payments
    SET posting_request_id=? WHERE tenant_id=? AND finance_tenant_id=? AND organization_id=? AND id=?`).bind(postingRequestId,tenantId,financeTenantId,organizationId,paymentId).run();}
}
