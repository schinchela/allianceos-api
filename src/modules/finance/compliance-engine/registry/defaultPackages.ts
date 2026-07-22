import { compliancePackageRegistry } from "./package.registry";

compliancePackageRegistry.register({
  packageCode: "GLOBAL_COMPLIANCE_CORE",
  packageName: "Global Compliance Core",

  scope: "GLOBAL",
  packageType: "RULE",

  version: "1.0.0",

  dependencies: [],

  enabled: true,

  metadata: {
    description:
      "Core compliance infrastructure shared by every country.",
  },
});

compliancePackageRegistry.register({
  packageCode: "INDIA_COUNTRY_PACK",
  packageName: "India Country Pack",

  scope: "COUNTRY",
  packageType: "COUNTRY",

  countryCode: "IN",

  version: "1.0.0",

  dependencies: [
    "GLOBAL_COMPLIANCE_CORE",
  ],

  enabled: true,
});

compliancePackageRegistry.register({
  packageCode: "INDIA_GST_2017_PACK",
  packageName: "India GST Law Pack",

  scope: "COUNTRY",
  packageType: "LAW",

  countryCode: "IN",

  lawCode: "INDIA_GST",
  lawVersion: "2017",

  domain: "INDIRECT_TAX",

  version: "1.0.0",

  dependencies: [
    "INDIA_COUNTRY_PACK",
  ],

  enabled: true,
});

compliancePackageRegistry.register({
  packageCode: "INDIA_GST_ADAPTER",

  packageName: "India GST Adapter",

  scope: "COUNTRY",

  packageType: "ADAPTER",

  countryCode: "IN",

  lawCode: "INDIA_GST",

  lawVersion: "2017",

  domain: "INDIRECT_TAX",

  version: "1.0.0",

  dependencies: [
    "INDIA_GST_2017_PACK",
  ],

  enabled: true,
});