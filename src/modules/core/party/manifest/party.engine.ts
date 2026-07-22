import type { EngineManifest } from "../../engine-sdk";

export const partyEngineManifest: EngineManifest = {
  key: "party",
  code: "E100",
  name: "Party Engine",
  description:
    "Canonical tenant-level business identity engine for parties, relationships, addresses, contacts, tax registrations, banking, documents, and future module extensions.",
  scope: "TENANT",
  status: "IMPLEMENTING",
  version: "0.1.0",

  capabilities: [
    {
      key: "party-identity",
      label: "Party Identity",
      description:
        "Core party identity foundation with party code, display name, legal name, kind, and lifecycle.",
      status: "IMPLEMENTING",
    },
    {
      key: "party-relationships",
      label: "Party Relationships",
      description:
        "Relationship graph between parties such as parent, subsidiary, auditor, banker, consultant, sponsor, or representative.",
      status: "IMPLEMENTING",
    },
    {
      key: "party-addresses",
      label: "Party Addresses",
      description:
        "Billing, shipping, registered office, principal place of business, and additional business locations.",
      status: "PLANNED",
    },
    {
      key: "party-contacts",
      label: "Party Contacts",
      description:
        "Accounts, finance, management, sales, purchase, dispatch, legal, and other contact persons.",
      status: "PLANNED",
    },
    {
      key: "party-tax-registrations",
      label: "Party Tax Registrations",
      description:
        "GSTIN, PAN, TAN, MSME, VAT, TRN, and other country-adapter-based tax identities.",
      status: "PLANNED",
    },
    {
      key: "party-banking",
      label: "Party Banking",
      description:
        "Bank accounts, payment instructions, IFSC, SWIFT, UPI, and country-specific payment identifiers.",
      status: "PLANNED",
    },
  ],

  dependencies: [],

  adapters: [
    {
      key: "india-party-adapter",
      label: "India Party Adapter",
      type: "COUNTRY",
      countryCode: "IN",
      status: "PLANNED",
      description:
        "India-specific party identities including GSTIN, PAN, TAN, MSME, principal place of business, and state code handling.",
    },
  ],

  routes: [
    "/core/party",
  ],

  events: [
    "PartyCreated",
    "PartyUpdated",
    "PartyDeleted",
    "PartyRelationshipCreated",
    "PartyRelationshipUpdated",
  ],
};