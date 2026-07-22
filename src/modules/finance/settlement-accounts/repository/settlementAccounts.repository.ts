import { BaseFinanceRepository } from "../../shared/base/BaseFinanceRepository";
import { mapSettlementAccountRow, type SettlementAccountEntity, type SettlementAccountRow } from "../entities/settlementAccounts.entity";
import type { FinanceD1Database, SettlementAccountDirection, SettlementAccountStatus, SettlementAccountType } from "../types/settlementAccounts.types";

export interface SettlementAccountListFilters { status?: SettlementAccountStatus; accountType?: SettlementAccountType; direction?: SettlementAccountDirection; currencyCode?: string; }

export class SettlementAccountsRepository extends BaseFinanceRepository {
  constructor(db: FinanceD1Database) { super(db); }
  async resolvePublicContext(tenantCode: string, organizationId: string) { return this.resolveContext(tenantCode, organizationId); }
  async findAccount(financeTenantId: string, organizationId: string, id: string) {
    const row = await this.first<{id:string;status:string;account_type:string;posting_allowed:number}>(`SELECT id,status,account_type,posting_allowed FROM finance_accounts WHERE finance_tenant_id=? AND organization_id=? AND id=? AND deleted_at IS NULL`, [financeTenantId, organizationId, id]);
    return row ? { id: row.id, status: row.status, accountType: row.account_type, postingAllowed: row.posting_allowed } : null;
  }
  async findCurrency(financeTenantId: string, organizationId: string, code: string) {
    return this.first<{
  code: string;
  status: string;
  allow_transactions: number;
}>(
  `SELECT
     code,
     status,
     allow_transactions
   FROM finance_currencies
   WHERE finance_tenant_id = ?
     AND organization_id = ?
     AND code = ?
     AND deleted_at IS NULL`,
  [
    financeTenantId,
    organizationId,
    code,
  ],
);
  }
  async findPaymentMethod(financeTenantId: string, organizationId: string, id: string) {
    return this.first<{id:string;status:string}>(`SELECT id,status FROM finance_payment_methods WHERE finance_tenant_id=? AND organization_id=? AND id=? AND deleted_at IS NULL`, [financeTenantId, organizationId, id]);
  }
  async findById(ft:string, org:string, id:string) { const row=await this.first<SettlementAccountRow>(`SELECT * FROM finance_settlement_accounts WHERE finance_tenant_id=? AND organization_id=? AND id=? AND deleted_at IS NULL`,[ft,org,id]); return row?mapSettlementAccountRow(row):null; }
  async findByCode(ft:string, org:string, code:string) { const row=await this.first<SettlementAccountRow>(`SELECT * FROM finance_settlement_accounts WHERE finance_tenant_id=? AND organization_id=? AND code=? AND deleted_at IS NULL`,[ft,org,code]); return row?mapSettlementAccountRow(row):null; }
  async list(ft:string,org:string,filters:SettlementAccountListFilters):Promise<SettlementAccountEntity[]> {
    const where=["finance_tenant_id = ?","organization_id = ?","deleted_at IS NULL"]; const bindings:Array<string|number>=[ft,org];
    if(filters.status){where.push("status = ?");bindings.push(filters.status);} if(filters.accountType){where.push("account_type = ?");bindings.push(filters.accountType);} if(filters.direction){where.push("direction = ?");bindings.push(filters.direction);} if(filters.currencyCode){where.push("currency_code = ?");bindings.push(filters.currencyCode);}
    const rows=await this.all<SettlementAccountRow>(`SELECT * FROM finance_settlement_accounts WHERE ${where.join(" AND ")} ORDER BY name ASC, code ASC`,bindings); return rows.map(mapSettlementAccountRow);
  }
  async create(r:any):Promise<SettlementAccountEntity>{
    await this.run(`INSERT INTO finance_settlement_accounts (id,finance_tenant_id,organization_id,code,name,description,account_type,posting_account_id,currency_code,direction,default_for_receipts,default_for_payments,reconciliation_required,clearing_required,bank_name,bank_account_name,bank_account_number_last4,ifsc_code,swift_code,wallet_provider,compatible_payment_method_ids_json,metadata_json,status,created_at,created_by,updated_at,updated_by,version) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'ACTIVE',?,?,?,?,1)`,[r.id,r.financeTenantId,r.organizationId,r.code,r.name,r.description,r.accountType,r.postingAccountId,r.currencyCode,r.direction,r.defaultForReceipts?1:0,r.defaultForPayments?1:0,r.reconciliationRequired?1:0,r.clearingRequired?1:0,r.bankName,r.bankAccountName,r.bankAccountNumberLast4,r.ifscCode,r.swiftCode,r.walletProvider,JSON.stringify(r.compatiblePaymentMethodIds),r.metadata?JSON.stringify(r.metadata):null,r.now,r.userId,r.now,r.userId]);
    return this.findById(r.financeTenantId,r.organizationId,r.id) as Promise<SettlementAccountEntity>;
  }
  async update(r:{id:string;financeTenantId:string;organizationId:string;expectedVersion:number;values:Record<string,unknown>;userId:string|null;now:string}):Promise<SettlementAccountEntity|null>{
    const map:Record<string,string>={code:"code",name:"name",description:"description",accountType:"account_type",postingAccountId:"posting_account_id",currencyCode:"currency_code",direction:"direction",defaultForReceipts:"default_for_receipts",defaultForPayments:"default_for_payments",reconciliationRequired:"reconciliation_required",clearingRequired:"clearing_required",bankName:"bank_name",bankAccountName:"bank_account_name",bankAccountNumberLast4:"bank_account_number_last4",ifscCode:"ifsc_code",swiftCode:"swift_code",walletProvider:"wallet_provider",compatiblePaymentMethodIds:"compatible_payment_method_ids_json",metadata:"metadata_json",status:"status"};
    const bools=new Set(["defaultForReceipts","defaultForPayments","reconciliationRequired","clearingRequired"]); const jsons=new Set(["compatiblePaymentMethodIds","metadata"]); const cols:string[]=[]; const b:Array<string|number|null>=[];
    for(const [k,c] of Object.entries(map)){if(!(k in r.values))continue; let v=r.values[k]; if(bools.has(k))v=v?1:0; if(jsons.has(k))v=v===null?null:JSON.stringify(v); cols.push(`${c} = ?`); b.push(v as string|number|null);} if(!cols.length)return this.findById(r.financeTenantId,r.organizationId,r.id);
    cols.push("updated_at = ?","updated_by = ?","version = version + 1"); b.push(r.now,r.userId,r.financeTenantId,r.organizationId,r.id,r.expectedVersion);
    const result=await this.run(`UPDATE finance_settlement_accounts SET ${cols.join(", ")} WHERE finance_tenant_id=? AND organization_id=? AND id=? AND version=? AND deleted_at IS NULL`,b); if((result.meta?.changes??0)===0)return null; return this.findById(r.financeTenantId,r.organizationId,r.id);
  }
  async archive(ft:string,org:string,id:string,version:number,userId:string|null,now:string){const result=await this.run(`UPDATE finance_settlement_accounts SET deleted_at=?,deleted_by=?,updated_at=?,updated_by=?,version=version+1 WHERE finance_tenant_id=? AND organization_id=? AND id=? AND version=? AND deleted_at IS NULL`,[now,userId,now,userId,ft,org,id,version]);return (result.meta?.changes??0)>0;}
}
