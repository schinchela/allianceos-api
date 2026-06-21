import type { D1Database } from "@cloudflare/workers-types";

export type AppEnv = {
  DB: D1Database;
};

export type AppVariables = {
  tenantId: string;
  userId?: string;
};