import "hono";

declare module "hono" {
  interface ContextVariableMap {
    associationId: string;
    userId: string;
    role: string;
  }
}