export type DirectTaxMappingType =
  | "VENDOR"
  | "CUSTOMER"
  | "LEDGER"
  | "LEDGER_GROUP"
  | "EXPENSE_HEAD"
  | "INVENTORY_GROUP"
  | "GST"
  | "PAN"
  | "NARRATION"
  | "VOUCHER_TYPE"
  | "TRANSACTION_TYPE"
  | "DEFAULT";

export type DirectTaxMappingTaxDirection =
  | "WITHHOLDING"
  | "COLLECTION";