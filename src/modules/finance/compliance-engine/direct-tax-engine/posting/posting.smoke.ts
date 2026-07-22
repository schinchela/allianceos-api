import {
  DirectTaxPostingService,
} from "./services";

const service =
  new DirectTaxPostingService();

const result =
  service.generate({
    applicable: true,

    voucherType: "PURCHASE_INVOICE",

    sourceDocumentId:
      "piv_smoke_001",

    grossAmount: 100000,

    taxAmount: 20000,

    expenseLedgerCode:
      "PURCHASE_EXPENSE",

    expenseLedgerName:
      "Purchase Expense",

    partyLedgerCode:
      "SUNDRY_CREDITORS",

    partyLedgerName:
      "Vendor",

    tdsPayableLedgerCode:
      "TDS_PAYABLE",

    tdsPayableLedgerName:
      "TDS Payable",

    withholdingCode:
      "TDS_194J_PROFESSIONAL_SERVICES",

    sectionReference:
      "393",

    paymentNatureCode:
      "PROFESSIONAL_SERVICES",

    currencyCode: "INR",

    metadata: {
      source: "posting-smoke",
    },
  });

console.log(
  JSON.stringify(result, null, 2),
);