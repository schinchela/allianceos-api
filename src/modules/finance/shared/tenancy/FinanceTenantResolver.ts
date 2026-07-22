export class FinanceTenantResolver {
  static resolve(
    tenantId: string | null | undefined,
  ): string {
    return (tenantId ?? "DEFAULT")
      .trim()
      .toUpperCase();
  }
}