/**
 * AllianceOS Finance
 * Direct Tax Certificate Management
 *
 * Package: DTX-044B
 */

export type CertificateType =
  | "LOWER"
  | "NIL";

export type CertificateStatus =
  | "DRAFT"
  | "ACTIVE"
  | "EXPIRED"
  | "CANCELLED"
  | "FULLY_UTILIZED";

export type ConsumptionStatus =
  | "ACTIVE"
  | "REVERSED"
  | "CANCELLED";