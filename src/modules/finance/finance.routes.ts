import { Hono } from "hono";

import { chartOfAccountsRoutes } from "./chart-of-accounts";
import { financeFoundationRoutes } from "./foundation";
import { financeInitializationRoutes } from "./initialization/initialization.index";
import { financeManifest } from "./manifest/finance.manifest";
import { financeProductRegistrationRoutes } from "./product-registration/financeProductRegistration.routes";
import { financeAccessRoutes } from "./access/routes/financeAccess.routes";
import { financialYearsRoutes } from "./financial-years";
import { voucherTypesRoutes } from "./voucher-types";
import { numberSeriesRoutes } from "./number-series";
import { openingBalanceRoutes } from "./opening-balance-engine";
import { postingRoutes } from "./posting-engine";
import { ledgerRoutes } from "./ledger-engine";
import { reportingRoutes } from "./reporting-engine";
import { journalVoucherRoutes } from "./journal-voucher-engine";
import { paymentVoucherRoutes } from "./payment-voucher-engine";
import { receiptVoucherRoutes } from "./receipt-voucher-engine";
import { contraVoucherRoutes } from "./contra-voucher-engine";
import { debitNoteRoutes } from "./debit-note-engine";
import { creditNoteRoutes } from "./credit-note-engine";
import { taxCreditNoteRoutes, taxDebitNoteRoutes } from "./tax-note-engine";
import { settlementRoutes } from "./settlement-engine";
import { obligationRoutes } from "./obligation-engine";
import { salesDeliveryRoutes,  salesInvoiceRoutes,  salesOrderRoutes,  salesQuotationRoutes,} from "./sales-engine";
import { salesReceiptRoutes } from "./sales-engine/sales-receipt";
import { purchaseOrderRoutes, goodsReceiptRoutes, purchaseRequestRoutes } from "./purchase-engine";
import { purchasePaymentRoutes } from "./purchase-engine/purchase-payment";
import { purchaseInvoiceRoutes } from "./purchase-engine/purchase-invoice";
import { complianceRoutes } from "./compliance-engine";
import { placeOfSupplyRoutes } from "./compliance-engine/place-of-supply-engine";
import { taxDeterminationRoutes } from "./compliance-engine/tax-determination-engine";
import { legislativeAssetRoutes } from "./compliance-engine/legislative-data-platform";
import { rateDeterminationRoutes } from "./compliance-engine/rate-determination-engine";
import { valuationRoutes } from "./compliance-engine/valuation-engine";
import { itcEligibilityRoutes } from "./compliance-engine/itc-eligibility-engine";
import { reportingMappingRoutes } from "./compliance-engine/reporting-mapping-engine";
import { eInvoiceRoutes } from "./compliance-engine/e-invoice-engine";
import { transportComplianceRoutes } from "./compliance-engine/transport-compliance-engine";
import { reverseChargeRoutes } from "./compliance-engine/reverse-charge-engine";
import { reportingPostingRoutes } from "./reporting-posting-engine";
import { voucherFrameworkRoutes } from "./voucher-framework";
import { directTaxRoutes } from "./compliance-engine/direct-tax-engine/routes/directTax.routes";
import { financeCommandCenterRoutes } from "./command-center-engine";
import { financePeriodCloseRoutes } from "./period-close-engine";
import { financialAuditRoutes } from "./financial-audit-engine";
import { financeTraceRoutes } from "./trace-engine";
import { bankReconciliationRoutes } from "./bank-reconciliation-engine";
import { statutorySettlementRoutes,} from "./statutory-settlement-engine";
import { financeWorkspacePreferencesRoutes } from "./workspace-preferences";
import { partyAccountingProfileRoutes } from "./party-accounting-profile";
import { paymentTermsRoutes } from "./payment-terms";
import { currencyMasterRoutes } from "./currency-master";
import { exchangeRatesRoutes } from "./exchange-rates";
import { paymentMethodsRoutes } from "./payment-methods";
import { settlementAccountsRoutes } from "./settlement-accounts";
import { organizationDefaultsRoutes } from "./organization-defaults";
import { organizationIdentityRoutes } from "./organization-identity";
import { reasonCodesRoutes } from "./reason-codes";
import { chargeAdjustmentTypesRoutes } from "./charge-adjustment-types";
import { settlementToleranceRulesRoutes } from "./settlement-tolerance-rules";
import { transactionFoundationRoutes } from "./transaction-foundation";
import { financePaymentApprovalRoutes } from "./payment-approval";
import { financeAnalyticsRoutes } from "./analytics-engine";
import { indiaGstRateRoutes } from "./india-gst-rate-engine";
import { cashBankSettlementV1Routes } from "./cash-bank-settlement-v1";
import { noteAdjustmentExecutionRoutes } from "./note-adjustment-execution";

type FinanceBindings = {
  DB: D1Database;
};

type FinanceVariables = {
  tenantId?: string;
  userId?: string;
};

export const financeRoutes = new Hono<{
  Bindings: FinanceBindings;
  Variables: FinanceVariables;
}>();

