export interface FinanceProductModuleManifest {
  key: string;
  label: string;
  description: string;
  routeBase: string;
  enabled: boolean;
}

export interface FinanceProductManifest {
  productCode: string;
  productName: string;
  productDescription: string;

  productStatus:
    | "PLANNED"
    | "IN_PROGRESS"
    | "ACTIVE"
    | "DEPRECATED";

  version: string;

  ownsAccountingTruth: boolean;

  acceptsBusinessEventsFrom: string[];

  modules: FinanceProductModuleManifest[];
}