/**
 * AllianceOS Finance
 * Voucher Framework
 *
 * File:
 * financeVoucherManifests.ts
 *
 * Package:
 * FIN-VCH-001
 */

import type {
  FinanceVoucherManifest,
  VoucherLifecycleConfig,
  VoucherPipelineConfig,
} from "./voucherManifest.types";

const postingPipelines: Pick<
  VoucherPipelineConfig,
  "posting" | "ledger" | "reporting"
> = {
  posting: "ENABLED",
  ledger: "ENABLED",
  reporting: "ENABLED",
};

const noTax = {
  directTax: "DISABLED",
  indirectTax: "DISABLED",
} as const;

const standardLifecycle: VoucherLifecycleConfig = {
  createsObligation: false,
  settlesObligation: false,
  adjustsObligation: false,
  reversesObligation: false,
  createsExecution: false,
  createsPosting: true,
};

function manifest(
  value: FinanceVoucherManifest,
): FinanceVoucherManifest {
  return value;
}

export const financeVoucherManifests: FinanceVoucherManifest[] = [
  manifest({
    eventCode: "PURCHASE_INVOICE",
    eventName: "Purchase Invoice",
    domain: "PURCHASE",
    category: "PURCHASE",
    voucherCode: "PURCHASE_INVOICE",
    voucherName: "Purchase Invoice",
    pipelines: {
      decision: "ENABLED",
      obligation: "ENABLED",
      settlement: "DISABLED",
      execution: "DISABLED",
      directTax: "ENABLED",
      indirectTax: "ENABLED",
      inventory: "OPTIONAL",
      ...postingPipelines,
    },
    lifecycle: {
      ...standardLifecycle,
      createsObligation: true,
    },
    enabled: true,
  }),

  manifest({
    eventCode: "SALES_INVOICE",
    eventName: "Sales Invoice",
    domain: "SALES",
    category: "SALES",
    voucherCode: "SALES_INVOICE",
    voucherName: "Sales Invoice",
    pipelines: {
      decision: "ENABLED",
      obligation: "ENABLED",
      settlement: "DISABLED",
      execution: "DISABLED",
      directTax: "CONFIGURABLE",
      indirectTax: "ENABLED",
      inventory: "OPTIONAL",
      ...postingPipelines,
    },
    lifecycle: {
      ...standardLifecycle,
      createsObligation: true,
    },
    enabled: true,
  }),

  manifest({
    eventCode: "ACCOUNTING_PAYMENT",
    eventName: "Accounting Payment",
    domain: "ACCOUNTING",
    category: "ACCOUNTING",
    voucherCode: "PAYMENT",
    voucherName: "Payment Voucher",
    pipelines: {
      decision: "ENABLED",
      obligation: "DISABLED",
      settlement: "ENABLED",
      execution: "ENABLED",
      directTax: "CONFIGURABLE",
      indirectTax: "DISABLED",
      inventory: "DISABLED",
      ...postingPipelines,
    },
    lifecycle: {
      ...standardLifecycle,
      settlesObligation: true,
      createsExecution: true,
    },
    enabled: true,
  }),

  manifest({
    eventCode: "ACCOUNTING_RECEIPT",
    eventName: "Accounting Receipt",
    domain: "ACCOUNTING",
    category: "ACCOUNTING",
    voucherCode: "RECEIPT",
    voucherName: "Receipt Voucher",
    pipelines: {
      decision: "ENABLED",
      obligation: "DISABLED",
      settlement: "ENABLED",
      execution: "ENABLED",
      directTax: "CONFIGURABLE",
      indirectTax: "DISABLED",
      inventory: "DISABLED",
      ...postingPipelines,
    },
    lifecycle: {
      ...standardLifecycle,
      settlesObligation: true,
      createsExecution: true,
    },
    enabled: true,
  }),

  manifest({
    eventCode: "ACCOUNTING_CREDIT_NOTE",
    eventName: "Accounting Credit Note",
    domain: "ACCOUNTING",
    category: "ACCOUNTING",
    voucherCode: "CREDIT_NOTE",
    voucherName: "Credit Note",
    pipelines: {
      decision: "ENABLED",
      obligation: "DISABLED",
      settlement: "ENABLED",
      execution: "DISABLED",
      ...noTax,
      inventory: "DISABLED",
      ...postingPipelines,
    },
    lifecycle: {
      ...standardLifecycle,
      adjustsObligation: true,
      settlesObligation: true,
    },
    enabled: true,
  }),

  manifest({
    eventCode: "ACCOUNTING_DEBIT_NOTE",
    eventName: "Accounting Debit Note",
    domain: "ACCOUNTING",
    category: "ACCOUNTING",
    voucherCode: "DEBIT_NOTE",
    voucherName: "Debit Note",
    pipelines: {
      decision: "ENABLED",
      obligation: "DISABLED",
      settlement: "ENABLED",
      execution: "DISABLED",
      ...noTax,
      inventory: "DISABLED",
      ...postingPipelines,
    },
    lifecycle: {
      ...standardLifecycle,
      adjustsObligation: true,
      settlesObligation: true,
    },
    enabled: true,
  }),

  manifest({
    eventCode: "ACCOUNTING_JOURNAL",
    eventName: "Accounting Journal",
    domain: "ACCOUNTING",
    category: "ACCOUNTING",
    voucherCode: "JOURNAL",
    voucherName: "Journal Voucher",
    pipelines: {
      decision: "ENABLED",
      obligation: "DISABLED",
      settlement: "DISABLED",
      execution: "DISABLED",
      directTax: "CONFIGURABLE",
      indirectTax: "CONFIGURABLE",
      inventory: "DISABLED",
      ...postingPipelines,
    },
    lifecycle: standardLifecycle,
    enabled: true,
  }),

  manifest({
    eventCode: "ACCOUNTING_CONTRA",
    eventName: "Accounting Contra",
    domain: "ACCOUNTING",
    category: "BANKING",
    voucherCode: "CONTRA",
    voucherName: "Contra Voucher",
    pipelines: {
      decision: "ENABLED",
      obligation: "DISABLED",
      settlement: "DISABLED",
      execution: "ENABLED",
      ...noTax,
      inventory: "DISABLED",
      ...postingPipelines,
    },
    lifecycle: {
      ...standardLifecycle,
      createsExecution: true,
    },
    enabled: true,
  }),

  manifest({
    eventCode: "PURCHASE_CREDIT_NOTE",
    eventName: "Purchase Credit Note",
    domain: "PURCHASE",
    category: "PURCHASE",
    voucherCode: "PURCHASE_CREDIT_NOTE",
    voucherName: "Purchase Credit Note",
    pipelines: {
      decision: "ENABLED",
      obligation: "ENABLED",
      settlement: "ENABLED",
      execution: "DISABLED",
      directTax: "CONFIGURABLE",
      indirectTax: "ENABLED",
      inventory: "OPTIONAL",
      ...postingPipelines,
    },
    lifecycle: {
      ...standardLifecycle,
      adjustsObligation: true,
      reversesObligation: true,
      settlesObligation: true,
    },
    enabled: true,
  }),

  manifest({
    eventCode: "PURCHASE_DEBIT_NOTE",
    eventName: "Purchase Debit Note",
    domain: "PURCHASE",
    category: "PURCHASE",
    voucherCode: "PURCHASE_DEBIT_NOTE",
    voucherName: "Purchase Debit Note",
    pipelines: {
      decision: "ENABLED",
      obligation: "ENABLED",
      settlement: "ENABLED",
      execution: "DISABLED",
      directTax: "CONFIGURABLE",
      indirectTax: "ENABLED",
      inventory: "OPTIONAL",
      ...postingPipelines,
    },
    lifecycle: {
      ...standardLifecycle,
      adjustsObligation: true,
      settlesObligation: true,
    },
    enabled: true,
  }),

  manifest({
    eventCode: "SALES_CREDIT_NOTE",
    eventName: "Sales Credit Note",
    domain: "SALES",
    category: "SALES",
    voucherCode: "SALES_CREDIT_NOTE",
    voucherName: "Sales Credit Note",
    pipelines: {
      decision: "ENABLED",
      obligation: "ENABLED",
      settlement: "ENABLED",
      execution: "DISABLED",
      directTax: "CONFIGURABLE",
      indirectTax: "ENABLED",
      inventory: "OPTIONAL",
      ...postingPipelines,
    },
    lifecycle: {
      ...standardLifecycle,
      adjustsObligation: true,
      reversesObligation: true,
      settlesObligation: true,
    },
    enabled: true,
  }),

  manifest({
    eventCode: "SALES_DEBIT_NOTE",
    eventName: "Sales Debit Note",
    domain: "SALES",
    category: "SALES",
    voucherCode: "SALES_DEBIT_NOTE",
    voucherName: "Sales Debit Note",
    pipelines: {
      decision: "ENABLED",
      obligation: "ENABLED",
      settlement: "ENABLED",
      execution: "DISABLED",
      directTax: "CONFIGURABLE",
      indirectTax: "ENABLED",
      inventory: "OPTIONAL",
      ...postingPipelines,
    },
    lifecycle: {
      ...standardLifecycle,
      adjustsObligation: true,
      settlesObligation: true,
    },
    enabled: true,
  }),

  manifest({
    eventCode: "OPENING_BALANCE",
    eventName: "Opening Balance",
    domain: "ACCOUNTING",
    category: "SYSTEM",
    voucherCode: "OPENING_BALANCE",
    voucherName: "Opening Balance",
    pipelines: {
      decision: "DISABLED",
      obligation: "DISABLED",
      settlement: "DISABLED",
      execution: "DISABLED",
      ...noTax,
      inventory: "DISABLED",
      ...postingPipelines,
    },
    lifecycle: standardLifecycle,
    enabled: true,
  }),
];

export function findFinanceVoucherManifest(
  eventCode: string,
): FinanceVoucherManifest | undefined {
  return financeVoucherManifests.find(
    (manifestItem) =>
      manifestItem.eventCode === eventCode ||
      manifestItem.voucherCode === eventCode,
  );
}