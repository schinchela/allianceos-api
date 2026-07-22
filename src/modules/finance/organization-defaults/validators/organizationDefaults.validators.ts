import { FinanceValidationError } from "../../shared/exceptions/FinanceValidationError";
import type { UpsertOrganizationDefaultsDto } from "../dto/organizationDefaults.dto";
import type { OrganizationDefaultsStatus } from "../types/organizationDefaults.types";
type JsonObject=Record<string,unknown>;
function obj(v:unknown):JsonObject{if(typeof v!=="object"||v===null||Array.isArray(v))throw new FinanceValidationError({body:"Request body must be an object."});return v as JsonObject;}
function req(v:unknown,f:string,max=80):string{if(typeof v!=="string"||!v.trim())throw new FinanceValidationError({[f]:"Required."});const n=v.trim().toUpperCase();if(n.length>max)throw new FinanceValidationError({[f]:`Must not exceed ${max} characters.`});return n;}
function opt(v:unknown,f:string,max=200):string|null{if(v===undefined||v===null||v==="")return null;if(typeof v!=="string")throw new FinanceValidationError({[f]:"Must be a string or null."});const n=v.trim();if(n.length>max)throw new FinanceValidationError({[f]:`Must not exceed ${max} characters.`});return n||null;}
function nn(v:unknown,f:string):number{if(v===undefined||v===null||v==="")return 0;const n=Number(v);if(!Number.isFinite(n)||n<0)throw new FinanceValidationError({[f]:"Must be a non-negative number."});return n;}
function ver(v:unknown):number|undefined{if(v===undefined||v===null||v==="")return undefined;const n=Number(v);if(!Number.isInteger(n)||n<1)throw new FinanceValidationError({expectedVersion:"Must be a positive integer."});return n;}
function meta(v:unknown):Record<string,unknown>|null{if(v===undefined||v===null)return null;if(typeof v!=="object"||Array.isArray(v))throw new FinanceValidationError({metadata:"Must be an object or null."});return v as Record<string,unknown>;}
function stat(v:unknown):OrganizationDefaultsStatus{const n=(typeof v==="string"?v:"ACTIVE").trim().toUpperCase();if(n!=="ACTIVE"&&n!=="INACTIVE")throw new FinanceValidationError({status:"Must be ACTIVE or INACTIVE."});return n;}
export function validateUpsertOrganizationDefaultsDto(value:unknown):UpsertOrganizationDefaultsDto{const v=obj(value);return{
 expectedVersion:ver(v.expectedVersion),baseCurrencyCode:req(v.baseCurrencyCode,"baseCurrencyCode",3),reportingCurrencyCode:opt(v.reportingCurrencyCode,"reportingCurrencyCode",3)?.toUpperCase()??null,
 defaultReceiptSettlementAccountId:opt(v.defaultReceiptSettlementAccountId,"defaultReceiptSettlementAccountId"),defaultPaymentSettlementAccountId:opt(v.defaultPaymentSettlementAccountId,"defaultPaymentSettlementAccountId"),
 defaultPaymentMethodId:opt(v.defaultPaymentMethodId,"defaultPaymentMethodId"),defaultPaymentTermCode:opt(v.defaultPaymentTermCode,"defaultPaymentTermCode",80)?.toUpperCase()??null,
 receivableControlAccountId:opt(v.receivableControlAccountId,"receivableControlAccountId"),payableControlAccountId:opt(v.payableControlAccountId,"payableControlAccountId"),
 advanceReceivedAccountId:opt(v.advanceReceivedAccountId,"advanceReceivedAccountId"),advancePaidAccountId:opt(v.advancePaidAccountId,"advancePaidAccountId"),
 roundOffAccountId:opt(v.roundOffAccountId,"roundOffAccountId"),exchangeGainAccountId:opt(v.exchangeGainAccountId,"exchangeGainAccountId"),exchangeLossAccountId:opt(v.exchangeLossAccountId,"exchangeLossAccountId"),
 bankChargesAccountId:opt(v.bankChargesAccountId,"bankChargesAccountId"),suspenseAccountId:opt(v.suspenseAccountId,"suspenseAccountId"),retainedEarningsAccountId:opt(v.retainedEarningsAccountId,"retainedEarningsAccountId"),
 currentYearResultAccountId:opt(v.currentYearResultAccountId,"currentYearResultAccountId"),outputCgstAccountId:opt(v.outputCgstAccountId,"outputCgstAccountId"),
 outputSgstAccountId:opt(v.outputSgstAccountId,"outputSgstAccountId"),outputIgstAccountId:opt(v.outputIgstAccountId,"outputIgstAccountId"),
 outputUtgstAccountId:opt(v.outputUtgstAccountId,"outputUtgstAccountId"),outputCessAccountId:opt(v.outputCessAccountId,"outputCessAccountId"),postingTolerance:nn(v.postingTolerance,"postingTolerance"),settlementTolerance:nn(v.settlementTolerance,"settlementTolerance"),
 metadata:meta(v.metadata),status:stat(v.status),};}
