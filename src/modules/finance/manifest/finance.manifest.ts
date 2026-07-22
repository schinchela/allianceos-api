import type { FinanceProductManifest } from "../shared/financeProduct.types";

export const financeManifest: FinanceProductManifest = {
  productCode: "FINANCE",
  productName: "AllianceOS Finance",
  productDescription:
    "Standalone enterprise finance product that owns accounting truth for AllianceOS.",
  productStatus: "ACTIVE",
  version: "0.2.1",
  ownsAccountingTruth: true,
  acceptsBusinessEventsFrom: [
    "INVENTORY",
    "HRM",
    "MEMBERSHIP",
    "SALES",
    "PURCHASES",
    "PROJECTS",
  ],
  modules: [
    {
      key: "finance-workspace",
      label: "Finance Workspace",
      description: "Finance command workspace and operational entry point.",
      routeBase: "/finance",
      enabled: true,
    },
    {
      key: "finance-settings",
      label: "Finance Settings",
      description: "Enterprise finance configuration workspace.",
      routeBase: "/finance/settings",
      enabled: true,
    },
    {
      key: "chart-of-accounts",
      label: "Chart of Accounts",
      description: "Enterprise chart of accounts master.",
      routeBase: "/finance/chart-of-accounts",
      enabled: false,
    },
    {
      key: "financial-years",
      label: "Financial Years",
      description: "Financial year lifecycle management.",
      routeBase: "/finance/financial-years",
      enabled: false,
    },
    {
      key: "accounting-periods",
      label: "Accounting Periods",
      description: "Accounting period controls and locks.",
      routeBase: "/finance/accounting-periods",
      enabled: false,
    },
    {
      key: "voucher-types",
      label: "Voucher Types",
      description: "Voucher type configuration.",
      routeBase: "/finance/voucher-types",
      enabled: false,
    },
  ],
};