financeRoutes.route("/product-registration", financeProductRegistrationRoutes);
financeRoutes.route("/foundation", financeFoundationRoutes);
financeRoutes.route("/chart-of-accounts", chartOfAccountsRoutes);
financeRoutes.route("/initialization", financeInitializationRoutes);
financeRoutes.route("/access", financeAccessRoutes);
financeRoutes.route("/financial-years", financialYearsRoutes);
financeRoutes.route("/voucher-types", voucherTypesRoutes);
financeRoutes.route("/number-series", numberSeriesRoutes);
financeRoutes.route("/opening-balances", openingBalanceRoutes);
financeRoutes.route("/posting", postingRoutes);
financeRoutes.route("/ledger", ledgerRoutes);
financeRoutes.route("/reports", reportingRoutes);
financeRoutes.route("/reporting-posting", reportingPostingRoutes);
financeRoutes.route("/command-center", financeCommandCenterRoutes);
financeRoutes.route("/analytics", financeAnalyticsRoutes);
financeRoutes.route("/period-close", financePeriodCloseRoutes);
financeRoutes.route("/financial-audit", financialAuditRoutes);
financeRoutes.route("/journal-vouchers", journalVoucherRoutes);
financeRoutes.route("/payment-vouchers", paymentVoucherRoutes);
financeRoutes.route("/receipt-vouchers", receiptVoucherRoutes);
financeRoutes.route("/contra-vouchers", contraVoucherRoutes);
financeRoutes.route("/debit-notes", debitNoteRoutes);
financeRoutes.route("/credit-notes", creditNoteRoutes);
financeRoutes.route("/note-adjustments", noteAdjustmentExecutionRoutes);
financeRoutes.route("/tax-debit-notes", taxDebitNoteRoutes);
financeRoutes.route("/tax-credit-notes", taxCreditNoteRoutes);
financeRoutes.route("/settlements", settlementRoutes);
financeRoutes.route("/obligations", obligationRoutes);
financeRoutes.route("/sales/quotations", salesQuotationRoutes);
financeRoutes.route("/sales/orders", salesOrderRoutes);
financeRoutes.route("/sales/deliveries", salesDeliveryRoutes);
financeRoutes.route("/sales/invoices", salesInvoiceRoutes);
financeRoutes.route("/sales/receipts", salesReceiptRoutes);
financeRoutes.route("/purchase/requests", purchaseRequestRoutes);
financeRoutes.route("/purchase/orders", purchaseOrderRoutes);
financeRoutes.route("/purchase/grn", goodsReceiptRoutes);
financeRoutes.route("/purchase/payments", purchasePaymentRoutes);
financeRoutes.route("/purchase/invoices", purchaseInvoiceRoutes);
financeRoutes.route("/compliance", complianceRoutes);
financeRoutes.route("/place-of-supply", placeOfSupplyRoutes);
financeRoutes.route("/tax-determination", taxDeterminationRoutes);
financeRoutes.route("/legislative", legislativeAssetRoutes);
financeRoutes.route("/rate-determination", rateDeterminationRoutes);
financeRoutes.route("/valuation", valuationRoutes);
financeRoutes.route("/itc-eligibility", itcEligibilityRoutes);
financeRoutes.route("/reporting-mapping", reportingMappingRoutes);
financeRoutes.route("/e-invoice", eInvoiceRoutes);
financeRoutes.route("/transport-compliance", transportComplianceRoutes);
financeRoutes.route("/reverse-charge", reverseChargeRoutes);
financeRoutes.route("/voucher-framework", voucherFrameworkRoutes);
financeRoutes.route("/direct-tax", directTaxRoutes);
financeRoutes.route("/trace", financeTraceRoutes);
financeRoutes.route("/bank-reconciliation", bankReconciliationRoutes);
financeRoutes.route("/statutory-settlements",statutorySettlementRoutes,);
financeRoutes.route("/workspace-preferences", financeWorkspacePreferencesRoutes);
financeRoutes.route("/party-accounting-profiles", partyAccountingProfileRoutes);
financeRoutes.route("/payment-terms", paymentTermsRoutes);
financeRoutes.route("/currencies", currencyMasterRoutes);
financeRoutes.route("/exchange-rates", exchangeRatesRoutes);
financeRoutes.route("/payment-methods", paymentMethodsRoutes);
financeRoutes.route("/settlement-accounts", settlementAccountsRoutes);
financeRoutes.route("/organization-defaults", organizationDefaultsRoutes);
financeRoutes.route("/reason-codes", reasonCodesRoutes);
financeRoutes.route("/charge-adjustment-types", chargeAdjustmentTypesRoutes);
financeRoutes.route("/settlement-tolerance-rules", settlementToleranceRulesRoutes);
financeRoutes.route("/transaction-foundation", transactionFoundationRoutes);
financeRoutes.route("/payment-approvals", financePaymentApprovalRoutes);
financeRoutes.route("/india-gst-rates", indiaGstRateRoutes);
financeRoutes.route("/cash-bank-settlement", cashBankSettlementV1Routes);


financeRoutes.get("/manifest", (c) => {
  return c.json({
    success: true,
    data: financeManifest,
  });
});

financeRoutes.get("/health", (c) => {
  return c.json({
    success: true,
    data: {
      module: "finance",
      status: "ok",
    },
  });
});
financeRoutes.route("/organization-identity", organizationIdentityRoutes);
