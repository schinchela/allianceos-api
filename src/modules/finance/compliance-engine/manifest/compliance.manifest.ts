export const complianceManifest = {
  engine: "compliance-engine",
  domain: "finance",
  name: "Compliance Engine",
  version: "0.1.0",
  description:
    "Country-aware, law-versioned compliance engine for tax, statutory rules, filings, certificates, validations, and posting impacts.",

  capabilities: [
    "COUNTRY_PACKS",
    "LAW_PACKS",
    "VERSIONED_RULES",
    "TAX_CALCULATION",
    "WITHHOLDING",
    "POSTING_IMPACTS",
    "RETURN_MAPPING",
    "COMPLIANCE_WARNINGS",
  ],

  entities: {
    complianceCalculation: {
      virtual: true,
      description:
        "Calculates compliance impact using registered country/law adapters.",
    },
  },
} as const;