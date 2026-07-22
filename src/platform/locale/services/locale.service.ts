import type { LocaleEntity } from "../entities/locale.entity";

import { LocaleRepository } from "../repository/locale.repository";

export class LocaleService {
  constructor(private readonly repository: LocaleRepository) {}

  async listActive(): Promise<LocaleEntity[]> {
    return this.repository.listActive();
  }

  async getByCode(localeCode: string): Promise<LocaleEntity> {
    const locale = await this.repository.findByCode(localeCode);

    if (!locale) {
      throw new Error("Locale not found.");
    }

    return locale;
  }

  async listByCountry(countryCode: string): Promise<LocaleEntity[]> {
    return this.repository.findByCountry(countryCode);
  }
}