import { Hono } from "hono";
import { financeManifest } from "../manifest/finance.manifest";

type ApiResponse<T> =
  | {
      success: true;
      data: T;
    }
  | {
      success: false;
      error: string;
    };

export const financeProductRegistrationRoutes = new Hono();

financeProductRegistrationRoutes.get("/", (c) => {
  const response: ApiResponse<typeof financeManifest> = {
    success: true,
    data: financeManifest,
  };

  return c.json(response);
});