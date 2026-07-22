import type { LanguageEntity } from "../entities/language.entity";

import { LanguageRepository } from "../repository/language.repository";

export class LanguageService {
  constructor(private readonly repository: LanguageRepository) {}

  async listActive(): Promise<LanguageEntity[]> {
    return this.repository.listActive();
  }

  async getByCode(languageCode: string): Promise<LanguageEntity> {
    const language = await this.repository.findByCode(languageCode);

    if (!language) {
      throw new Error("Language not found.");
    }

    return language;
  }
}