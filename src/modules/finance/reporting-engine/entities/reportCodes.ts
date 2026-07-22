export const FinanceReportCodes = {
  GSTR1: "GSTR1",
  GSTR3B: "GSTR3B",

  PURCHASE_REGISTER: "PURCHASE_REGISTER",
  SALES_REGISTER: "SALES_REGISTER",

  ITC_REGISTER: "ITC_REGISTER",

  VENDOR_GST_SUMMARY: "VENDOR_GST_SUMMARY",
  CUSTOMER_GST_SUMMARY: "CUSTOMER_GST_SUMMARY",

  HSN_SALES: "HSN_SALES",
  HSN_PURCHASE: "HSN_PURCHASE",

  GSTR9: "GSTR9",
} as const;

export type FinanceReportCode =
  typeof FinanceReportCodes[
    keyof typeof FinanceReportCodes
  ];