import type { EngineManifest } from "../../core/engine-sdk";

export const financeEngineManifest: EngineManifest = {
  key: "finance",
  code: "E200",

  name: "Finance Engine",

  description:
    "Enterprise finance engine responsible for accounting truth, financial decisioning, posting, taxation, compliance, reporting, and financial intelligence.",

  scope: "MODULE",

  status: "IMPLEMENTING",

  version: "1.0.0",

  ownerModule: "FINANCE",

  capabilities: [
    {
      key: "foundation",
      label: "Finance Foundation",
      description:
        "Finance tenant, organizations, settings, financial years, accounting periods, chart of accounts, voucher types, and number series.",
      status: "ACTIVE",
    },
    {
      key: "party-extension",
      label: "Finance Party Extension",
      description:
        "Finance-specific extensions to the Party Engine including accounting profile, tax profile, payment terms, and ledger mapping.",
      status: "PLANNED",
    },
    {
      key: "decision-engine",
      label: "Decision Engine",
      description:
        "Determines posting rules, tax rules, numbering rules, workflow, validations, and approvals.",
      status: "PLANNED",
    },
    {
      key: "posting-engine",
      label: "Posting Engine",
      description:
        "Converts business events into accounting entries.",
      status: "PLANNED",
    },
    {
      key: "transaction-engine",
      label: "Transaction Engine",
      description:
        "Sales, purchases, journals, receipts, payments, contra, debit notes, and credit notes.",
      status: "PLANNED",
    },
    {
      key: "ledger-engine",
      label: "Ledger Engine",
      description:
        "General ledger, sub-ledgers, balances, trial balance, financial statements.",
      status: "PLANNED",
    },
    {
      key: "tax-engine",
      label: "Tax Engine",
      description:
        "Country adapter driven taxation engine supporting GST, VAT, Sales Tax and future tax systems.",
      status: "PLANNED",
    },
    {
      key: "compliance-engine",
      label: "Compliance Engine",
      description:
        "E-Invoice, E-Way Bill, statutory returns, audit readiness, regulatory compliance.",
      status: "PLANNED",
    },
    {
      key: "reporting-engine",
      label: "Reporting Engine",
      description:
        "Financial reporting, statutory reporting, MIS, dashboards, analytics.",
      status: "PLANNED",
    },
  ],

  dependencies: [
    {
      engineKey: "party",
      required: true,
      description:
        "Consumes Party Engine for customers, vendors, banks and business entities.",
    },
    {
      engineKey: "workflow",
      required: false,
      description:
        "Workflow engine integration.",
    },
    {
      engineKey: "approval",
      required: false,
      description:
        "Approval engine integration.",
    },
    {
      engineKey: "document",
      required: false,
      description:
        "Document engine integration.",
    },
    {
      engineKey: "timeline",
      required: false,
      description:
        "Timeline engine integration.",
    },
    {
      engineKey: "audit",
      required: false,
      description:
        "Audit engine integration.",
    },
  ],

  adapters: [
    {
      key: "india-finance",
      label: "India Finance Adapter",
      type: "COUNTRY",
      countryCode: "IN",
      status: "PLANNED",
      description:
        "GST, TDS, TCS, E-Invoice, E-Way Bill, MCA and Indian statutory compliance.",
    },
  ],

  routes: [
    "/finance",
    "/finance/foundation",
    "/finance/configuration",
    "/finance/masters",
    "/finance/transactions",
    "/finance/reports",
  ],

  events: [
    "FinanceInitialized",
    "FinancialYearCreated",
    "VoucherTypeCreated",
    "NumberSeriesCreated",
    "PostingCompleted",
    "JournalPosted",
  ],
};