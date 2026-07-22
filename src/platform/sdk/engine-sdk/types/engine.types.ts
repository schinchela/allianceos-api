export type EngineStatus =
  | "PLANNED"
  | "DESIGNED"
  | "IMPLEMENTING"
  | "TESTING"
  | "ACTIVE"
  | "DEPRECATED"
  | "RETIRED";
  
export type EngineScope =
  | "PLATFORM"
  | "TENANT"
  | "MODULE"
  | "ADAPTER";

export type EngineAdapterType =
  | "COUNTRY"
  | "INDUSTRY"
  | "INTEGRATION"
  | "CUSTOMER";

export interface EngineCapability {
  key: string;
  label: string;
  description?: string;
  status: EngineStatus;
}

export interface EngineDependency {
  engineKey: string;
  required: boolean;
  description?: string;
}

export interface EngineAdapterManifest {
  key: string;
  label: string;
  type: EngineAdapterType;
  countryCode?: string;
  industryCode?: string;
  status: EngineStatus;
  description?: string;
}

export interface EngineManifest {
  key: string;
  code: string;
  name: string;
  description: string;
  scope: EngineScope;
  status: EngineStatus;
  version: string;

  ownerModule?: string;

  capabilities: EngineCapability[];
  dependencies: EngineDependency[];
  adapters: EngineAdapterManifest[];

  routes?: string[];
  events?: string[];
}