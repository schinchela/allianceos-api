import type { FinanceD1Database } from "../../base/BaseFinanceRepository";
import { FinanceAccountResolverRepository } from "../repository";

const hintNameMap: Record<string, string[]> = {
  BANK: ["Primary Bank Account", "Bank"],
  INTEREST_INCOME: ["Interest Income"],
  BANK_CHARGES_EXPENSE: ["Bank Charges"],
};

export class FinanceAccountResolverService {
  private readonly repository: FinanceAccountResolverRepository;

  constructor(db: FinanceD1Database) {
    this.repository = new FinanceAccountResolverRepository(db);
  }

  async resolve(params: {
    financeTenantId: string;
    organizationId: string;
    accountIdOrHint: string;
  }): Promise<string> {
    const direct = await this.repository.findById({
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      accountId: params.accountIdOrHint,
    });

    if (direct) {
      return direct.id;
    }

    const names = hintNameMap[params.accountIdOrHint] ?? [
      params.accountIdOrHint.replace(/_/g, " "),
    ];

    const resolved = await this.repository.findByNameLike({
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      names,
    });

    if (!resolved) {
      throw new Error(
        `Unable to resolve finance account for '${params.accountIdOrHint}'.`,
      );
    }

    return resolved.id;
  }
}