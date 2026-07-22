import { BaseFinanceService } from "../../shared/base/BaseFinanceService";
import type { CreateReasonCodeDto, UpdateReasonCodeDto } from "../dto/reasonCodes.dto";
import type { ReasonCodeEntity } from "../entities/reasonCodes.entity";
import { ReasonCodesRepository, type ReasonCodeListFilters } from "../repository/reasonCodes.repository";
import type { FinanceD1Database } from "../types/reasonCodes.types";

export class ReasonCodesService extends BaseFinanceService {
  private readonly repository: ReasonCodesRepository;
  public constructor(db: FinanceD1Database){super();this.repository=new ReasonCodesRepository(db);}
  private async context(tenantCode:string,organizationId:string){return this.repository.resolvePublicContext(tenantCode,organizationId);}
  private id():string{return `frc_${crypto.randomUUID().replaceAll("-","")}`;}
  private validateDates(from:string|null|undefined,to:string|null|undefined,current?:ReasonCodeEntity):void{
    const start=from===undefined?current?.effectiveFrom??null:from; const end=to===undefined?current?.effectiveTo??null:to;
    if(start&&end&&end<start)this.validation({effectiveTo:"Must be on or after effectiveFrom."});
  }
  async list(tenantCode:string,organizationId:string,filters:ReasonCodeListFilters){const ctx=await this.context(tenantCode,organizationId);return this.repository.list(ctx.tenant.financeTenantId,organizationId,filters);}
  async getById(tenantCode:string,organizationId:string,id:string){const ctx=await this.context(tenantCode,organizationId);return this.ensureFound(await this.repository.findById(ctx.tenant.financeTenantId,organizationId,id),"Reason Code not found.");}
  async create(tenantCode:string,organizationId:string,userId:string|null,dto:CreateReasonCodeDto){const ctx=await this.context(tenantCode,organizationId);const code=this.normalizeCode(dto.code);if(!code)this.validation({code:"A valid code is required."});if(await this.repository.findByCode(ctx.tenant.financeTenantId,organizationId,code))this.conflict("Reason Code already exists.");this.validateDates(dto.effectiveFrom,dto.effectiveTo);return this.repository.create({id:this.id(),financeTenantId:ctx.tenant.financeTenantId,organizationId,code,name:dto.name.trim(),description:this.optionalString(dto.description),category:dto.category,allowedTransactionTypes:dto.allowedTransactionTypes,remarksRequired:dto.remarksRequired,approvalRequired:dto.approvalRequired,supportingDocumentRequired:dto.supportingDocumentRequired,accountingImpact:dto.accountingImpact,effectiveFrom:dto.effectiveFrom,effectiveTo:dto.effectiveTo,metadata:dto.metadata,userId,now:this.now()});}
  async update(tenantCode:string,organizationId:string,id:string,userId:string|null,dto:UpdateReasonCodeDto){const ctx=await this.context(tenantCode,organizationId);const current=this.ensureFound(await this.repository.findById(ctx.tenant.financeTenantId,organizationId,id),"Reason Code not found.");const values:Record<string,unknown>={...dto};delete values.expectedVersion;if(dto.code!==undefined){const code=this.normalizeCode(dto.code);if(!code)this.validation({code:"A valid code is required."});const duplicate=await this.repository.findByCode(ctx.tenant.financeTenantId,organizationId,code);if(duplicate&&duplicate.id!==id)this.conflict("Reason Code already exists.");values.code=code;}if(dto.name!==undefined)values.name=dto.name.trim();if(dto.description!==undefined)values.description=this.optionalString(dto.description);this.validateDates(dto.effectiveFrom,dto.effectiveTo,current);const updated=await this.repository.update({id,financeTenantId:ctx.tenant.financeTenantId,organizationId,expectedVersion:dto.expectedVersion,values,userId,now:this.now()});if(!updated)this.conflict("Reason Code version conflict.");return updated;}
  async archive(tenantCode:string,organizationId:string,id:string,expectedVersion:number,userId:string|null){const ctx=await this.context(tenantCode,organizationId);const ok=await this.repository.archive(ctx.tenant.financeTenantId,organizationId,id,expectedVersion,userId,this.now());if(!ok)this.conflict("Reason Code version conflict or record not found.");}
}
