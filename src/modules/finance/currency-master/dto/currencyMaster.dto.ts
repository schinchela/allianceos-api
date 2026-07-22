import type { CurrencyRoundingMode, CurrencyStatus } from "../types/currencyMaster.types";
export interface CreateCurrencyDto { code:string; name:string; symbol:string|null; decimalPrecision:number; roundingMode:CurrencyRoundingMode; isBaseCurrency:boolean; isReportingCurrency:boolean; allowTransactions:boolean; }
export interface UpdateCurrencyDto extends Partial<CreateCurrencyDto> { status?:CurrencyStatus; expectedVersion:number; }
