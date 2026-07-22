export const contraVoucherManifest = {
  engine: "contra-voucher",
  name: "Contra Voucher Engine",
  version: "1.0.0",
  module: "finance",
  description:
    "Finance contra voucher engine for cash and bank transfers with posting and ledger integration.",

  dependencies: [
    "finance-foundation",
    "financial-years",
    "chart-of-accounts",
    "posting-engine",
    "ledger-engine",
  ],

  publishesEvents: [
    "ContraVoucherCreated",
    "ContraVoucherUpdated",
    "ContraVoucherValidated",
    "ContraVoucherPosted",
    "ContraVoucherCancelled",
  ],

  consumesEvents: [],

  services: [
    "createContraVoucher",
    "updateContraVoucher",
    "getContraVoucher",
    "listContraVouchers",
    "validateContraVoucher",
    "postContraVoucher",
    "cancelContraVoucher",
  ],

  permissions: [
    "FINANCE_CONTRA_VOUCHER_VIEW",
    "FINANCE_CONTRA_VOUCHER_CREATE",
    "FINANCE_CONTRA_VOUCHER_UPDATE",
    "FINANCE_CONTRA_VOUCHER_POST",
    "FINANCE_CONTRA_VOUCHER_CANCEL",
  ],

  adapterPoints: [
    "numbering",
    "posting",
    "approval",
    "audit",
    "banking",
  ],
} as const;