export const directTaxManifest = {
  engineCode: "DIRECT_TAX_ENGINE",
  engineName: "Direct Tax Engine",

  description:
    "Compliance Engine participant responsible for direct tax determination, withholding and collection orchestration.",

  countryCode: "IN",

  lawCode: "INDIA_DIRECT_TAX",

  lawVersion: "2025",

  version: "1.0.0",

  effectiveFrom: "2025-04-01",

  effectiveTo: null,

  enabled: true,

  provider: {
    defaultProviderCode: "INDIA_DIRECT_TAX_2025",
  },

  capabilities: [
    "DIRECT_TAX_DETERMINATION",
    "WITHHOLDING_DETERMINATION",
    "COLLECTION_DETERMINATION",
    "PIPELINE_TRACE",
    "RULE_EXPLANATION",
    "LEGAL_REFERENCE",
  ],
} as const;

export type DirectTaxManifest = typeof directTaxManifest;