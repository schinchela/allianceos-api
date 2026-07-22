import { BaseFinanceService } from "../../shared/base/BaseFinanceService";
import type { CreateSettlementAccountDto, UpdateSettlementAccountDto } from "../dto/settlementAccounts.dto";
import type { SettlementAccountEntity } from "../entities/settlementAccounts.entity";
import { SettlementAccountsRepository, type SettlementAccountListFilters } from "../repository/settlementAccounts.repository";
import type { FinanceD1Database } from "../types/settlementAccounts.types";

export class SettlementAccountsService extends BaseFinanceService {
  private readonly repository: SettlementAccountsRepository;
  constructor(db: FinanceD1Database){super();this.repository=new SettlementAccountsRepository(db);}
  private context(t:string,o:string){return this.repository.resolvePublicContext(t,o);}
  private async validate(ft:string,org:string,d:CreateSettlementAccountDto|UpdateSettlementAccountDto,current?:SettlementAccountEntity){
    const postingAccountId=d.postingAccountId??current?.postingAccountId; if(postingAccountId){const a=this.ensureFound(await this.repository.findAccount(ft,org,postingAccountId),"Posting account was not found."); this.ensure(a.status==="ACTIVE","Posting account must be active."); this.ensure(a.postingAllowed===1,"Posting account must allow posting."); this.ensure(a.accountType==="ASSET","Settlement posting account must be an ASSET account.");}
    const currencyCode=(d.currencyCode??current?.currencyCode)?.trim().toUpperCase(); if(currencyCode){const c=this.ensureFound(await this.repository.findCurrency(ft,org,currencyCode),"Currency was not found."); this.ensure(c.status==="ACTIVE","Currency must be active."); this.ensure(c.allow_transactions===1,"Currency must be enabled for transactions.");}
    const type=d.accountType??current?.accountType; const bankName=d.bankName??current?.bankName; const wallet=d.walletProvider??current?.walletProvider;
    if(type==="BANK" && !bankName) this.validation({bankName:"Bank name is required for BANK settlement accounts."});
    if(type==="WALLET" && !wallet) this.validation({walletProvider:"Wallet provider is required for WALLET settlement accounts."});
    if((d.clearingRequired??current?.clearingRequired) && type==="CASH") this.validation({clearingRequired:"Cash settlement accounts cannot require clearing."});
    for(const id of d.compatiblePaymentMethodIds??current?.compatiblePaymentMethodIds??[]){const pm=this.ensureFound(await this.repository.findPaymentMethod(ft,org,id),"A compatible Payment Method was not found.");this.ensure(pm.status==="ACTIVE","Compatible Payment Methods must be active.");}
  }
  async list(t:string,o:string,f:SettlementAccountListFilters){const c=await this.context(t,o);return this.repository.list(c.tenant.financeTenantId,o,f);}
  async getById(t:string,o:string,id:string){const c=await this.context(t,o);return this.ensureFound(await this.repository.findById(c.tenant.financeTenantId,o,id),"Settlement Account not found.");}
  async create(t:string,o:string,u:string|null,d:CreateSettlementAccountDto){const c=await this.context(t,o);const code=this.normalizeCode(d.code);if(await this.repository.findByCode(c.tenant.financeTenantId,o,code))this.conflict("Settlement Account code already exists.");await this.validate(c.tenant.financeTenantId,o,d);return this.repository.create({...d,id:`fsa_${crypto.randomUUID().replace(/-/g,"")}`,financeTenantId:c.tenant.financeTenantId,organizationId:o,code,name:d.name.trim(),currencyCode:d.currencyCode.trim().toUpperCase(),userId:u,now:this.now()});}
  async update(t:string,o:string,id:string,u:string|null,d:UpdateSettlementAccountDto){const c=await this.context(t,o);const current=this.ensureFound(await this.repository.findById(c.tenant.financeTenantId,o,id),"Settlement Account not found.");const values:Record<string,unknown>={...d};delete values.expectedVersion;if(d.code!==undefined){const code=this.normalizeCode(d.code);const duplicate=await this.repository.findByCode(c.tenant.financeTenantId,o,code);if(duplicate&&duplicate.id!==id)this.conflict("Settlement Account code already exists.");values.code=code;}if(d.currencyCode!==undefined)values.currencyCode=d.currencyCode.trim().toUpperCase();await this.validate(c.tenant.financeTenantId,o,d,current);const updated=await this.repository.update({id,financeTenantId:c.tenant.financeTenantId,organizationId:o,expectedVersion:d.expectedVersion,values,userId:u,now:this.now()});if(!updated)this.conflict("Settlement Account version conflict.");return updated;}
  async archive(t:string,o:string,id:string,v:number,u:string|null){const c=await this.context(t,o);this.ensureFound(await this.repository.findById(c.tenant.financeTenantId,o,id),"Settlement Account not found.");if(!await this.repository.archive(c.tenant.financeTenantId,o,id,v,u,this.now()))this.conflict("Settlement Account version conflict.");}
}
