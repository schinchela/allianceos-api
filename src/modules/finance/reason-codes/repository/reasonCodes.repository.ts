import { BaseFinanceRepository } from "../../shared/base/BaseFinanceRepository";
import { mapReasonCodeRow, type ReasonCodeEntity, type ReasonCodeRow } from "../entities/reasonCodes.entity";
import type { FinanceD1Database, ReasonCodeCategory, ReasonCodeStatus } from "../types/reasonCodes.types";

export interface ReasonCodeListFilters { status?: ReasonCodeStatus; category?: ReasonCodeCategory; transactionType?: string; }

export class ReasonCodesRepository extends BaseFinanceRepository {
  public constructor(db: FinanceD1Database) { super(db); }
  async resolvePublicContext(tenantCode: string, organizationId: string) { return this.resolveContext(tenantCode, organizationId); }
  async findById(ft: string, org: string, id: string): Promise<ReasonCodeEntity | null> {
    const row = await this.first<ReasonCodeRow>(`SELECT * FROM finance_reason_codes WHERE finance_tenant_id=? AND organization_id=? AND id=? AND deleted_at IS NULL`, [ft, org, id]);
    return row ? mapReasonCodeRow(row) : null;
  }
  async findByCode(ft: string, org: string, code: string): Promise<ReasonCodeEntity | null> {
    const row = await this.first<ReasonCodeRow>(`SELECT * FROM finance_reason_codes WHERE finance_tenant_id=? AND organization_id=? AND code=? AND deleted_at IS NULL`, [ft, org, code]);
    return row ? mapReasonCodeRow(row) : null;
  }
  async list(ft: string, org: string, filters: ReasonCodeListFilters): Promise<ReasonCodeEntity[]> {
    const where=["finance_tenant_id=?","organization_id=?","deleted_at IS NULL"]; const bindings:Array<string|number>=[ft,org];
    if(filters.status){where.push("status=?");bindings.push(filters.status);} if(filters.category){where.push("category=?");bindings.push(filters.category);} if(filters.transactionType){where.push("allowed_transaction_types_json LIKE ?");bindings.push(`%\"${filters.transactionType}\"%`);}
    const rows=await this.all<ReasonCodeRow>(`SELECT * FROM finance_reason_codes WHERE ${where.join(" AND ")} ORDER BY category ASC,name ASC,code ASC`,bindings);
    return rows.map(mapReasonCodeRow);
  }
  async create(r:{id:string;financeTenantId:string;organizationId:string;code:string;name:string;description:string|null;category:string;allowedTransactionTypes:string[];remarksRequired:boolean;approvalRequired:boolean;supportingDocumentRequired:boolean;accountingImpact:boolean;effectiveFrom:string|null;effectiveTo:string|null;metadata:Record<string,unknown>|null;userId:string|null;now:string;}):Promise<ReasonCodeEntity>{
    await this.run(`INSERT INTO finance_reason_codes (id,finance_tenant_id,organization_id,code,name,description,category,allowed_transaction_types_json,remarks_required,approval_required,supporting_document_required,accounting_impact,effective_from,effective_to,metadata_json,status,created_at,created_by,updated_at,updated_by,version) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'ACTIVE',?,?,?,?,1)`,[r.id,r.financeTenantId,r.organizationId,r.code,r.name,r.description,r.category,JSON.stringify(r.allowedTransactionTypes),r.remarksRequired?1:0,r.approvalRequired?1:0,r.supportingDocumentRequired?1:0,r.accountingImpact?1:0,r.effectiveFrom,r.effectiveTo,r.metadata?JSON.stringify(r.metadata):null,r.now,r.userId,r.now,r.userId]);
    return this.findById(r.financeTenantId,r.organizationId,r.id) as Promise<ReasonCodeEntity>;
  }
  async update(r:{id:string;financeTenantId:string;organizationId:string;expectedVersion:number;values:Record<string,unknown>;userId:string|null;now:string;}):Promise<ReasonCodeEntity|null>{
    const mapping:Record<string,string>={code:"code",name:"name",description:"description",category:"category",allowedTransactionTypes:"allowed_transaction_types_json",remarksRequired:"remarks_required",approvalRequired:"approval_required",supportingDocumentRequired:"supporting_document_required",accountingImpact:"accounting_impact",effectiveFrom:"effective_from",effectiveTo:"effective_to",metadata:"metadata_json",status:"status"};
    const bools=new Set(["remarksRequired","approvalRequired","supportingDocumentRequired","accountingImpact"]); const jsons=new Set(["allowedTransactionTypes","metadata"]); const cols:string[]=[]; const bindings:Array<string|number|null>=[];
    for(const [key,col] of Object.entries(mapping)){if(!(key in r.values))continue;let value=r.values[key];if(bools.has(key))value=value?1:0;if(jsons.has(key))value=value===null?null:JSON.stringify(value);cols.push(`${col}=?`);bindings.push(value as string|number|null);}
    if(!cols.length)return this.findById(r.financeTenantId,r.organizationId,r.id); cols.push("updated_at=?","updated_by=?","version=version+1");bindings.push(r.now,r.userId,r.financeTenantId,r.organizationId,r.id,r.expectedVersion);
    const result=await this.run(`UPDATE finance_reason_codes SET ${cols.join(",")} WHERE finance_tenant_id=? AND organization_id=? AND id=? AND version=? AND deleted_at IS NULL`,bindings);
    if((result.meta?.changes??0)===0)return null; return this.findById(r.financeTenantId,r.organizationId,r.id);
  }
  async archive(ft:string,org:string,id:string,expectedVersion:number,userId:string|null,now:string):Promise<boolean>{
    const result=await this.run(`UPDATE finance_reason_codes SET deleted_at=?,deleted_by=?,updated_at=?,updated_by=?,version=version+1 WHERE finance_tenant_id=? AND organization_id=? AND id=? AND version=? AND deleted_at IS NULL`,[now,userId,now,userId,ft,org,id,expectedVersion]);return (result.meta?.changes??0)>0;
  }
}
