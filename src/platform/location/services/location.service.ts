import type {
  LocationRegionEntity,
  LocationRegionType,
} from "../entities/location.entity";

import { LocationRepository } from "../repository/location.repository";

export class LocationService {
  constructor(private readonly repository: LocationRepository) {}

  async findById(id: string): Promise<LocationRegionEntity> {
    const region = await this.repository.findById(id);

    if (!region) {
      throw new Error("Geography region not found.");
    }

    return region;
  }

  async listByCountry(
    countryCode: string,
  ): Promise<LocationRegionEntity[]> {
    return this.repository.findByCountry(countryCode.toUpperCase());
  }

  async listByType(
    countryCode: string,
    regionType: LocationRegionType,
  ): Promise<LocationRegionEntity[]> {
    return this.repository.findByType(
      countryCode.toUpperCase(),
      regionType,
    );
  }

  async listChildren(
    parentRegionId: string,
  ): Promise<LocationRegionEntity[]> {
    return this.repository.findChildren(parentRegionId);
  }

  async search(
    countryCode: string,
    query: string,
    limit = 20,
  ): Promise<LocationRegionEntity[]> {
    return this.repository.search(
      countryCode.toUpperCase(),
      query,
      limit,
    );
  }
}