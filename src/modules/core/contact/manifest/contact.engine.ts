import type { EngineManifest } from "../../engine-sdk";

export const contactEngineManifest: EngineManifest = {
  key: "contact",
  code: "E102",
  name: "Contact Engine",
  description:
    "Canonical tenant-level contact engine for reusable contact person management across Party, Finance, HRM, Membership, Inventory, Procurement, Projects, Assets, and future engines.",
  scope: "TENANT",
  status: "ACTIVE",
  version: "1.0.0",

  capabilities: [
    {
      key: "contact-crud",
      label: "Contact CRUD",
      description: "Create, view, update, delete, and list tenant contacts.",
      status: "ACTIVE",
    },
    {
      key: "owner-contacts",
      label: "Owner Contact Management",
      description: "Attach contacts to owners using ownerType and ownerId.",
      status: "ACTIVE",
    },
    {
      key: "contact-roles",
      label: "Contact Roles",
      description:
        "Assign multiple standardized roles such as primary, finance, billing, legal, HR, GST, and authorized signatory.",
      status: "ACTIVE",
    },
  ],

  dependencies: [],

  adapters: [],

  routes: [
    "/core/contact",
    "/core/contact/:contactId",
    "/core/contact/owner/:ownerType/:ownerId",
  ],

  events: [
    "ContactCreated",
    "ContactUpdated",
    "ContactDeleted",
    "PrimaryContactChanged",
    "ContactRolesChanged",
  ],
};