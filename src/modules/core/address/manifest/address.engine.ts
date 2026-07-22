import type { EngineManifest } from "../../engine-sdk";

export const addressEngineManifest: EngineManifest = {
  key: "address",
  code: "E101",
  name: "Address Engine",
  description:
    "Canonical tenant-level address engine for reusable address management across Party, Finance, HRM, Membership, Inventory, Procurement, Projects, Assets, and future engines.",
  scope: "TENANT",
  status: "ACTIVE",
  version: "1.0.0",

  capabilities: [
    {
      key: "address-crud",
      label: "Address CRUD",
      description:
        "Create, view, update, delete, and list tenant addresses.",
      status: "ACTIVE",
    },
    {
      key: "owner-addresses",
      label: "Owner Address Management",
      description:
        "Attach addresses to owners using ownerType and ownerId.",
      status: "ACTIVE",
    },
    {
      key: "default-address",
      label: "Default Address Resolution",
      description:
        "Maintains one default address per owner and address type.",
      status: "ACTIVE",
    },
    {
      key: "country-adapters",
      label: "Country Adapter Support",
      description:
        "Supports future country-specific address validation and formatting.",
      status: "PLANNED",
    },
  ],

  dependencies: [],

  adapters: [
    {
      key: "india-address",
      label: "India Address Adapter",
      type: "COUNTRY",
      countryCode: "IN",
      status: "PLANNED",
      description:
        "India-specific address validation, PIN code handling, state mapping, and GST state code support.",
    },
  ],

  routes: [
    "/core/address",
    "/core/address/:addressId",
    "/core/address/owner/:ownerType/:ownerId",
  ],

  events: [
    "AddressCreated",
    "AddressUpdated",
    "AddressDeleted",
    "DefaultAddressChanged",
  ],
};