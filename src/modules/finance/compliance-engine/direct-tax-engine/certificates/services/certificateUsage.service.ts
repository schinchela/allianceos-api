import type {
  ConsumeCertificateUsageInput,
  DirectTaxCertificateUsage,
  ReleaseCertificateUsageInput,
  ReserveCertificateUsageInput,
} from "../entities";

import {
  CertificateUsageRepository,
} from "../repositories";

export class CertificateUsageService {
  constructor(
    private readonly repository: CertificateUsageRepository,
  ) {}

  async reserve(
    input: ReserveCertificateUsageInput,
    userId?: string | null,
  ): Promise<DirectTaxCertificateUsage> {
    if (!input.certificateId) {
      throw new Error("certificateId is required.");
    }

    if (!input.sourceDocumentType) {
      throw new Error("sourceDocumentType is required.");
    }

    if (!input.sourceDocumentId) {
      throw new Error("sourceDocumentId is required.");
    }

    if (
      !Number.isFinite(input.reservedAmount) ||
      input.reservedAmount <= 0
    ) {
      throw new Error("reservedAmount must be greater than zero.");
    }

    return this.repository.reserve(input, userId);
  }

  async consume(
    input: ConsumeCertificateUsageInput,
    userId?: string | null,
  ): Promise<void> {
    if (!input.reservationReference) {
      throw new Error("reservationReference is required.");
    }

    if (!input.postingRequestId) {
      throw new Error("postingRequestId is required.");
    }

    if (
      !Number.isFinite(input.consumedAmount) ||
      input.consumedAmount <= 0
    ) {
      throw new Error("consumedAmount must be greater than zero.");
    }

    const reservation =
      await this.repository.findReservation(
        input.reservationReference,
      );

    if (!reservation) {
      throw new Error("Certificate reservation not found.");
    }

    if (
      reservation.usageType !== "RESERVED" ||
      reservation.status !== "ACTIVE"
    ) {
      return;
    }

    if (input.consumedAmount > reservation.reservedAmount) {
      throw new Error(
        "Consumed amount cannot exceed reserved amount.",
      );
    }

    await this.repository.consume(input, userId);
  }

  async release(
    input: ReleaseCertificateUsageInput,
    userId?: string | null,
  ): Promise<void> {
    if (!input.reservationReference) {
      throw new Error("reservationReference is required.");
    }

    const reservation =
      await this.repository.findReservation(
        input.reservationReference,
      );

    if (!reservation) {
      return;
    }

    if (
      reservation.usageType !== "RESERVED" ||
      reservation.status !== "ACTIVE"
    ) {
      return;
    }

    await this.repository.release(input, userId);
  }

  async findReservation(
    reservationReference: string,
  ): Promise<DirectTaxCertificateUsage | null> {
    if (!reservationReference) {
      throw new Error("reservationReference is required.");
    }

    return this.repository.findReservation(
      reservationReference,
    );
  }
}