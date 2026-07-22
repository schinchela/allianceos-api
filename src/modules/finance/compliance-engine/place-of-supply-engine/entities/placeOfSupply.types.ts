export type SupplyType =
  | "GOODS"
  | "SERVICES";

export type SupplyNature =
  | "DOMESTIC"
  | "IMPORT"
  | "EXPORT"
  | "SEZ"
  | "DEEMED_EXPORT"
  | "BRANCH_TRANSFER"
  | "JOB_WORK"
  | "OIDAR";

export type RegistrationStatus =
  | "REGISTERED"
  | "UNREGISTERED"
  | "COMPOSITION"
  | "SEZ";

export type ConveyanceType =
  | "ROAD"
  | "RAIL"
  | "AIR"
  | "VESSEL";

export type InstallationType =
  | "INSTALLATION"
  | "ASSEMBLY";

export type SupplyChannel =
  | "DOMESTIC"
  | "CROSS_BORDER"
  | "ONLINE"
  | "SEZ"
  | "CUSTOMS";

export interface PlaceOfSupplyParty {
  partyId?: string | null;

  registrationStatus: RegistrationStatus;

  gstin?: string | null;

  stateCode?: string | null;

  countryCode: string;
}

export interface PlaceOfSupplyAddress {
  countryCode: string;

  stateCode?: string | null;

  district?: string | null;

  postalCode?: string | null;
}

export interface PlaceOfSupplyContext {
  transactionDate: string;

  lawCode: string;

  lawVersion: string;

  supplyType: SupplyType;

  supplyNature: SupplyNature;

  supplier: PlaceOfSupplyParty;

  recipient: PlaceOfSupplyParty;

  billTo?: PlaceOfSupplyParty | null;

  shipTo?: PlaceOfSupplyParty | null;

  supplierAddress: PlaceOfSupplyAddress;

  recipientAddress: PlaceOfSupplyAddress;

  movementFrom?: PlaceOfSupplyAddress | null;

  movementTo?: PlaceOfSupplyAddress | null;

  performanceLocation?: PlaceOfSupplyAddress | null;

  immovablePropertyLocation?: PlaceOfSupplyAddress | null;

  installationLocation?: PlaceOfSupplyAddress | null;

  onboardLocation?: PlaceOfSupplyAddress | null;

  intermediary?: PlaceOfSupplyParty | null;

  consignee?: PlaceOfSupplyParty | null;

  importer?: PlaceOfSupplyParty | null;

  exporter?: PlaceOfSupplyParty | null;

  conveyanceType?: ConveyanceType | null;

  installationType?: InstallationType | null;

  supplyChannel?: SupplyChannel | null;

  isBillToShipTo: boolean;

  isInstallationOrAssembly: boolean;

  isOnboardConveyance: boolean;

  isImport: boolean;

  isExport: boolean;

  isSezSupply: boolean;

  isHighSeasSale: boolean;

  isMerchantTrade: boolean;

  isDeemedExport: boolean;

  isJobWork: boolean;

  isBranchTransfer: boolean;

  isOidar: boolean;

  isB2B: boolean;

  isB2C: boolean;

  isReverseCharge: boolean;

  isMixedSupply: boolean;

  isCompositeSupply: boolean;
}

export type TaxType =
  | "CGST"
  | "SGST"
  | "UTGST"
  | "IGST"
  | "NONE";

export interface PlaceOfSupplyResult {
  placeOfSupplyState?: string | null;

  placeOfSupplyCountry: string;

  intraState: boolean;

  interState: boolean;

  taxTypes: TaxType[];

  reverseCharge: boolean;

  zeroRated: boolean;

  exportSupply: boolean;

  importSupply: boolean;

  sezSupply: boolean;

  ruleCode: string;

  sectionReference?: string | null;

  notificationReference?: string | null;

  explanation: string;

  trace: string[];
}