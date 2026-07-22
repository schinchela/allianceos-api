/**
 * AllianceOS Finance
 * Direct Tax Pipeline Contracts
 *
 * Canonical output returned by every Direct Tax Provider.
 */

export interface DirectTaxCertificateReservation {
  certificateId: string;
  certificateNumber: string;

  reservationReference?: string | null;

  reservedAmount: number;

  effectiveRate: number;

  expiresOn?: string | null;

  metadata?: Record<string, unknown>;
}

export interface DirectTaxWithholdingCandidate {
  withholdingType: string;

  sectionReference: string;
  legacySectionReference?: string | null;

  paymentNatureCode: string;

  amount: number;

  rate: number;

  partyId?: string | null;

  metadata?: Record<string, unknown>;
}

export interface DirectTaxCollectionCandidate {
  collectionType: string;

  sectionReference: string;
  legacySectionReference?: string | null;

  amount: number;

  rate: number;

  partyId?: string | null;

  metadata?: Record<string, unknown>;
}

export interface DirectTaxChallanCandidate {
  challanCode: string;

  sectionReference: string;

  legacySectionReference?: string | null;

  paymentNatureCode: string;

  periodFrom: string;

  periodTo: string;

  partyId?: string | null;

  amount: number;

  metadata?: Record<string, unknown>;
}

export interface DirectTaxReturnCandidate {
  returnType: string;

  formCode: string;

  sectionReference: string;

  legacySectionReference?: string | null;

  periodFrom: string;

  periodTo: string;

  metadata?: Record<string, unknown>;
}

export interface DirectTaxPipelineResult<
  TDetermination = unknown,
> {
  determination: TDetermination;

  certificates: DirectTaxCertificateReservation[];

  withholding: DirectTaxWithholdingCandidate[];

  collection: DirectTaxCollectionCandidate[];

  challans: DirectTaxChallanCandidate[];

  returns: DirectTaxReturnCandidate[];

  metadata?: Record<string, unknown>;
}