import type { TimeZoneEntity } from "../entities/timeZone.entity";

import { TimeZoneRepository } from "../repository/timeZone.repository";

export class TimeZoneService {
  constructor(private readonly repository: TimeZoneRepository) {}

  async listActive(): Promise<TimeZoneEntity[]> {
    return this.repository.listActive();
  }

  async getByTimeZoneId(timeZoneId: string): Promise<TimeZoneEntity> {
    const timeZone = await this.repository.findByTimeZoneId(timeZoneId);

    if (!timeZone) {
      throw new Error("Time zone not found.");
    }

    return timeZone;
  }

  async listByCountry(countryCode: string): Promise<TimeZoneEntity[]> {
    return this.repository.findByCountry(countryCode);
  }
}