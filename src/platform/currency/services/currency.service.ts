import type { CurrencyEntity } from "../entities/currency.entity";

import { CurrencyRepository } from "../repository/currency.repository";

export class CurrencyService {
  constructor(private readonly repository: CurrencyRepository) {}

  async listActive(): Promise<CurrencyEntity[]> {
    return this.repository.listActive();
  }

  async getByCode(currencyCode: string): Promise<CurrencyEntity> {
    const currency = await this.repository.findByCode(currencyCode);

    if (!currency) {
      throw new Error("Currency not found.");
    }

    return currency;
  }

  async listByCountry(countryCode: string): Promise<CurrencyEntity[]> {
    return this.repository.findByCountry(countryCode);
  }
}