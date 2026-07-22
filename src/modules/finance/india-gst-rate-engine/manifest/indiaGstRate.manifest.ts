export const indiaGstRateManifest = {
  engineCode: "INDIA_GST_RATE_ENGINE",
  engineName: "India GST Rate Engine",
  version: "1.0.0",
  jurisdiction: "INDIA",
  taxRegime: "GST",
  capabilities: [
    "ACTIVATION_IMPORT",
    "ACTIVE_VERSION_LOOKUP",
    "RATE_SEARCH",
    "RATE_DETERMINATION",
    "EFFECTIVE_DATE_FILTERING",
    "CLASSIFICATION_FALLBACK",
    "WILDCARD_CANDIDATE_REVIEW",
    "ACTIVATION_HISTORY",
    "CONTROLLED_ROLLBACK",
  ],
  activationPolicy: "MANUAL_VERIFIED_MANIFEST_ONLY",
} as const;
