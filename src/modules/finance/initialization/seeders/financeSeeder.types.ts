export interface FinanceSeederContext {
  financeTenantId: string;
  organizationId: string;
  tenantCode: string;
  userId: string | null;
  now: string;
  force: boolean;
  templateCode: string;
}

export interface FinanceSeederResult {
  seederCode: string;
  created: number;
  updated: number;
  skipped: number;
  warnings: string[];
}

export interface FinanceSeeder {
  readonly seederCode: string;

  seed(context: FinanceSeederContext): Promise<FinanceSeederResult>;
}

export function emptySeederResult(seederCode: string): FinanceSeederResult {
  return {
    seederCode,
    created: 0,
    updated: 0,
    skipped: 0,
    warnings: [],
  };
}